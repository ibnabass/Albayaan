-- ════════════════════════════════════════════════════════════════════
-- Académie Al-Bayan — Phase 2 : inscription, test de positionnement, validation
-- Parcours : compte → formation → test → format & disponibilités → formule → paiement
--            → validation par l'administration (niveau confirmé, groupe éventuel) → inscription active
-- ════════════════════════════════════════════════════════════════════

create type public.enrolment_status as enum (
  'pending_payment',      -- créée, paiement non reçu (Stripe en cours ou virement attendu)
  'awaiting_validation',  -- payée, à valider par l'administration
  'active',               -- validée : niveau confirmé, groupe attribué si besoin
  'rejected',
  'cancelled'
);

-- ── Test de positionnement ──────────────────────────────────────────
create table public.placement_questions (
  id            uuid primary key default gen_random_uuid(),
  discipline_id text not null references public.disciplines,
  level_rank    int not null check (level_rank between 1 and 4),   -- niveau évalué par la question
  position      int not null,
  prompt        jsonb not null,                                    -- {"fr","ar","en"}
  options       jsonb not null,                                    -- ["texte" | {"fr","ar","en"}, …]
  correct_index int not null,
  is_active     boolean not null default true,
  is_sample     boolean not null default false,
  unique (discipline_id, position)
);

-- Questions lisibles sans la bonne réponse
create view public.placement_questions_public with (security_invoker = false) as
  select id, discipline_id, level_rank, position, prompt, options from public.placement_questions where is_active;
grant select on public.placement_questions_public to anon, authenticated;

create table public.placement_attempts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.profiles on delete set null,
  discipline_id     text not null references public.disciplines,
  answers           jsonb not null,
  by_level          jsonb not null,          -- {"1":[2,2],"2":[1,2],…}  (bonnes réponses / total)
  score             int not null,
  max_score         int not null,
  recommended_level int not null check (recommended_level between 1 and 4),
  created_at        timestamptz not null default now()
);

-- ── Inscriptions ────────────────────────────────────────────────────
create table public.enrolments (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles on delete cascade,  -- titulaire du compte (payeur)
  learner_name         text not null,         -- l'apprenant (peut être un enfant inscrit par un parent)
  contact_email        text not null,
  contact_phone        text,
  program_id           uuid not null references public.programs,
  discipline_id        text not null references public.disciplines,
  requested_level      int not null check (requested_level between 1 and 4),
  confirmed_level      int check (confirmed_level between 1 and 4),
  format               public.course_format not null,
  preferred_slots      text[] not null default '{}',   -- morning | afternoon | evening | weekend
  timezone             text not null default 'Europe/Paris',
  notes                text check (char_length(notes) <= 1000),
  plan_id              uuid not null references public.price_plans,
  payment_method       public.payment_method not null,
  placement_attempt_id uuid references public.placement_attempts on delete set null,
  group_id             uuid references public.course_groups on delete set null,
  status               public.enrolment_status not null default 'pending_payment',
  locale               public.content_lang not null default 'fr',
  admin_note           text,
  validated_by         uuid references public.profiles,
  validated_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index on public.enrolments (status, created_at desc);
create trigger enrolments_touch before update on public.enrolments for each row execute function public.touch_updated_at();

alter table public.payments      add column enrolment_id uuid references public.enrolments on delete set null;
alter table public.subscriptions add column enrolment_id uuid references public.enrolments on delete set null;

-- Un virement validé fait passer l'inscription liée « à valider »
create or replace function public.payment_to_enrolment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.enrolment_id is not null and new.status = 'succeeded' and (tg_op = 'INSERT' or old.status is distinct from 'succeeded') then
    update public.enrolments set status = 'awaiting_validation'
    where id = new.enrolment_id and status = 'pending_payment';
  end if;
  return new;
end $$;
create trigger payments_enrolment after insert or update of status on public.payments
  for each row execute function public.payment_to_enrolment();

-- ── RLS ─────────────────────────────────────────────────────────────
alter table public.placement_questions enable row level security;
alter table public.placement_attempts  enable row level security;
alter table public.enrolments          enable row level security;

create policy placement_q_admin on public.placement_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy placement_a_read on public.placement_attempts for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy enrolments_read on public.enrolments for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy enrolments_admin on public.enrolments for update to authenticated using (public.is_admin()) with check (public.is_admin());
-- Création et mise à jour du statut : Server Actions et webhook (clé service_role)
