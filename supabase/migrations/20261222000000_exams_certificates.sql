-- ============================================================================
-- Académie Al-Bayan — Phase 5 : examens & attestations
-- Les bonnes réponses ne quittent jamais la base : l'apprenant passe par des fonctions
-- (start_exam, exam_paper, save_answers, submit_attempt) qui corrigent côté serveur.
-- Un examen de niveau réussi délivre automatiquement une attestation numérotée et vérifiable.
-- ============================================================================

do $$ begin create type public.exam_kind as enum ('quiz', 'level'); exception when duplicate_object then null; end $$;
do $$ begin create type public.question_type as enum ('single', 'multiple', 'text'); exception when duplicate_object then null; end $$;
do $$ begin create type public.attempt_status as enum ('in_progress', 'submitted', 'graded'); exception when duplicate_object then null; end $$;
do $$ begin create type public.certificate_kind as enum ('level', 'course', 'participation'); exception when duplicate_object then null; end $$;

create table if not exists public.exams (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.course_groups(id) on delete cascade,
  title         text not null check (char_length(title) between 2 and 160),
  description   text check (char_length(description) <= 3000),
  kind          public.exam_kind not null default 'quiz',
  opens_at      timestamptz not null,
  closes_at     timestamptz not null,
  duration_min  int not null default 30 check (duration_min between 5 and 240),
  pass_mark     int not null default 60 check (pass_mark between 1 and 100),   -- en %
  max_attempts  int not null default 1 check (max_attempts between 1 and 5),
  show_correction boolean not null default true,
  is_published  boolean not null default false,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  check (closes_at > opens_at)
);
create index if not exists exams_group_idx on public.exams (group_id, opens_at desc);

create table if not exists public.exam_questions (
  id           uuid primary key default gen_random_uuid(),
  exam_id      uuid not null references public.exams(id) on delete cascade,
  position     int not null default 0,
  type         public.question_type not null,
  prompt       text not null check (char_length(prompt) between 2 and 2000),
  options      text[] not null default '{}',
  correct      int[] not null default '{}',          -- indices (0…) des bonnes options
  points       numeric(5,2) not null default 1 check (points > 0 and points <= 50),
  explanation  text check (char_length(explanation) <= 2000),
  check (
    (type = 'text' and cardinality(options) = 0 and cardinality(correct) = 0) or
    (type = 'single' and cardinality(options) between 2 and 8 and cardinality(correct) = 1) or
    (type = 'multiple' and cardinality(options) between 2 and 8 and cardinality(correct) >= 1)
  )
);
create index if not exists exam_questions_idx on public.exam_questions (exam_id, position);

create table if not exists public.exam_attempts (
  id            uuid primary key default gen_random_uuid(),
  exam_id       uuid not null references public.exams(id) on delete cascade,
  learner_id    uuid not null references public.profiles(id) on delete cascade,
  attempt_no    int not null default 1,
  status        public.attempt_status not null default 'in_progress',
  started_at    timestamptz not null default now(),
  deadline_at   timestamptz not null,
  submitted_at  timestamptz,
  answers       jsonb not null default '{}'::jsonb,        -- { question_id: [indices] | "texte" }
  text_scores   jsonb not null default '{}'::jsonb,        -- { question_id: points } (correction manuelle)
  auto_score    numeric(6,2),
  score         numeric(6,2),
  max_score     numeric(6,2) not null default 0,
  percent       numeric(5,2),
  passed        boolean,
  feedback      text check (char_length(feedback) <= 3000),
  graded_by     uuid references public.profiles(id) on delete set null,
  graded_at     timestamptz,
  unique (exam_id, learner_id, attempt_no)
);
create index if not exists exam_attempts_learner_idx on public.exam_attempts (learner_id, started_at desc);

create sequence if not exists public.certificate_seq;

