-- ════════════════════════════════════════════════════════════════════
-- Phase 8 — Fiabilisation et mise en ligne
--   · limitation de débit (formulaires publics, connexion, exports)
--   · journal des erreurs et état du système (tâche planifiée)
--   · purge du contenu d'exemple
--   · RGPD : export des données personnelles, demande de suppression,
--     anonymisation par l'administration
-- ════════════════════════════════════════════════════════════════════

-- ── Limitation de débit ─────────────────────────────────────────────
-- Fenêtre fixe par clé (« contact:<empreinte IP> », « login:<e-mail> »…).
-- Appelée uniquement côté serveur avec la clé de service.
create table if not exists public.rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  hits         int not null default 0
);
alter table public.rate_limits enable row level security;   -- aucune politique : invisible pour anon/authenticated

create or replace function public.hit_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits         = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  return v_hits <= p_max;      -- true = autorisé
end $$;
revoke all on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;

-- ── Journal des erreurs ─────────────────────────────────────────────
create table if not exists public.error_log (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source     text not null check (source in ('server', 'client', 'cron', 'webhook')),
  message    text not null check (char_length(message) <= 2000),
  digest     text,
  path       text check (char_length(path) <= 500),
  method     text,
  stack      text check (char_length(stack) <= 8000),
  user_id    uuid references public.profiles(id) on delete set null,
  meta       jsonb not null default '{}'::jsonb
);
create index if not exists error_log_created_idx on public.error_log (created_at desc);
alter table public.error_log enable row level security;
drop policy if exists error_log_admin_read on public.error_log;
create policy error_log_admin_read on public.error_log for select using (public.is_admin());
drop policy if exists error_log_admin_delete on public.error_log;
create policy error_log_admin_delete on public.error_log for delete using (public.is_admin());
-- écriture : clé de service uniquement (instrumentation serveur, /api/log)

-- ── État du système (dernière exécution des tâches planifiées…) ─────
create table if not exists public.system_status (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.system_status enable row level security;
drop policy if exists system_status_admin_read on public.system_status;
create policy system_status_admin_read on public.system_status for select using (public.is_admin());

-- Entretien : appelé par la tâche planifiée
create or replace function public.housekeeping() returns jsonb
language plpgsql security definer set search_path = public as $$
declare a int; b int; c int;
begin
  delete from public.rate_limits where window_start < now() - interval '1 day';
  get diagnostics a = row_count;
  delete from public.error_log where created_at < now() - interval '90 days';
  get diagnostics b = row_count;
  delete from public.email_outbox where sent_at is not null and created_at < now() - interval '180 days';
  get diagnostics c = row_count;
  return jsonb_build_object('rate_limits', a, 'error_log', b, 'email_outbox', c);
end $$;
revoke all on function public.housekeeping() from public, anon, authenticated;
grant execute on function public.housekeeping() to service_role;

-- ── Contenu d'exemple : inventaire et purge ─────────────────────────
create or replace function public.sample_content_counts() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'teachers',            (select count(*) from public.teachers where is_sample),
    'programs',            (select count(*) from public.programs where is_sample),
    'news',                (select count(*) from public.news_posts where is_sample),
    'notices',             (select count(*) from public.notices where is_sample),
    'speakers',            (select count(*) from public.minbar_speakers where is_sample),
    'conferences',         (select count(*) from public.minbar_conferences where is_sample),
    'library',             (select count(*) from public.library_items where is_sample),
    'placement_questions', (select count(*) from public.placement_questions where is_sample)
  );
end $$;
revoke all on function public.sample_content_counts() from public, anon;
grant execute on function public.sample_content_counts() to authenticated;

