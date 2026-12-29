-- ============================================================================
-- Académie Al-Bayan — Phase 4 : espace enseignant
-- Supports de cours, devoirs & copies, suivi pédagogique, suivi de récitation, annonces de groupe.
-- Fichiers : bucket privé "course" (chemins groups/<group_id>/...), téléversement direct par URL signée
-- préparée côté serveur, lecture par URL signée courte après contrôle des droits.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Stockage (uniquement si le schéma storage de Supabase est présent)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('course', 'course', false, 209715200)          -- 200 Mo max par fichier
    on conflict (id) do nothing;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Supports de cours
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.material_kind as enum ('pdf', 'document', 'audio', 'video', 'image', 'link');
exception when duplicate_object then null; end $$;

create table if not exists public.course_materials (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.course_groups(id) on delete cascade,
  session_id    uuid references public.class_sessions(id) on delete set null,
  title         text not null check (char_length(title) between 2 and 160),
  description   text check (char_length(description) <= 1000),
  kind          public.material_kind not null,
  file_path     text,
  file_name     text,
  size_bytes    bigint check (size_bytes >= 0),
  external_url  text check (external_url ~ '^https://'),
  is_published  boolean not null default true,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  check (file_path is not null or external_url is not null),
  check (file_path is null or file_path like 'groups/' || group_id::text || '/%')
);
create index if not exists course_materials_group_idx on public.course_materials (group_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Devoirs et copies
-- ---------------------------------------------------------------------------
create table if not exists public.assignments (
  id              uuid primary key default gen_random_uuid(),
  group_id        uuid not null references public.course_groups(id) on delete cascade,
  title           text not null check (char_length(title) between 2 and 160),
  instructions    text check (char_length(instructions) <= 5000),
  due_at          timestamptz not null,
  max_score       numeric(5,2) not null default 20 check (max_score > 0 and max_score <= 100),
  allow_files     boolean not null default true,
  material_id     uuid references public.course_materials(id) on delete set null,   -- énoncé joint
  is_published    boolean not null default true,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now()
);
create index if not exists assignments_group_idx on public.assignments (group_id, due_at desc);

do $$ begin
  create type public.submission_status as enum ('submitted', 'graded', 'returned');
exception when duplicate_object then null; end $$;

create table if not exists public.submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments(id) on delete cascade,
  learner_id     uuid not null references public.profiles(id) on delete cascade,
  body           text check (char_length(body) <= 10000),
  file_path      text,
  file_name      text,
  status         public.submission_status not null default 'submitted',
  submitted_at   timestamptz not null default now(),
  score          numeric(5,2) check (score >= 0),
  feedback       text check (char_length(feedback) <= 3000),
  graded_by      uuid references public.profiles(id) on delete set null,
  graded_at      timestamptz,
  unique (assignment_id, learner_id),
  check (body is not null or file_path is not null)
);
create index if not exists submissions_assignment_idx on public.submissions (assignment_id);