create table if not exists public.certificates (
  id              uuid primary key default gen_random_uuid(),
  serial          text not null unique,
  verify_code     text not null unique,
  kind            public.certificate_kind not null,
  learner_id      uuid not null references public.profiles(id) on delete cascade,
  learner_name    text not null,
  group_id        uuid references public.course_groups(id) on delete set null,
  discipline_id   text references public.disciplines(id),
  program_title   jsonb,                 -- copie figée {fr, ar, en}
  level_rank      int,
  mention         text check (mention in ('excellent', 'very_good', 'good', 'fairly_good', 'pass')),
  percent         numeric(5,2),
  exam_attempt_id uuid unique references public.exam_attempts(id) on delete set null,
  note            text check (char_length(note) <= 300),
  issued_by       uuid references public.profiles(id) on delete set null,
  issued_at       timestamptz not null default now(),
  revoked_at      timestamptz,
  revoked_reason  text
);
create index if not exists certificates_learner_idx on public.certificates (learner_id, issued_at desc);

-- ---------------------------------------------------------------------------
-- Aides
-- ---------------------------------------------------------------------------
create or replace function public.exam_group(e uuid) returns uuid
language sql stable security definer set search_path = public as $$ select group_id from public.exams where id = e $$;

create or replace function public.mention_for(p numeric) returns text
language sql immutable as $$
  select case when p >= 90 then 'excellent' when p >= 80 then 'very_good' when p >= 70 then 'good' when p >= 60 then 'fairly_good' else 'pass' end
$$;

/** Nom affiché de l'apprenant dans un groupe (nom saisi à l'inscription, sinon nom du profil) */
create or replace function public.learner_display_name(g uuid, l uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select e.learner_name from public.group_members gm join public.enrolments e on e.id = gm.enrolment_id where gm.group_id = g and gm.learner_id = l),
    (select full_name from public.profiles where id = l), '—')
$$;

/** Délivrance d'une attestation (interne ; appelée par la correction ou par l'action manuelle contrôlée) */
create or replace function public.issue_certificate(p_learner uuid, p_group uuid, p_kind public.certificate_kind,
  p_percent numeric, p_attempt uuid, p_issuer uuid, p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid; g record;
begin
  select cg.discipline_id, l.rank, p.title into g
    from public.course_groups cg left join public.levels l on l.id = cg.level_id left join public.programs p on p.id = cg.program_id
    where cg.id = p_group;
  insert into public.certificates (serial, verify_code, kind, learner_id, learner_name, group_id, discipline_id, program_title, level_rank,
                                   mention, percent, exam_attempt_id, note, issued_by)
  values (
    'AB-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.certificate_seq')::text, 5, '0'),
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
    p_kind, p_learner, public.learner_display_name(p_group, p_learner), p_group, g.discipline_id, g.title, g.rank,
    case when p_percent is null then null else public.mention_for(p_percent) end, p_percent, p_attempt, p_note, p_issuer)
  on conflict (exam_attempt_id) do nothing
  returning id into cid;
  return cid;
end $$;
revoke all on function public.issue_certificate(uuid, uuid, public.certificate_kind, numeric, uuid, uuid, text) from public, anon, authenticated;