-- Les questions du test de positionnement d'exemple ne sont supprimées que sur demande
-- (sans elles, le test ne fonctionne plus tant que de nouvelles questions ne sont pas saisies).
create or replace function public.purge_sample_content(p_include_placement boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare before jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  before := public.sample_content_counts();
  -- programmes référencés par des inscriptions réelles : conservés (dé-publiés)
  update public.programs set is_published = false
   where is_sample and exists (select 1 from public.enrolments e where e.program_id = programs.id);
  delete from public.programs p where p.is_sample and not exists (select 1 from public.enrolments e where e.program_id = p.id);
  delete from public.minbar_conferences where is_sample;
  delete from public.minbar_speakers where is_sample and not exists (select 1 from public.minbar_conferences c where c.speaker_id = minbar_speakers.id);
  delete from public.teachers t where t.is_sample and not exists (select 1 from public.course_groups g where g.teacher_id = t.profile_id and t.profile_id is not null);
  delete from public.news_posts where is_sample;
  delete from public.notices where is_sample;
  delete from public.library_items where is_sample;
  if p_include_placement then
    delete from public.placement_questions where is_sample;
  end if;
  insert into public.admin_audit (actor_id, action, target_type, details)
  values (auth.uid(), 'purge_sample', 'content', jsonb_build_object('before', before, 'placement', p_include_placement));
  return jsonb_build_object('before', before, 'after', public.sample_content_counts());
end $$;
revoke all on function public.purge_sample_content(boolean) from public, anon;
grant execute on function public.purge_sample_content(boolean) to authenticated;

-- ── RGPD : demandes des utilisateurs ────────────────────────────────
create table if not exists public.account_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  kind         text not null default 'deletion' check (kind in ('deletion')),
  status       text not null default 'pending' check (status in ('pending', 'done', 'cancelled')),
  reason       text check (char_length(reason) <= 1000),
  created_at   timestamptz not null default now(),
  processed_at timestamptz,
  processed_by uuid references public.profiles(id) on delete set null
);
create unique index if not exists account_requests_one_pending on public.account_requests (user_id, kind) where status = 'pending';
alter table public.account_requests enable row level security;
drop policy if exists account_requests_own_read on public.account_requests;
create policy account_requests_own_read on public.account_requests for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists account_requests_own_insert on public.account_requests;
create policy account_requests_own_insert on public.account_requests for insert
  with check (user_id = auth.uid() and status = 'pending' and processed_at is null and processed_by is null);
drop policy if exists account_requests_own_cancel on public.account_requests;
create policy account_requests_own_cancel on public.account_requests for update
  using (user_id = auth.uid() and status = 'pending')
  with check (user_id = auth.uid() and status = 'cancelled' and processed_by is null);
drop policy if exists account_requests_admin on public.account_requests;
create policy account_requests_admin on public.account_requests for update using (public.is_admin()) with check (public.is_admin());

-- Avertir les administrateurs d'une nouvelle demande
create or replace function public.account_request_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a.id, 'account_request',
      jsonb_build_object('name', coalesce((select full_name from public.profiles where id = new.user_id), '')),
      '/admin/comptes?demandes=1', new.id);
  end loop;
  return new;
end $$;
drop trigger if exists account_requests_notify on public.account_requests;
create trigger account_requests_notify after insert on public.account_requests for each row execute function public.account_request_notify();