create or replace function public.assignment_group(a uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select group_id from public.assignments where id = a
$$;

/** L'apprenant ne touche ni à la note, ni à l'appréciation, ni au statut ; il ne modifie plus une copie corrigée. */
create or replace function public.protect_submission() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  g uuid := public.assignment_group(new.assignment_id);
  grader boolean := public.is_admin() or public.is_group_teacher(g);
begin
  if grader then
    if tg_op = 'UPDATE' and new.score is distinct from old.score then
      if new.score > (select max_score from public.assignments where id = new.assignment_id) then
        raise exception 'score above maximum';
      end if;
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'submitted'; new.score := null; new.feedback := null; new.graded_by := null; new.graded_at := null;
    new.submitted_at := now();
    return new;
  end if;
  if old.status = 'graded' then raise exception 'submission already graded'; end if;
  new.status := 'submitted'; new.score := old.score; new.feedback := old.feedback;
  new.graded_by := old.graded_by; new.graded_at := old.graded_at; new.learner_id := old.learner_id;
  new.assignment_id := old.assignment_id; new.submitted_at := now();
  return new;
end $$;

drop trigger if exists submissions_protect on public.submissions;
create trigger submissions_protect before insert or update on public.submissions
  for each row execute function public.protect_submission();

-- ---------------------------------------------------------------------------
-- Suivi pédagogique (bilans) et suivi de récitation (Coran)
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.level_advice as enum ('continue', 'advance', 'consolidate');
exception when duplicate_object then null; end $$;

create table if not exists public.progress_reports (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.course_groups(id) on delete cascade,
  learner_id    uuid not null references public.profiles(id) on delete cascade,
  author_id     uuid references public.profiles(id) on delete set null,
  skills        jsonb not null default '{}'::jsonb,       -- { "reading": 4, "writing": 3, ... } notes de 1 à 5
  strengths     text check (char_length(strengths) <= 2000),
  to_improve    text check (char_length(to_improve) <= 2000),
  next_goals    text check (char_length(next_goals) <= 2000),
  advice        public.level_advice not null default 'continue',
  shared        boolean not null default true,              -- visible par l'apprenant (et ses parents)
  created_at    timestamptz not null default now(),
  check (jsonb_typeof(skills) = 'object')
);
create index if not exists progress_reports_learner_idx on public.progress_reports (learner_id, created_at desc);

do $$ begin
  create type public.recitation_grade as enum ('excellent', 'good', 'review');
exception when duplicate_object then null; end $$;

create table if not exists public.recitation_logs (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.course_groups(id) on delete cascade,
  learner_id    uuid not null references public.profiles(id) on delete cascade,
  session_id    uuid references public.class_sessions(id) on delete set null,
  surah         smallint not null check (surah between 1 and 114),
  from_ayah     smallint not null check (from_ayah >= 1),
  to_ayah       smallint not null,
  kind          text not null default 'memorization' check (kind in ('memorization', 'revision', 'reading')),
  grade         public.recitation_grade not null,
  note          text check (char_length(note) <= 500),
  author_id     uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  check (to_ayah >= from_ayah and to_ayah <= 286)
);
create index if not exists recitation_logs_learner_idx on public.recitation_logs (learner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Annonces de groupe
-- ---------------------------------------------------------------------------
create table if not exists public.group_announcements (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.course_groups(id) on delete cascade,
  author_id   uuid references public.profiles(id) on delete set null,
  body        text not null check (char_length(body) between 2 and 2000),
  pinned      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists group_announcements_idx on public.group_announcements (group_id, pinned desc, created_at desc);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.course_materials   enable row level security;
alter table public.assignments        enable row level security;
alter table public.submissions        enable row level security;
alter table public.progress_reports   enable row level security;
alter table public.recitation_logs    enable row level security;
alter table public.group_announcements enable row level security;

-- Supports : enseignant du groupe / admin gèrent ; membres lisent les supports publiés
drop policy if exists materials_read on public.course_materials;
create policy materials_read on public.course_materials for select
  using (public.is_admin() or public.is_group_teacher(group_id) or (is_published and public.is_group_member(group_id)));
drop policy if exists materials_write on public.course_materials;
create policy materials_write on public.course_materials for all
  using (public.is_admin() or public.is_group_teacher(group_id))
  with check (public.is_admin() or public.is_group_teacher(group_id));

-- Devoirs
drop policy if exists assignments_read on public.assignments;
create policy assignments_read on public.assignments for select
  using (public.is_admin() or public.is_group_teacher(group_id) or (is_published and public.is_group_member(group_id)));
drop policy if exists assignments_write on public.assignments;
create policy assignments_write on public.assignments for all
  using (public.is_admin() or public.is_group_teacher(group_id))
  with check (public.is_admin() or public.is_group_teacher(group_id));

-- Copies : l'apprenant lit/dépose/modifie la sienne (avant l'échéance + 7 jours de tolérance, et tant qu'elle n'est pas corrigée) ;
-- l'enseignant du groupe et l'admin lisent et corrigent.
drop policy if exists submissions_read on public.submissions;
create policy submissions_read on public.submissions for select
  using (learner_id = auth.uid() or public.is_admin() or public.is_group_teacher(public.assignment_group(assignment_id)));
drop policy if exists submissions_insert_own on public.submissions;
create policy submissions_insert_own on public.submissions for insert
  with check (learner_id = auth.uid()
    and public.is_group_member(public.assignment_group(assignment_id))
    and exists (select 1 from public.assignments a where a.id = assignment_id and a.is_published and a.due_at + interval '7 days' > now()));
drop policy if exists submissions_update on public.submissions;
create policy submissions_update on public.submissions for update
  using (learner_id = auth.uid() or public.is_admin() or public.is_group_teacher(public.assignment_group(assignment_id)))
  with check (learner_id = auth.uid() or public.is_admin() or public.is_group_teacher(public.assignment_group(assignment_id)));

-- Bilans : l'apprenant lit les siens s'ils sont partagés ; les parents liés aussi
drop policy if exists reports_read on public.progress_reports;
create policy reports_read on public.progress_reports for select
  using (public.is_admin() or public.is_group_teacher(group_id)
    or (shared and (learner_id = auth.uid()
      or exists (select 1 from public.parent_links gs where gs.child_id = learner_id and gs.parent_id = auth.uid()))));
drop policy if exists reports_write on public.progress_reports;
create policy reports_write on public.progress_reports for all
  using (public.is_admin() or public.is_group_teacher(group_id))
  with check ((public.is_admin() or public.is_group_teacher(group_id))
    and exists (select 1 from public.group_members m where m.group_id = progress_reports.group_id and m.learner_id = progress_reports.learner_id));

-- Récitation
drop policy if exists recitation_read on public.recitation_logs;
create policy recitation_read on public.recitation_logs for select
  using (learner_id = auth.uid() or public.is_admin() or public.is_group_teacher(group_id)
    or exists (select 1 from public.parent_links gs where gs.child_id = learner_id and gs.parent_id = auth.uid()));
drop policy if exists recitation_write on public.recitation_logs;
create policy recitation_write on public.recitation_logs for all
  using (public.is_admin() or public.is_group_teacher(group_id))
  with check ((public.is_admin() or public.is_group_teacher(group_id))
    and exists (select 1 from public.group_members m where m.group_id = recitation_logs.group_id and m.learner_id = recitation_logs.learner_id));

-- Annonces
drop policy if exists announcements_read on public.group_announcements;
create policy announcements_read on public.group_announcements for select
  using (public.is_admin() or public.is_group_teacher(group_id) or public.is_group_member(group_id));
drop policy if exists announcements_write on public.group_announcements;
create policy announcements_write on public.group_announcements for all
  using (public.is_admin() or public.is_group_teacher(group_id))
  with check (public.is_admin() or public.is_group_teacher(group_id));