/** Correction : QCM automatique (tout ou rien par question), réponses libres selon text_scores. */
create or replace function public.grade_attempt(p_attempt uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a record; e record; q record; auto numeric := 0; manual numeric := 0; pending boolean := false; ans jsonb; pct numeric;
begin
  select * into a from public.exam_attempts where id = p_attempt for update;
  select * into e from public.exams where id = a.exam_id;
  for q in select * from public.exam_questions where exam_id = a.exam_id loop
    ans := a.answers -> q.id::text;
    if q.type = 'text' then
      if a.text_scores ? q.id::text then manual := manual + least(greatest((a.text_scores ->> q.id::text)::numeric, 0), q.points);
      elsif ans is not null and length(trim(both '"' from ans::text)) > 0 then pending := true; end if;   -- réponse vide = 0
    elsif ans is not null and jsonb_typeof(ans) = 'array' then
      if (select coalesce(array_agg(distinct x::int order by x::int), '{}') from jsonb_array_elements_text(ans) x)
         = (select array_agg(distinct c order by c) from unnest(q.correct) c) then auto := auto + q.points; end if;
    end if;
  end loop;
  if pending then
    update public.exam_attempts set status = 'submitted', auto_score = auto, submitted_at = coalesce(submitted_at, now()) where id = p_attempt;
    return;
  end if;
  pct := case when a.max_score > 0 then round((auto + manual) / a.max_score * 100, 2) else 0 end;
  update public.exam_attempts set status = 'graded', auto_score = auto, score = auto + manual, percent = pct, passed = pct >= e.pass_mark,
    submitted_at = coalesce(submitted_at, now()), graded_at = now() where id = p_attempt;
  if e.kind = 'level' and pct >= e.pass_mark then
    perform public.issue_certificate(a.learner_id, e.group_id, 'level', pct, p_attempt, coalesce(a.graded_by, e.created_by));
  end if;
end $$;
revoke all on function public.grade_attempt(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Parcours de l'apprenant
-- ---------------------------------------------------------------------------
create or replace function public.start_exam(p_exam uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare e record; cur uuid; n int; total numeric;
begin
  select * into e from public.exams where id = p_exam;
  if e is null or not e.is_published or not public.is_group_member(e.group_id) then raise exception 'exam not available'; end if;
  select id into cur from public.exam_attempts where exam_id = p_exam and learner_id = auth.uid() and status = 'in_progress' and deadline_at + interval '60 seconds' > now();
  if cur is not null then return cur; end if;
  if now() < e.opens_at or now() > e.closes_at then raise exception 'exam closed'; end if;
  select count(*) into n from public.exam_attempts where exam_id = p_exam and learner_id = auth.uid();
  if n >= e.max_attempts then raise exception 'no attempts left'; end if;
  select coalesce(sum(points), 0) into total from public.exam_questions where exam_id = p_exam;
  if total = 0 then raise exception 'exam has no questions'; end if;
  insert into public.exam_attempts (exam_id, learner_id, attempt_no, deadline_at, max_score)
  values (p_exam, auth.uid(), n + 1, least(now() + make_interval(mins => e.duration_min), e.closes_at), total)
  returning id into cur;
  return cur;
end $$;

/** Termine les tentatives dont le temps est écoulé (avec les réponses déjà enregistrées) */
create or replace function public.close_expired(p_attempt uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.exam_attempts where id = p_attempt and status = 'in_progress' and deadline_at + interval '60 seconds' < now()) then
    update public.exam_attempts set submitted_at = deadline_at where id = p_attempt;
    perform public.grade_attempt(p_attempt);
  end if;
end $$;
revoke all on function public.close_expired(uuid) from public, anon, authenticated;

/** Sujet sans les réponses (pour l'apprenant) ; avec la correction une fois noté si l'examen le prévoit */
create or replace function public.exam_paper(p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a record; e record; corr boolean;
begin
  select * into a from public.exam_attempts where id = p_attempt;
  if a is null or (a.learner_id <> auth.uid() and not public.is_admin() and not public.is_group_teacher(public.exam_group(a.exam_id))) then
    raise exception 'not allowed';
  end if;
  perform public.close_expired(p_attempt);
  select * into a from public.exam_attempts where id = p_attempt;
  select * into e from public.exams where id = a.exam_id;
  corr := a.learner_id <> auth.uid() or (a.status = 'graded' and e.show_correction);   -- l'enseignant voit toujours le corrigé
  return jsonb_build_object(
    'attempt', jsonb_build_object('id', a.id, 'status', a.status, 'deadline_at', a.deadline_at, 'started_at', a.started_at, 'submitted_at', a.submitted_at,
       'answers', a.answers, 'text_scores', a.text_scores, 'score', a.score, 'max_score', a.max_score, 'percent', a.percent, 'passed', a.passed, 'feedback', a.feedback, 'attempt_no', a.attempt_no),
    'exam', jsonb_build_object('id', e.id, 'title', e.title, 'kind', e.kind, 'pass_mark', e.pass_mark, 'group_id', e.group_id, 'description', e.description),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'type', q.type, 'prompt', q.prompt, 'options', q.options, 'points', q.points,
        'correct', case when corr then to_jsonb(q.correct) else null end, 'explanation', case when corr then q.explanation else null end) order by q.position, q.id), '[]')
      from public.exam_questions q where q.exam_id = e.id));
end $$;