-- Export de toutes les données personnelles de l'utilisateur connecté (droit d'accès / portabilité)
create or replace function public.my_data_export() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
declare uid uuid := auth.uid(); mail text;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select email into mail from auth.users where id = uid;
  return jsonb_build_object(
    'exported_at', now(),
    'account', (select to_jsonb(p) - 'stripe_customer_id' || jsonb_build_object('email', mail) from public.profiles p where p.id = uid),
    'notification_settings', (select to_jsonb(s) from public.notification_settings s where s.user_id = uid),
    'children', (select coalesce(jsonb_agg(jsonb_build_object('child_id', child_id, 'name', (select full_name from public.profiles where id = child_id))), '[]') from public.parent_links where parent_id = uid),
    'enrolments', (select coalesce(jsonb_agg(to_jsonb(e) - 'admin_note' - 'validated_by'), '[]') from public.enrolments e where e.user_id = uid),
    'placement_tests', (select coalesce(jsonb_agg(jsonb_build_object('discipline', discipline_id, 'score', score, 'max', max_score, 'level', recommended_level, 'date', created_at)), '[]') from public.placement_attempts where user_id = uid),
    'groups', (select coalesce(jsonb_agg(jsonb_build_object('group', g.name, 'joined_at', m.joined_at)), '[]') from public.group_members m join public.course_groups g on g.id = m.group_id where m.learner_id = uid),
    'attendance', (select coalesce(jsonb_agg(jsonb_build_object('session', a.session_id, 'status', a.status, 'note', a.note)), '[]') from public.attendance a where a.learner_id = uid),
    'absence_notices', (select coalesce(jsonb_agg(to_jsonb(n)), '[]') from public.absence_notices n where n.learner_id = uid),
    'submissions', (select coalesce(jsonb_agg(jsonb_build_object('assignment', s.assignment_id, 'body', s.body, 'file', s.file_name, 'submitted_at', s.submitted_at, 'score', s.score, 'feedback', s.feedback)), '[]') from public.submissions s where s.learner_id = uid),
    'progress_reports', (select coalesce(jsonb_agg(to_jsonb(r) - 'author_id'), '[]') from public.progress_reports r where r.learner_id = uid and r.shared),
    'recitation', (select coalesce(jsonb_agg(to_jsonb(r) - 'author_id'), '[]') from public.recitation_logs r where r.learner_id = uid),
    'exam_attempts', (select coalesce(jsonb_agg(jsonb_build_object('exam', x.exam_id, 'status', x.status, 'score', x.score, 'percent', x.percent, 'submitted_at', x.submitted_at)), '[]') from public.exam_attempts x where x.learner_id = uid),
    'certificates', (select coalesce(jsonb_agg(jsonb_build_object('serial', c.serial, 'kind', c.kind, 'name', c.learner_name, 'issued_at', c.issued_at, 'verify_code', c.verify_code)), '[]') from public.certificates c where c.learner_id = uid),
    'subscriptions', (select coalesce(jsonb_agg(jsonb_build_object('plan', plan_id, 'status', status, 'period_end', current_period_end)), '[]') from public.subscriptions where user_id = uid),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('amount_cents', amount_cents, 'currency', currency, 'method', method, 'status', status, 'reference', reference, 'date', created_at)), '[]') from public.payments where user_id = uid),
    'invoices', (select coalesce(jsonb_agg(jsonb_build_object('number', number, 'amount_cents', amount_cents, 'url', hosted_invoice_url, 'date', issued_at)), '[]') from public.invoices where user_id = uid),
    'messages_sent', (select coalesce(jsonb_agg(jsonb_build_object('conversation', conversation_id, 'body', body, 'date', created_at) order by created_at), '[]') from public.messages where sender_id = uid),
    'notifications', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'data', data, 'date', created_at, 'read_at', read_at) order by created_at desc), '[]') from (select * from public.notifications where user_id = uid order by created_at desc limit 500) n),
    'minbar_registrations', (select coalesce(jsonb_agg(jsonb_build_object('conference', conference_id, 'name', name, 'email', email, 'date', created_at)), '[]') from public.minbar_registrations where user_id = uid or lower(email) = lower(mail)),
    'minbar_questionnaires', (select coalesce(jsonb_agg(jsonb_build_object('conference', conference_id, 'score', score, 'max', max_score, 'date', created_at)), '[]') from public.minbar_responses where user_id = uid),
    'contact_messages', (select coalesce(jsonb_agg(jsonb_build_object('subject', subject, 'message', message, 'date', created_at)), '[]') from public.contact_messages where lower(email) = lower(mail)),
    'requests', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'status', status, 'date', created_at)), '[]') from public.account_requests where user_id = uid)
  );
end $$;
revoke all on function public.my_data_export() from public, anon;
grant execute on function public.my_data_export() to authenticated;

-- Anonymisation (droit à l'effacement). Les pièces comptables (paiements, factures) sont
-- conservées 10 ans (obligation légale) mais détachées de toute donnée d'identité ; les
-- attestations délivrées restent vérifiables. Le compte d'authentification est ensuite
-- supprimé par le serveur (auth.admin.deleteUser, suppression « douce »).
create or replace function public.anonymize_account(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r public.app_role;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_user = auth.uid() then raise exception 'cannot anonymize yourself'; end if;
  select role into r from public.profiles where id = p_user;
  if r is null then raise exception 'not found'; end if;
  if r = 'admin' then raise exception 'demote first'; end if;

  update public.profiles set full_name = 'Compte supprimé', phone = null, role = 'learner' where id = p_user;
  update public.teachers set profile_id = null where profile_id = p_user;
  update public.enrolments set learner_name = 'Compte supprimé', contact_email = 'supprime@anonyme.invalid',
         contact_phone = null, notes = null where user_id = p_user;
  update public.messages set body = '—' where sender_id = p_user;
  update public.submissions set body = '—', file_path = null, file_name = null where learner_id = p_user;
  delete from public.conversation_members where user_id = p_user;
  delete from public.notifications where user_id = p_user;
  delete from public.notification_settings where user_id = p_user;
  delete from public.parent_links where parent_id = p_user or child_id = p_user;
  delete from public.group_members where learner_id = p_user;
  delete from public.absence_notices where learner_id = p_user;
  update public.minbar_registrations set name = 'Anonyme', email = id::text || '@anonyme.invalid' where user_id = p_user;
  delete from public.email_outbox where user_id = p_user and sent_at is null;
  update public.account_requests set status = 'done', processed_at = now(), processed_by = auth.uid()
   where user_id = p_user and status = 'pending';
  insert into public.admin_audit (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'anonymize', 'profile', p_user::text, '{}'::jsonb);
end $$;
revoke all on function public.anonymize_account(uuid) from public, anon;
grant execute on function public.anonymize_account(uuid) to authenticated;
