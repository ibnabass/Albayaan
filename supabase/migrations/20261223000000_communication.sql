-- ============================================================================
-- Académie Al-Bayan — Phase 6 : communication
-- Messagerie interne (qui peut écrire à qui est décidé en base), centre de notifications
-- alimenté par déclencheurs, préférences d'envoi, file d'e-mails, rappels automatiques,
-- communiqués ciblés. Les noms des autres utilisateurs ne sont exposés qu'au travers
-- de fonctions qui filtrent sur l'utilisateur connecté.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Préférences
-- ---------------------------------------------------------------------------
create table if not exists public.notification_settings (
  user_id         uuid primary key references public.profiles(id) on delete cascade,
  email_messages  boolean not null default true,
  email_courses   boolean not null default true,    -- devoirs, examens, notes, annonces, annulations
  email_reminders boolean not null default true,    -- rappels de séance, d'échéance, de conférence
  email_news      boolean not null default true,    -- communiqués de l'académie
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Notifications et file d'e-mails
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  kind        text not null check (kind ~ '^[a-z_]{3,40}$'),
  data        jsonb not null default '{}'::jsonb,   -- paramètres du texte (traduit à l'affichage)
  link        text check (link ~ '^/'),             -- chemin sans langue, ex. /espace/cours/<id>
  ref_id      uuid,                                 -- objet concerné (conversation, séance…)
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where read_at is null;

create table if not exists public.email_outbox (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.profiles(id) on delete cascade,
  to_email      text not null check (to_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  locale        text not null default 'fr' check (locale in ('fr', 'ar', 'en')),
  kind          text not null,
  data          jsonb not null default '{}'::jsonb,
  link          text,
  scheduled_for timestamptz not null default now(),
  attempts      int not null default 0,
  last_error    text,
  sent_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists email_outbox_pending_idx on public.email_outbox (scheduled_for) where sent_at is null;

-- Journal anti-doublon des rappels
create table if not exists public.reminder_log (
  kind       text not null,
  ref_id     uuid not null,
  recipient  text not null,          -- user_id ou adresse e-mail
  created_at timestamptz not null default now(),
  primary key (kind, ref_id, recipient)
);

/** Catégorie de préférence d'une notification (null = toujours envoyée : compte, inscription) */
create or replace function public.notif_category(k text) returns text
language sql immutable as $$
  select case
    when k = 'message' then 'messages'
    when k in ('homework_new', 'homework_graded', 'homework_returned', 'exam_published', 'exam_graded', 'certificate', 'announcement', 'session_cancelled', 'material_new') then 'courses'
    when k in ('session_day', 'session_hour', 'homework_due', 'exam_closing', 'minbar_reminder') then 'reminders'
    when k = 'communique' then 'news'
    else null end
$$;

/** Types de notification qui ne partent pas par e-mail (trop fréquents) */
create or replace function public.notif_email_default(k text) returns boolean
language sql immutable as $$ select k not in ('material_new', 'session_hour') $$;

/**
 * Crée une notification et, selon les préférences, un e-mail.
 * p_merge : si une notification non lue du même type existe pour le même objet, on la met à jour
 * (pas de nouvel e-mail) — utile pour les messages d'une même conversation.
 */
create or replace function public.notify(p_user uuid, p_kind text, p_data jsonb, p_link text, p_ref uuid default null, p_merge boolean default false)
returns void language plpgsql security definer set search_path = public, auth as $$
declare existing uuid; cat text; wants boolean := true; addr text; loc text;
begin
  if p_user is null then return; end if;
  if p_merge and p_ref is not null then
    select id into existing from public.notifications
     where user_id = p_user and kind = p_kind and ref_id = p_ref and read_at is null limit 1;
    if existing is not null then
      update public.notifications
         set data = p_data || jsonb_build_object('count', coalesce((data->>'count')::int, 1) + 1), created_at = now()
       where id = existing;
      return;
    end if;
  end if;
  insert into public.notifications (user_id, kind, data, link, ref_id) values (p_user, p_kind, coalesce(p_data, '{}'), p_link, p_ref);

  if not public.notif_email_default(p_kind) then return; end if;
  cat := public.notif_category(p_kind);
  if cat is not null then
    select case cat when 'messages' then email_messages when 'courses' then email_courses when 'reminders' then email_reminders when 'news' then email_news end
      into wants from public.notification_settings where user_id = p_user;
    wants := coalesce(wants, true);
  end if;
  if not wants then return; end if;
  select u.email, coalesce(p.locale::text, 'fr') into addr, loc from auth.users u left join public.profiles p on p.id = u.id where u.id = p_user;
  if addr is null or addr !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return; end if;   -- adresse absente ou invalide : notification seule
  -- Messages : léger délai pour regrouper les envois rapprochés et éviter l'e-mail si le message est lu entre-temps
  insert into public.email_outbox (user_id, to_email, locale, kind, data, link, scheduled_for)
  values (p_user, addr, loc, p_kind, coalesce(p_data, '{}'), p_link, now() + case when p_kind = 'message' then interval '10 minutes' else interval '0' end);
end $$;
revoke all on function public.notify(uuid, text, jsonb, text, uuid, boolean) from public, anon, authenticated;

/** Notifie tous les membres d'un groupe (et optionnellement l'enseignant) */
create or replace function public.notify_group(p_group uuid, p_kind text, p_data jsonb, p_link text, p_ref uuid default null, p_include_teacher boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select learner_id as uid from public.group_members where group_id = p_group
           union select teacher_id from public.course_groups where id = p_group and p_include_teacher and teacher_id is not null loop
    perform public.notify(r.uid, p_kind, p_data, p_link, p_ref);
  end loop;
end $$;
revoke all on function public.notify_group(uuid, text, jsonb, text, uuid, boolean) from public, anon, authenticated;

create or replace function public.group_label(g uuid) returns text
language sql stable security definer set search_path = public as $$ select name from public.course_groups where id = g $$;

-- ---------------------------------------------------------------------------
-- Messagerie
-- ---------------------------------------------------------------------------
do $$ begin create type public.conversation_kind as enum ('direct', 'group', 'support'); exception when duplicate_object then null; end $$;

create table if not exists public.conversations (
  id              uuid primary key default gen_random_uuid(),
  kind            public.conversation_kind not null,
  group_id        uuid references public.course_groups(id) on delete cascade,
  subject         text check (char_length(subject) <= 160),
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  last_read_at    timestamptz not null default now(),
  muted           boolean not null default false,
  primary key (conversation_id, user_id)
);
create index if not exists conversation_members_user_idx on public.conversation_members (user_id);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id       uuid references public.profiles(id) on delete set null,
  body            text not null check (char_length(trim(body)) between 1 and 4000),
  created_at      timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

create or replace function public.is_conversation_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversation_members where conversation_id = c and user_id = auth.uid())
$$;

/** Nom affiché d'un utilisateur (nom saisi à l'inscription pour un apprenant, sinon profil) */
create or replace function public.display_name(u uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select e.learner_name from public.group_members gm join public.enrolments e on e.id = gm.enrolment_id where gm.learner_id = u order by gm.joined_at desc limit 1),
    (select coalesce(nullif(full_name, ''), '—') from public.profiles where id = u), '—')
$$;

/** Qui peut écrire à qui : admin ↔ tous ; enseignant ↔ apprenants de ses groupes ; parent → enseignants des groupes de ses enfants */
create or replace function public.can_contact(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a <> b and (
    exists (select 1 from public.profiles where id in (a, b) and role = 'admin')
    or exists (select 1 from public.course_groups g join public.group_members m on m.group_id = g.id
               where (g.teacher_id = a and m.learner_id = b) or (g.teacher_id = b and m.learner_id = a))
    or exists (select 1 from public.parent_links pl join public.group_members m on m.learner_id = pl.child_id join public.course_groups g on g.id = m.group_id
               where (pl.parent_id = a and g.teacher_id = b) or (pl.parent_id = b and g.teacher_id = a))
    or exists (select 1 from public.parent_links pl where (pl.parent_id = a and pl.child_id = b) or (pl.parent_id = b and pl.child_id = a))
  )
$$;

/** Personnes que l'utilisateur connecté peut contacter */
create or replace function public.my_contacts() returns table (user_id uuid, name text, role public.app_role, context text)
language sql stable security definer set search_path = public as $$
  select p.id, public.display_name(p.id), p.role,
    (select string_agg(distinct g.name, ' · ') from public.course_groups g left join public.group_members m on m.group_id = g.id
      where (g.teacher_id = p.id and m.learner_id = auth.uid()) or (g.teacher_id = auth.uid() and m.learner_id = p.id))
  from public.profiles p
  where p.role <> 'admin' and public.can_contact(auth.uid(), p.id)
  order by 3 desc, 2
  limit 500
$$;

/** Ouvre (ou reprend) une conversation et y poste le premier message.
 *  p_with  : destinataire (conversation directe, réutilisée si elle existe) ;
 *  p_group : tout un groupe (enseignant du groupe ou admin) ;
 *  ni l'un ni l'autre : l'administration (tous les admins). */
create or replace function public.start_conversation(p_with uuid, p_group uuid, p_subject text, p_body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); cid uuid; k public.conversation_kind;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if char_length(trim(coalesce(p_body, ''))) = 0 then raise exception 'empty message'; end if;
  if p_group is not null then
    if not (public.is_admin() or public.is_group_teacher(p_group)) then raise exception 'not allowed'; end if;
    k := 'group';
    insert into public.conversations (kind, group_id, subject, created_by) values (k, p_group, left(p_subject, 160), me) returning id into cid;
    insert into public.conversation_members (conversation_id, user_id)
      select cid, me union select cid, learner_id from public.group_members where group_id = p_group
      union select cid, teacher_id from public.course_groups where id = p_group and teacher_id is not null
      on conflict do nothing;
  elsif p_with is not null then
    if not public.can_contact(me, p_with) then raise exception 'not allowed'; end if;
    select c.id into cid from public.conversations c
      where c.kind = 'direct'
        and exists (select 1 from public.conversation_members x where x.conversation_id = c.id and x.user_id = me)
        and exists (select 1 from public.conversation_members x where x.conversation_id = c.id and x.user_id = p_with)
        and (select count(*) from public.conversation_members x where x.conversation_id = c.id) = 2
      limit 1;
    if cid is null then
      insert into public.conversations (kind, subject, created_by) values ('direct', left(p_subject, 160), me) returning id into cid;
      insert into public.conversation_members (conversation_id, user_id) values (cid, me), (cid, p_with);
    end if;
  else
    insert into public.conversations (kind, subject, created_by) values ('support', left(p_subject, 160), me) returning id into cid;
    insert into public.conversation_members (conversation_id, user_id)
      select cid, me union select cid, id from public.profiles where role = 'admin' on conflict do nothing;
  end if;
  insert into public.messages (conversation_id, sender_id, body) values (cid, me, left(trim(p_body), 4000));
  return cid;
end $$;

/** Liste des conversations de l'utilisateur connecté, avec participants, dernier message et non-lus */
create or replace function public.my_conversations() returns table (
  id uuid, kind public.conversation_kind, subject text, group_name text, last_message_at timestamptz,
  participants text, last_body text, last_sender text, unread int, muted boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.kind, c.subject, (select name from public.course_groups where id = c.group_id), c.last_message_at,
    case c.kind when 'support' then null else
      (select string_agg(public.display_name(x.user_id), ', ' order by public.display_name(x.user_id)) from public.conversation_members x where x.conversation_id = c.id and x.user_id <> auth.uid()) end,
    (select left(body, 160) from public.messages m where m.conversation_id = c.id order by created_at desc limit 1),
    (select case when m.sender_id = auth.uid() then null else public.display_name(m.sender_id) end from public.messages m where m.conversation_id = c.id order by created_at desc limit 1),
    (select count(*)::int from public.messages m where m.conversation_id = c.id and m.created_at > me.last_read_at and m.sender_id is distinct from auth.uid()),
    me.muted
  from public.conversations c join public.conversation_members me on me.conversation_id = c.id and me.user_id = auth.uid()
  order by c.last_message_at desc
  limit 200
$$;

/** Fil d'une conversation (membres uniquement) ; marque comme lu */
create or replace function public.conversation_thread(p_conversation uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c record; res jsonb;
begin
  if not public.is_conversation_member(p_conversation) then raise exception 'not allowed'; end if;
  select * into c from public.conversations where id = p_conversation;
  res := jsonb_build_object(
    'id', c.id, 'kind', c.kind, 'subject', c.subject, 'group_id', c.group_id, 'group_name', public.group_label(c.group_id),
    'members', (select jsonb_agg(jsonb_build_object('id', x.user_id, 'name', public.display_name(x.user_id), 'role', p.role) order by p.role desc)
                from public.conversation_members x join public.profiles p on p.id = x.user_id where x.conversation_id = c.id),
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'sender_id', m.sender_id, 'sender', public.display_name(m.sender_id), 'body', m.body, 'created_at', m.created_at) order by m.created_at), '[]')
                 from (select * from public.messages where conversation_id = c.id order by created_at desc limit 300) m));
  update public.conversation_members set last_read_at = now() where conversation_id = p_conversation and user_id = auth.uid();
  update public.notifications set read_at = now() where user_id = auth.uid() and kind = 'message' and ref_id = p_conversation and read_at is null;
  return res;
end $$;

-- Nouveau message : horodatage de la conversation + notifications des autres membres (fusionnées par conversation)
create or replace function public.on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record; r record; sender text;
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id returning * into c;
  update public.conversation_members set last_read_at = new.created_at where conversation_id = new.conversation_id and user_id = new.sender_id;
  sender := public.display_name(new.sender_id);
  for r in select user_id from public.conversation_members where conversation_id = new.conversation_id and user_id is distinct from new.sender_id and not muted loop
    perform public.notify(r.user_id, 'message',
      jsonb_build_object('from', sender, 'subject', coalesce(c.subject, ''), 'excerpt', left(new.body, 140)),
      '/messages/' || new.conversation_id, new.conversation_id, true);
  end loop;
  return new;
end $$;
drop trigger if exists messages_after_insert on public.messages;
create trigger messages_after_insert after insert on public.messages for each row execute function public.on_message();

-- E-mail de message annulé s'il a été lu avant l'envoi différé
create or replace function public.on_message_read() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.read_at is not null and old.read_at is null and new.kind = 'message' then
    delete from public.email_outbox where user_id = new.user_id and kind = 'message' and sent_at is null
      and link = new.link;
  end if;
  return new;
end $$;
drop trigger if exists notifications_read on public.notifications;
create trigger notifications_read after update of read_at on public.notifications for each row execute function public.on_message_read();

-- ---------------------------------------------------------------------------
-- Déclencheurs pédagogiques → notifications
-- ---------------------------------------------------------------------------
create or replace function public.on_assignment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    perform public.notify_group(new.group_id, 'homework_new', jsonb_build_object('title', new.title, 'group', public.group_label(new.group_id), 'due', new.due_at),
      '/espace/cours/' || new.group_id || '?onglet=homework', new.id);
  end if;
  return new;
end $$;
drop trigger if exists assignments_notify on public.assignments;
create trigger assignments_notify after insert or update of is_published on public.assignments for each row execute function public.on_assignment();

create or replace function public.on_material() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    perform public.notify_group(new.group_id, 'material_new', jsonb_build_object('title', new.title, 'group', public.group_label(new.group_id)),
      '/espace/cours/' || new.group_id || '?onglet=materials', new.id);
  end if;
  return new;
end $$;
drop trigger if exists materials_notify on public.course_materials;
create trigger materials_notify after insert or update of is_published on public.course_materials for each row execute function public.on_material();

create or replace function public.on_submission_graded() returns trigger
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  if new.status is distinct from old.status and new.status in ('graded', 'returned') then
    select * into a from public.assignments where id = new.assignment_id;
    perform public.notify(new.learner_id, case new.status when 'graded' then 'homework_graded' else 'homework_returned' end,
      jsonb_build_object('title', a.title, 'score', new.score, 'max', a.max_score),
      '/espace/cours/' || a.group_id || '?onglet=homework#' || a.id, a.id);
  end if;
  return new;
end $$;
drop trigger if exists submissions_notify on public.submissions;
create trigger submissions_notify after update of status on public.submissions for each row execute function public.on_submission_graded();

create or replace function public.on_exam() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    perform public.notify_group(new.group_id, 'exam_published',
      jsonb_build_object('title', new.title, 'group', public.group_label(new.group_id), 'opens', new.opens_at, 'closes', new.closes_at, 'level', new.kind = 'level'),
      '/espace/examens', new.id);
  end if;
  return new;
end $$;
drop trigger if exists exams_notify on public.exams;
create trigger exams_notify after insert or update of is_published on public.exams for each row execute function public.on_exam();

create or replace function public.on_attempt_graded() returns trigger
language plpgsql security definer set search_path = public as $$
declare e record;
begin
  if new.status = 'graded' and old.status is distinct from 'graded' then
    select * into e from public.exams where id = new.exam_id;
    perform public.notify(new.learner_id, 'exam_graded', jsonb_build_object('title', e.title, 'score', new.score, 'max', new.max_score, 'passed', new.passed),
      '/espace/examens/tentative/' || new.id, new.id);
  end if;
  return new;
end $$;
drop trigger if exists attempts_notify on public.exam_attempts;
create trigger attempts_notify after update of status on public.exam_attempts for each row execute function public.on_attempt_graded();

create or replace function public.on_certificate() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.learner_id, 'certificate', jsonb_build_object('serial', new.serial, 'kind', new.kind, 'level', new.level_rank), '/espace/attestations', new.id);
  return new;
end $$;
drop trigger if exists certificates_notify on public.certificates;
create trigger certificates_notify after insert on public.certificates for each row execute function public.on_certificate();

create or replace function public.on_group_announcement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_group(new.group_id, 'announcement', jsonb_build_object('group', public.group_label(new.group_id), 'excerpt', left(new.body, 200)),
    '/espace/cours/' || new.group_id || '?onglet=news', new.id);
  return new;
end $$;
drop trigger if exists announcements_notify on public.group_announcements;
create trigger announcements_notify after insert on public.group_announcements for each row execute function public.on_group_announcement();

create or replace function public.on_session_cancelled() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' and new.starts_at > now() then
    perform public.notify_group(new.group_id, 'session_cancelled',
      jsonb_build_object('group', public.group_label(new.group_id), 'date', new.starts_at, 'reason', coalesce(new.cancelled_reason, '')),
      '/espace/emploi-du-temps', new.id, true);
  end if;
  return new;
end $$;
drop trigger if exists sessions_notify on public.class_sessions;
create trigger sessions_notify after update of status on public.class_sessions for each row execute function public.on_session_cancelled();

create or replace function public.on_enrolment_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('active', 'rejected') then
    perform public.notify(new.user_id, case new.status when 'active' then 'enrolment_active' else 'enrolment_rejected' end,
      jsonb_build_object('learner', new.learner_name, 'note', coalesce(new.admin_note, '')), '/espace/inscriptions', new.id);
  end if;
  return new;
end $$;
drop trigger if exists enrolments_notify on public.enrolments;
create trigger enrolments_notify after update of status on public.enrolments for each row execute function public.on_enrolment_status();

-- ---------------------------------------------------------------------------
-- Rappels automatiques (appelés toutes les 15 min par la tâche planifiée, rôle service)
-- ---------------------------------------------------------------------------
create or replace function public.queue_reminders() returns int
language plpgsql security definer set search_path = public, auth as $$
declare r record; n int := 0;
begin
  -- Séance : la veille (24 h avant, si la séance est à plus de 2 h) et 1 h avant
  for r in
    select s.id, s.group_id, s.starts_at, m.uid, 'session_day' k from public.class_sessions s
      cross join lateral (select learner_id uid from public.group_members where group_id = s.group_id union select teacher_id from public.course_groups where id = s.group_id and teacher_id is not null) m
      where s.status = 'scheduled' and s.starts_at between now() + interval '2 hours' and now() + interval '24 hours'
    union all
    select s.id, s.group_id, s.starts_at, m.uid, 'session_hour' from public.class_sessions s
      cross join lateral (select learner_id uid from public.group_members where group_id = s.group_id union select teacher_id from public.course_groups where id = s.group_id and teacher_id is not null) m
      where s.status = 'scheduled' and s.starts_at between now() and now() + interval '75 minutes'
  loop
    insert into public.reminder_log (kind, ref_id, recipient) values (r.k, r.id, r.uid::text) on conflict do nothing;
    if found then
      perform public.notify(r.uid, r.k, jsonb_build_object('group', public.group_label(r.group_id), 'date', r.starts_at), '/espace/emploi-du-temps', r.id);
      n := n + 1;
    end if;
  end loop;

  -- Devoir à rendre dans les 24 h, pas encore rendu
  for r in select a.id, a.group_id, a.title, a.due_at, m.learner_id uid from public.assignments a join public.group_members m on m.group_id = a.group_id
           where a.is_published and a.due_at between now() and now() + interval '24 hours'
             and not exists (select 1 from public.submissions s where s.assignment_id = a.id and s.learner_id = m.learner_id and s.status <> 'returned') loop
    insert into public.reminder_log (kind, ref_id, recipient) values ('homework_due', r.id, r.uid::text) on conflict do nothing;
    if found then
      perform public.notify(r.uid, 'homework_due', jsonb_build_object('title', r.title, 'due', r.due_at), '/espace/cours/' || r.group_id || '?onglet=homework#' || r.id, r.id);
      n := n + 1;
    end if;
  end loop;

  -- Examen qui ferme dans les 24 h, sans tentative
  for r in select e.id, e.title, e.closes_at, m.learner_id uid from public.exams e join public.group_members m on m.group_id = e.group_id
           where e.is_published and e.opens_at <= now() and e.closes_at between now() and now() + interval '24 hours'
             and not exists (select 1 from public.exam_attempts x where x.exam_id = e.id and x.learner_id = m.learner_id) loop
    insert into public.reminder_log (kind, ref_id, recipient) values ('exam_closing', r.id, r.uid::text) on conflict do nothing;
    if found then
      perform public.notify(r.uid, 'exam_closing', jsonb_build_object('title', r.title, 'closes', r.closes_at), '/espace/examens', r.id);
      n := n + 1;
    end if;
  end loop;

  -- Conférence Al-Minbar le lendemain : inscrits avec compte (notification) ou sans compte (e-mail seul)
  for r in select c.id, c.slug, c.title, c.starts_at, g.user_id, g.email, g.locale from public.minbar_conferences c join public.minbar_registrations g on g.conference_id = c.id
           where c.is_published and c.starts_at between now() + interval '2 hours' and now() + interval '26 hours' loop
    insert into public.reminder_log (kind, ref_id, recipient) values ('minbar_reminder', r.id, coalesce(r.user_id::text, lower(r.email))) on conflict do nothing;
    if found then
      if r.user_id is not null then
        perform public.notify(r.user_id, 'minbar_reminder', jsonb_build_object('title', r.title, 'date', r.starts_at), '/al-minbar/' || r.slug, r.id);
      else
        insert into public.email_outbox (to_email, locale, kind, data, link)
        values (r.email, r.locale::text, 'minbar_reminder', jsonb_build_object('title', r.title, 'date', r.starts_at), '/al-minbar/' || r.slug);
      end if;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
revoke all on function public.queue_reminders() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Communiqués de l'académie
-- ---------------------------------------------------------------------------
do $$ begin create type public.communique_audience as enum ('all', 'learners', 'teachers', 'parents', 'group'); exception when duplicate_object then null; end $$;

create table if not exists public.communiques (
  id               uuid primary key default gen_random_uuid(),
  subject          jsonb not null,                  -- {fr, ar, en} (au moins fr)
  body             jsonb not null,
  audience         public.communique_audience not null default 'all',
  group_id         uuid references public.course_groups(id) on delete set null,
  send_email       boolean not null default true,
  sent_at          timestamptz,
  recipients_count int,
  created_by       uuid references public.profiles(id) on delete set null,
  created_at       timestamptz not null default now(),
  check (subject ? 'fr' and body ? 'fr'),
  check (audience <> 'group' or group_id is not null)
);

create or replace function public.send_communique(p_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare c record; r record; n int := 0;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select * into c from public.communiques where id = p_id for update;
  if c is null or c.sent_at is not null then raise exception 'already sent'; end if;
  for r in
    select id uid from public.profiles p where
      (c.audience = 'all') or (c.audience = 'learners' and p.role = 'learner') or (c.audience = 'teachers' and p.role = 'teacher') or (c.audience = 'parents' and p.role = 'parent')
    union
    select learner_id from public.group_members where c.audience = 'group' and group_id = c.group_id
    union
    select teacher_id from public.course_groups where c.audience = 'group' and id = c.group_id and teacher_id is not null
  loop
    if c.send_email then
      perform public.notify(r.uid, 'communique', jsonb_build_object('subject', c.subject, 'excerpt', c.body), '/notifications', c.id);
    else
      insert into public.notifications (user_id, kind, data, link, ref_id) values (r.uid, 'communique', jsonb_build_object('subject', c.subject, 'excerpt', c.body), '/notifications', c.id);
    end if;
    n := n + 1;
  end loop;
  update public.communiques set sent_at = now(), recipients_count = n where id = p_id;
  return n;
end $$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.notification_settings enable row level security;
alter table public.notifications         enable row level security;
alter table public.email_outbox          enable row level security;
alter table public.reminder_log          enable row level security;
alter table public.conversations         enable row level security;
alter table public.conversation_members  enable row level security;
alter table public.messages              enable row level security;
alter table public.communiques           enable row level security;

drop policy if exists settings_own on public.notification_settings;
create policy settings_own on public.notification_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Notifications : lecture et marquage « lu » de ses propres notifications ; création uniquement par les fonctions
drop policy if exists notifications_own_read on public.notifications;
create policy notifications_own_read on public.notifications for select using (user_id = auth.uid());
drop policy if exists notifications_own_update on public.notifications;
create policy notifications_own_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists notifications_own_delete on public.notifications;
create policy notifications_own_delete on public.notifications for delete using (user_id = auth.uid());

drop policy if exists outbox_admin on public.email_outbox;
create policy outbox_admin on public.email_outbox for select using (public.is_admin());

drop policy if exists conversations_member on public.conversations;
create policy conversations_member on public.conversations for select using (public.is_conversation_member(id) or public.is_admin());
drop policy if exists conv_members_read on public.conversation_members;
create policy conv_members_read on public.conversation_members for select using (public.is_conversation_member(conversation_id));
drop policy if exists conv_members_self on public.conversation_members;
create policy conv_members_self on public.conversation_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists messages_read on public.messages;
create policy messages_read on public.messages for select using (public.is_conversation_member(conversation_id));
drop policy if exists messages_send on public.messages;
create policy messages_send on public.messages for insert with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));

drop policy if exists communiques_admin on public.communiques;
create policy communiques_admin on public.communiques for all using (public.is_admin()) with check (public.is_admin());

-- L'utilisateur ne modifie que last_read_at / muted de sa ligne de membre
create or replace function public.protect_member_row() returns trigger
language plpgsql as $$
begin
  if new.conversation_id <> old.conversation_id or new.user_id <> old.user_id then raise exception 'not allowed'; end if;
  return new;
end $$;
drop trigger if exists conversation_members_protect on public.conversation_members;
create trigger conversation_members_protect before update on public.conversation_members for each row execute function public.protect_member_row();

-- Temps réel (Supabase) : nouveaux messages et notifications, filtrés par la RLS
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end;
  end if;
end $$;