create or replace function public.save_answers(p_attempt uuid, p_answers jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 60000 then raise exception 'invalid answers'; end if;
  update public.exam_attempts set answers = p_answers
   where id = p_attempt and learner_id = auth.uid() and status = 'in_progress' and deadline_at + interval '30 seconds' > now();
  return found;
end $$;

create or replace function public.submit_attempt(p_attempt uuid, p_answers jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.exam_attempts where id = p_attempt and learner_id = auth.uid()) then raise exception 'not allowed'; end if;
  if p_answers is not null then perform public.save_answers(p_attempt, p_answers); end if;   -- refusé après l'heure limite
  update public.exam_attempts set submitted_at = least(now(), deadline_at + interval '60 seconds') where id = p_attempt and status = 'in_progress';
  if found then perform public.grade_attempt(p_attempt); end if;
end $$;

/** Correction des réponses libres par l'enseignant du groupe */
create or replace function public.grade_text_answers(p_attempt uuid, p_scores jsonb, p_feedback text) returns void
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  select * into a from public.exam_attempts where id = p_attempt;
  if a is null or not (public.is_admin() or public.is_group_teacher(public.exam_group(a.exam_id))) then raise exception 'not allowed'; end if;
  if a.status = 'in_progress' then raise exception 'attempt still in progress'; end if;
  update public.exam_attempts set text_scores = coalesce(p_scores, '{}'::jsonb), feedback = left(p_feedback, 3000), graded_by = auth.uid() where id = p_attempt;
  perform public.grade_attempt(p_attempt);
end $$;

/** Attestation délivrée à la main (fin de cours, participation) par l'enseignant du groupe ou l'admin */
create or replace function public.issue_certificate_manual(p_group uuid, p_learner uuid, p_kind public.certificate_kind, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_admin() or public.is_group_teacher(p_group)) then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.group_members where group_id = p_group and learner_id = p_learner) then raise exception 'not a member'; end if;
  return public.issue_certificate(p_learner, p_group, p_kind, null, null, auth.uid(), left(p_note, 300));
end $$;

/** Vérification publique d'une attestation par son code (aucune donnée personnelle au-delà du nom imprimé) */
create or replace function public.verify_certificate(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('serial', serial, 'learner_name', learner_name, 'kind', kind, 'discipline_id', discipline_id, 'program_title', program_title,
    'level_rank', level_rank, 'mention', mention, 'issued_at', issued_at, 'revoked', revoked_at is not null)
  from public.certificates where verify_code = upper(trim(p_code))
$$;
grant execute on function public.verify_certificate(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.exams          enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_attempts  enable row level security;
alter table public.certificates   enable row level security;

drop policy if exists exams_read on public.exams;
create policy exams_read on public.exams for select
  using (public.is_admin() or public.is_group_teacher(group_id) or (is_published and public.is_group_member(group_id)));
drop policy if exists exams_write on public.exams;
create policy exams_write on public.exams for all
  using (public.is_admin() or public.is_group_teacher(group_id)) with check (public.is_admin() or public.is_group_teacher(group_id));

-- Questions (et donc bonnes réponses) : enseignant et admin uniquement. Les apprenants passent par exam_paper().
drop policy if exists questions_staff on public.exam_questions;
create policy questions_staff on public.exam_questions for all
  using (public.is_admin() or public.is_group_teacher(public.exam_group(exam_id)))
  with check (public.is_admin() or public.is_group_teacher(public.exam_group(exam_id)));

-- Tentatives : lecture seule ; toute écriture passe par les fonctions ci-dessus.
drop policy if exists attempts_read on public.exam_attempts;
create policy attempts_read on public.exam_attempts for select
  using (learner_id = auth.uid() or public.is_admin() or public.is_group_teacher(public.exam_group(exam_id))
    or exists (select 1 from public.parent_links pl where pl.child_id = learner_id and pl.parent_id = auth.uid()));

drop policy if exists certificates_read on public.certificates;
create policy certificates_read on public.certificates for select
  using (learner_id = auth.uid() or public.is_admin() or (group_id is not null and public.is_group_teacher(group_id))
    or exists (select 1 from public.parent_links pl where pl.child_id = learner_id and pl.parent_id = auth.uid()));
drop policy if exists certificates_admin on public.certificates;
create policy certificates_admin on public.certificates for update using (public.is_admin()) with check (public.is_admin());

-- Profil : l'utilisateur modifie son nom, sa langue, son fuseau et son téléphone (le rôle reste protégé par protect_profile_fields)
