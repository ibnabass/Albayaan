-- ════════════════════════════════════════════════════════════════════
-- Académie Al-Bayan — Phase 3 : organisation des cours
-- Groupes (1/1, 1/2, 5–10) rattachés à une formation et à un enseignant, créneaux hebdomadaires,
-- fermetures de l'académie, séances générées, classes virtuelles, présences et absences signalées.
-- ════════════════════════════════════════════════════════════════════

-- ── Groupes : formation, enseignant (fiche publique), lien de classe virtuelle, période ──
alter table public.course_groups
  add column program_id  uuid references public.programs on delete set null,
  add column teacher_ref uuid references public.teachers on delete set null,
  add column video_url   text,            -- lien Zoom récurrent du groupe (mode « liens »)
  add column starts_on   date,
  add column ends_on     date;

-- L'enseignant « compte » (teacher_id → profiles) suit la fiche enseignant choisie
create or replace function public.sync_group_teacher() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.teacher_ref is not null then
    select profile_id into new.teacher_id from public.teachers where id = new.teacher_ref;
  end if;
  return new;
end $$;
create trigger course_groups_teacher before insert or update of teacher_ref on public.course_groups
  for each row execute function public.sync_group_teacher();

-- Membre ↔ inscription (le nom affiché vient de l'inscription : gère les enfants inscrits par un parent)
alter table public.group_members add column enrolment_id uuid references public.enrolments on delete set null;

-- ── Créneaux hebdomadaires ──────────────────────────────────────────
create table public.group_schedules (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.course_groups on delete cascade,
  weekday      int not null check (weekday between 1 and 7),      -- 1 = lundi … 7 = dimanche (ISO)
  start_time   time not null,
  duration_min int not null check (duration_min between 15 and 240),
  starts_on    date not null,
  ends_on      date not null check (ends_on >= starts_on),
  created_at   timestamptz not null default now()
);

-- ── Fermetures (vacances, jours fériés) : aucune séance générée ─────
create table public.academy_closures (
  id         uuid primary key default gen_random_uuid(),
  starts_on  date not null,
  ends_on    date not null check (ends_on >= starts_on),
  label      jsonb not null,
  created_at timestamptz not null default now()
);

-- ── Séances : lien au créneau, rattrapage, annulation ───────────────
alter table public.class_sessions
  add column schedule_id      uuid references public.group_schedules on delete set null,
  add column is_makeup        boolean not null default false,
  add column cancelled_reason text,
  add constraint class_sessions_group_start unique (group_id, starts_at);

-- ── Absences signalées à l'avance par l'apprenant ───────────────────
create table public.absence_notices (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.class_sessions on delete cascade,
  learner_id uuid not null references public.profiles on delete cascade,
  reason     text not null check (char_length(reason) between 2 and 500),
  created_at timestamptz not null default now(),
  unique (session_id, learner_id)
);

-- ── Connexions à la classe virtuelle (aide à l'appel) ───────────────
create table public.session_joins (
  id         bigserial primary key,
  session_id uuid not null references public.class_sessions on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  joined_at  timestamptz not null default now()
);
create index on public.session_joins (session_id);

-- ════════════════════════════════════════════════════════════════════
-- RLS
-- ════════════════════════════════════════════════════════════════════
alter table public.group_schedules  enable row level security;
alter table public.academy_closures enable row level security;
alter table public.absence_notices  enable row level security;
alter table public.session_joins    enable row level security;

create or replace function public.session_group(s uuid) returns uuid
language sql stable security definer set search_path = public as $$ select group_id from public.class_sessions where id = s $$;

create policy schedules_read on public.group_schedules for select to authenticated
  using (public.is_admin() or public.is_group_teacher(group_id) or public.is_group_member(group_id));
create policy schedules_admin on public.group_schedules for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy closures_read on public.academy_closures for select to anon, authenticated using (true);
create policy closures_admin on public.academy_closures for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy notices_own on public.absence_notices for select to authenticated
  using (learner_id = auth.uid() or public.is_admin() or public.is_group_teacher(public.session_group(session_id)));
create policy notices_insert on public.absence_notices for insert to authenticated
  with check (learner_id = auth.uid() and public.is_group_member(public.session_group(session_id)));
create policy notices_delete_own on public.absence_notices for delete to authenticated using (learner_id = auth.uid());

create policy joins_read on public.session_joins for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.is_group_teacher(public.session_group(session_id)));

-- L'enseignant d'un groupe voit les inscriptions (noms) et profils de ses apprenants
create policy enrolments_teacher_read on public.enrolments for select to authenticated
  using (group_id is not null and public.is_group_teacher(group_id));
create policy profiles_teacher_read on public.profiles for select to authenticated
  using (exists (select 1 from public.group_members gm join public.course_groups g on g.id = gm.group_id
                 where gm.learner_id = profiles.id and g.teacher_id = auth.uid()));
