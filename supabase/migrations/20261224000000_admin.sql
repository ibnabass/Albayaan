-- ============================================================================
-- Académie Al-Bayan — Phase 7 : administration complète et statistiques
-- Comptes et rôles (journalisés), liens parents-enfants, statistiques agrégées,
-- journal d'administration, espaces de stockage des contenus publics.
-- ============================================================================

-- Stockage : bucket public « media » (photos, couvertures) et privé « library » (fichiers de la bibliothèque)
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit) values ('media', 'media', true, 10485760) on conflict (id) do nothing;      -- 10 Mo
    insert into storage.buckets (id, name, public, file_size_limit) values ('library', 'library', false, 524288000) on conflict (id) do nothing; -- 500 Mo
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Journal d'administration
-- ---------------------------------------------------------------------------
create table if not exists public.admin_audit (
  id          bigserial primary key,
  actor_id    uuid references public.profiles(id) on delete set null,
  action      text not null check (char_length(action) <= 60),
  target_type text,
  target_id   text,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists admin_audit_created_idx on public.admin_audit (created_at desc);
alter table public.admin_audit enable row level security;
drop policy if exists audit_admin_read on public.admin_audit;
create policy audit_admin_read on public.admin_audit for select using (public.is_admin());
drop policy if exists audit_admin_insert on public.admin_audit;
create policy audit_admin_insert on public.admin_audit for insert with check (public.is_admin() and actor_id = auth.uid());

create or replace function public.audit(p_action text, p_type text, p_id text, p_details jsonb default '{}') returns void
language sql security definer set search_path = public as $$
  insert into public.admin_audit (actor_id, action, target_type, target_id, details) values (auth.uid(), p_action, p_type, p_id, coalesce(p_details, '{}'))
$$;
revoke all on function public.audit(text, text, text, jsonb) from public, anon, authenticated;

-- Tout changement de rôle est journalisé, quel que soit le chemin
create or replace function public.log_role_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role then
    perform public.audit('role_change', 'profile', new.id::text, jsonb_build_object('from', old.role, 'to', new.role));
  end if;
  return new;
end $$;
drop trigger if exists profiles_role_audit on public.profiles;
create trigger profiles_role_audit after update of role on public.profiles for each row execute function public.log_role_change();

-- ---------------------------------------------------------------------------
-- Comptes
-- ---------------------------------------------------------------------------
/** Liste des comptes pour l'administration (recherche nom / e-mail, filtre rôle) */
create or replace function public.admin_users(p_search text default null, p_role public.app_role default null, p_limit int default 200)
returns table (id uuid, full_name text, email text, role public.app_role, locale text, created_at timestamptz, last_sign_in_at timestamptz,
               banned boolean, groups int, enrolments int, teacher_slug text, children text)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
  select p.id, p.full_name, u.email::text, p.role, p.locale::text, p.created_at, u.last_sign_in_at,
         coalesce(u.banned_until > now(), false),
         (select count(*)::int from public.group_members m where m.learner_id = p.id) + (select count(*)::int from public.course_groups g where g.teacher_id = p.id),
         (select count(*)::int from public.enrolments e where e.user_id = p.id),
         (select t.slug from public.teachers t where t.profile_id = p.id),
         (select string_agg(public.display_name(pl.child_id), ', ') from public.parent_links pl where pl.parent_id = p.id)
  from public.profiles p left join auth.users u on u.id = p.id
  where (p_role is null or p.role = p_role)
    and (p_search is null or p_search = '' or p.full_name ilike '%' || p_search || '%' or u.email ilike '%' || p_search || '%')
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 1000);
end $$;

/** Changement de rôle (admin) — un administrateur ne peut pas se retirer lui-même ses droits */
create or replace function public.set_user_role(p_user uuid, p_role public.app_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_user = auth.uid() and p_role <> 'admin' then raise exception 'cannot demote yourself'; end if;
  if p_role <> 'admin' and (select role from public.profiles where id = p_user) = 'admin'
     and (select count(*) from public.profiles where role = 'admin') <= 1 then raise exception 'last admin'; end if;
  update public.profiles set role = p_role where id = p_user;
end $$;

/** Relie une fiche enseignant publique à un compte (l'enseignant voit alors ses groupes) */
create or replace function public.link_teacher(p_teacher uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.teachers set profile_id = null where profile_id = p_user and id <> p_teacher;
  update public.teachers set profile_id = p_user where id = p_teacher;
  if p_user is not null then update public.profiles set role = 'teacher' where id = p_user and role = 'learner'; end if;
  perform public.audit('link_teacher', 'teacher', p_teacher::text, jsonb_build_object('profile', p_user));
end $$;

create or replace function public.link_parent(p_parent uuid, p_child uuid, p_link boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_parent = p_child then raise exception 'same user'; end if;
  if p_link then
    insert into public.parent_links (parent_id, child_id) values (p_parent, p_child) on conflict do nothing;
    update public.profiles set role = 'parent' where id = p_parent and role = 'learner';
  else
    delete from public.parent_links where parent_id = p_parent and child_id = p_child;
  end if;
  perform public.audit(case when p_link then 'link_parent' else 'unlink_parent' end, 'profile', p_parent::text, jsonb_build_object('child', p_child));
end $$;

-- ---------------------------------------------------------------------------
-- Statistiques
-- ---------------------------------------------------------------------------
create or replace function public.admin_stats(p_months int default 12) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz := date_trunc('month', now()) - make_interval(months => greatest(least(p_months, 36), 1) - 1);
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'generated_at', now(),
    'totals', jsonb_build_object(
      'learners_active', (select count(distinct learner_id) from public.group_members),
      'teachers', (select count(*) from public.profiles where role = 'teacher'),
      'groups', (select count(*) from public.course_groups),
      'accounts', (select count(*) from public.profiles),
      'certificates', (select count(*) from public.certificates where revoked_at is null),
      'minbar_registrations', (select count(*) from public.minbar_registrations),
      'sessions_done_30d', (select count(*) from public.class_sessions where status = 'done' and starts_at > now() - interval '30 days'),
      'sessions_cancelled_30d', (select count(*) from public.class_sessions where status = 'cancelled' and starts_at > now() - interval '30 days')),
    'enrolments_by_status', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from public.enrolments group by 1) x),
    'enrolments_by_format', (select coalesce(jsonb_object_agg(format, n), '{}') from (select format, count(*) n from public.enrolments where status = 'active' group by 1) x),
    'enrolments_by_discipline', (select coalesce(jsonb_object_agg(discipline_id, n), '{}') from (select discipline_id, count(*) n from public.enrolments where status = 'active' group by 1) x),
    'months', (select jsonb_agg(jsonb_build_object(
        'month', to_char(m, 'YYYY-MM'),
        'enrolments', (select count(*) from public.enrolments e where date_trunc('month', e.created_at) = m),
        'revenue_cents', (select coalesce(sum(amount_cents), 0) from public.payments p where p.status = 'succeeded' and p.currency = 'EUR' and date_trunc('month', p.created_at) = m),
        'attendance_rate', (select round(100.0 * count(*) filter (where a.status in ('present', 'late')) / nullif(count(*), 0), 1)
                             from public.attendance a join public.class_sessions s on s.id = a.session_id where date_trunc('month', s.starts_at) = m)
      ) order by m) from generate_series(since, date_trunc('month', now()), interval '1 month') m),
    'attendance', (select jsonb_build_object('rate', round(100.0 * count(*) filter (where a.status in ('present', 'late')) / nullif(count(*), 0), 1),
                     'present', count(*) filter (where a.status = 'present'), 'late', count(*) filter (where a.status = 'late'),
                     'absent', count(*) filter (where a.status = 'absent'), 'excused', count(*) filter (where a.status = 'excused'))
                   from public.attendance a join public.class_sessions s on s.id = a.session_id where s.starts_at > now() - interval '90 days'),
    'fill', (select coalesce(jsonb_agg(jsonb_build_object('format', format, 'groups', n, 'members', members, 'capacity', capacity)), '[]') from (
               select g.format, count(*) n, sum((select count(*) from public.group_members m where m.group_id = g.id)) members, sum(g.capacity_max) capacity
               from public.course_groups g group by g.format) x),
    'exams', (select jsonb_build_object('graded', count(*), 'passed', count(*) filter (where passed), 'avg_percent', round(avg(percent), 1))
              from public.exam_attempts where status = 'graded' and submitted_at > now() - interval '365 days'),
    'homework', (select jsonb_build_object('expected', (select count(*) from public.assignments a join public.group_members m on m.group_id = a.group_id where a.is_published and a.due_at < now() and a.due_at > now() - interval '90 days'),
                                           'submitted', (select count(*) from public.submissions s join public.assignments a on a.id = s.assignment_id where a.due_at < now() and a.due_at > now() - interval '90 days'))),
    'revenue', (select jsonb_build_object('succeeded_cents', coalesce(sum(amount_cents) filter (where status = 'succeeded'), 0),
                                          'pending_cents', coalesce(sum(amount_cents) filter (where status in ('pending', 'awaiting_validation')), 0),
                                          'by_method', (select coalesce(jsonb_object_agg(method, c), '{}') from (select method, sum(amount_cents) c from public.payments where status = 'succeeded' and created_at >= since group by 1) y))
                from public.payments where created_at >= since and currency = 'EUR'),
    'minbar', (select coalesce(jsonb_agg(jsonb_build_object('title', c.title, 'starts_at', c.starts_at,
                  'registrations', (select count(*) from public.minbar_registrations r where r.conference_id = c.id),
                  'responses', (select count(*) from public.minbar_responses r where r.conference_id = c.id)) order by c.starts_at desc), '[]')
               from (select * from public.minbar_conferences where starts_at < now() + interval '60 days' order by starts_at desc limit 6) c),
    'teachers', (select coalesce(jsonb_agg(x order by x->>'name'), '[]') from (
                  select jsonb_build_object('name', t.name, 'groups', count(distinct g.id), 'learners', count(distinct m.learner_id),
                    'sessions_30d', (select count(*) from public.class_sessions s join public.course_groups g2 on g2.id = s.group_id where g2.teacher_ref = t.id and s.status = 'done' and s.starts_at > now() - interval '30 days')) x
                  from public.teachers t left join public.course_groups g on g.teacher_ref = t.id left join public.group_members m on m.group_id = g.id
                  where t.is_published group by t.id) y)
  );
end $$;
