-- ════════════════════════════════════════════════════════════════════
-- Académie Al-Bayan — schéma initial (étape 0)
-- Rôles, profils, disciplines/niveaux, tarifs dynamiques, groupes & séances
-- (formats 1/1, 1/2, 5–10), présences, abonnements, paiements, factures.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Types ────────────────────────────────────────────────────────────
create type public.app_role          as enum ('learner', 'parent', 'teacher', 'admin');
create type public.course_format     as enum ('individual', 'pair', 'group');        -- 1/1, 1/2, 5–10
create type public.product_kind      as enum ('course', 'minbar', 'placement_test');
create type public.billing_kind      as enum ('monthly', 'per_session', 'one_time', 'free');
create type public.payment_method    as enum ('stripe', 'bank_transfer');
create type public.payment_status    as enum ('pending', 'awaiting_validation', 'succeeded', 'failed', 'refunded', 'rejected');
create type public.session_status    as enum ('scheduled', 'live', 'done', 'cancelled');
create type public.attendance_status as enum ('present', 'absent', 'excused', 'late');
create type public.video_provider    as enum ('zoom', 'livekit', 'daily', 'external');

-- ── Utilitaires ──────────────────────────────────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ── Profils & rôles ──────────────────────────────────────────────────
create table public.profiles (
  id                 uuid primary key references auth.users on delete cascade,
  role               public.app_role not null default 'learner',
  full_name          text,
  locale             text not null default 'fr' check (locale in ('fr', 'ar', 'en')),
  phone              text,
  timezone           text not null default 'Europe/Paris',
  stripe_customer_id text unique,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

create or replace function public.app_role_of(uid uuid) returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = uid
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

-- Profil créé automatiquement à l'inscription (rôle apprenant par défaut)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, locale)
  values (new.id, new.raw_user_meta_data ->> 'full_name',
          coalesce(nullif(new.raw_user_meta_data ->> 'locale', ''), 'fr'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Un utilisateur ne peut pas changer son propre rôle ni son identifiant Stripe
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then raise exception 'role change not allowed'; end if;
    if new.stripe_customer_id is distinct from old.stripe_customer_id then raise exception 'stripe id change not allowed'; end if;
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_fields();

-- Parents ↔ enfants (comptes enfants pour l'arabe des plus jeunes)
create table public.parent_links (
  parent_id uuid references public.profiles on delete cascade,
  child_id  uuid references public.profiles on delete cascade,
  primary key (parent_id, child_id)
);

-- ── Référentiel pédagogique ──────────────────────────────────────────
create table public.disciplines (
  id         text primary key,                       -- 'arabic' | 'quran' | 'islamic_sciences'
  name       jsonb not null,                         -- {"fr","ar","en"}
  sort_order int not null default 0
);

create table public.levels (
  id            uuid primary key default gen_random_uuid(),
  discipline_id text not null references public.disciplines on delete cascade,
  rank          int not null,
  name          jsonb not null,
  unique (discipline_id, rank)
);

-- ── Tarifs dynamiques (modifiables depuis l'administration) ─────────
create table public.price_plans (
  id                  uuid primary key default gen_random_uuid(),
  code                text not null unique,
  product             public.product_kind not null,
  course_format       public.course_format,
  billing             public.billing_kind not null,
  amount_cents        int not null default 0 check (amount_cents >= 0),
  currency            text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  label               jsonb not null,                -- {"fr","ar","en"}
  description         jsonb,
  features            jsonb not null default '[]',   -- [{"fr","ar","en"}, …]
  allow_bank_transfer boolean not null default true,
  is_active           boolean not null default true,
  is_featured         boolean not null default false,
  sort_order          int not null default 0,
  stripe_product_id   text,                          -- facultatif : le checkout utilise le montant en base
  updated_by          uuid references public.profiles,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (billing <> 'free' or amount_cents = 0),
  check (billing = 'free' or amount_cents > 0),
  check (product <> 'course' or course_format is not null)
);
create trigger price_plans_touch before update on public.price_plans for each row execute function public.touch_updated_at();

-- Historique de chaque modification de tarif
create table public.price_plan_history (
  id         bigserial primary key,
  plan_id    uuid not null references public.price_plans on delete cascade,
  changed_by uuid,
  changed_at timestamptz not null default now(),
  before     jsonb,
  after      jsonb not null
);
create or replace function public.log_price_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.price_plan_history (plan_id, changed_by, before, after)
  values (new.id, auth.uid(), case when tg_op = 'UPDATE' then to_jsonb(old) end, to_jsonb(new));
  return new;
end $$;
create trigger price_plans_log after insert or update on public.price_plans for each row execute function public.log_price_change();

-- ── Groupes (1/1, 1/2, 5–10) & séances ───────────────────────────────
create table public.course_groups (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  discipline_id text not null references public.disciplines,
  level_id      uuid references public.levels,
  format        public.course_format not null,
  teacher_id    uuid references public.profiles,
  capacity_min  int not null,
  capacity_max  int not null,
  timezone      text not null default 'Europe/Paris',
  is_open       boolean not null default true,
  created_at    timestamptz not null default now(),
  check (
    (format = 'individual' and capacity_min = 1 and capacity_max = 1) or
    (format = 'pair'       and capacity_min between 1 and 2 and capacity_max = 2) or
    (format = 'group'      and capacity_min >= 1 and capacity_max between 5 and 10 and capacity_min <= capacity_max)
  )
);

create table public.group_members (
  group_id   uuid references public.course_groups on delete cascade,
  learner_id uuid references public.profiles on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (group_id, learner_id)
);

create or replace function public.enforce_group_capacity() returns trigger
language plpgsql as $$
declare cap int; n int;
begin
  select capacity_max into cap from public.course_groups where id = new.group_id for update;
  select count(*) into n from public.group_members where group_id = new.group_id;
  if n >= cap then raise exception 'group is full (% / %)', n, cap; end if;
  return new;
end $$;
create trigger group_members_capacity before insert on public.group_members for each row execute function public.enforce_group_capacity();

create table public.class_sessions (
  id                uuid primary key default gen_random_uuid(),
  group_id          uuid not null references public.course_groups on delete cascade,
  topic             text,
  starts_at         timestamptz not null,
  ends_at           timestamptz not null check (ends_at > starts_at),
  status            public.session_status not null default 'scheduled',
  -- Visio : le fournisseur est mémorisé par séance → changer d'outil ne casse pas l'historique
  video_provider    public.video_provider not null default 'zoom',
  video_meeting_id  text,
  video_join_url    text,
  video_host_url    text,
  recording_url     text,
  created_at        timestamptz not null default now()
);
create index on public.class_sessions (group_id, starts_at);

create table public.attendance (
  session_id uuid references public.class_sessions on delete cascade,
  learner_id uuid references public.profiles on delete cascade,
  status     public.attendance_status not null,
  note       text,
  marked_by  uuid references public.profiles,
  marked_at  timestamptz not null default now(),
  primary key (session_id, learner_id)
);

-- ── Abonnements, paiements, factures ─────────────────────────────────
create table public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references public.profiles on delete cascade,
  plan_id                uuid references public.price_plans,
  status                 text not null,              -- statut Stripe : active, past_due, canceled…
  stripe_subscription_id text unique,
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create trigger subscriptions_touch before update on public.subscriptions for each row execute function public.touch_updated_at();

create table public.payments (
  id                         uuid primary key default gen_random_uuid(),
  user_id                    uuid not null references public.profiles on delete cascade,
  plan_id                    uuid references public.price_plans,
  method                     public.payment_method not null,
  status                     public.payment_status not null default 'pending',
  amount_cents               int not null check (amount_cents >= 0),
  currency                   text not null,
  reference                  text unique,            -- référence de virement (AB-XXXXXX)
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id   text,
  stripe_invoice_id          text unique,
  validated_by               uuid references public.profiles,
  validated_at               timestamptz,
  admin_note                 text,
  created_at                 timestamptz not null default now()
);
create index on public.payments (status, created_at desc);

create table public.invoices (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles on delete cascade,
  payment_id         uuid references public.payments on delete set null,
  stripe_invoice_id  text unique,
  number             text,
  hosted_invoice_url text,
  pdf_url            text,
  amount_cents       int,
  currency           text,
  issued_at          timestamptz not null default now()
);

-- ════════════════════════════════════════════════════════════════════
-- Sécurité : Row Level Security
-- (les webhooks et validations utilisent la clé service_role, qui contourne RLS)
-- ════════════════════════════════════════════════════════════════════
alter table public.profiles           enable row level security;
alter table public.parent_links       enable row level security;
alter table public.disciplines        enable row level security;
alter table public.levels             enable row level security;
alter table public.price_plans        enable row level security;
alter table public.price_plan_history enable row level security;
alter table public.course_groups      enable row level security;
alter table public.group_members      enable row level security;
alter table public.class_sessions     enable row level security;
alter table public.attendance         enable row level security;
alter table public.subscriptions      enable row level security;
alter table public.payments           enable row level security;
alter table public.invoices           enable row level security;

-- Profils
create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update_self on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy parent_links_select on public.parent_links for select to authenticated using (parent_id = auth.uid() or child_id = auth.uid() or public.is_admin());
create policy parent_links_admin on public.parent_links for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Référentiel : lecture publique
create policy disciplines_read on public.disciplines for select to anon, authenticated using (true);
create policy disciplines_admin on public.disciplines for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy levels_read on public.levels for select to anon, authenticated using (true);
create policy levels_admin on public.levels for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Tarifs : formules actives publiques, écriture admin
create policy price_plans_read on public.price_plans for select to anon, authenticated using (is_active or public.is_admin());
create policy price_plans_admin on public.price_plans for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy price_history_admin on public.price_plan_history for select to authenticated using (public.is_admin());

-- Groupes, membres, séances : admin, enseignant du groupe, membres
create or replace function public.is_group_teacher(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.course_groups where id = g and teacher_id = auth.uid())
$$;
create or replace function public.is_group_member(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = g and learner_id = auth.uid())
$$;

create policy groups_read on public.course_groups for select to authenticated
  using (public.is_admin() or teacher_id = auth.uid() or public.is_group_member(id));
create policy groups_admin on public.course_groups for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy members_read on public.group_members for select to authenticated
  using (learner_id = auth.uid() or public.is_admin() or public.is_group_teacher(group_id));
create policy members_admin on public.group_members for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy sessions_read on public.class_sessions for select to authenticated
  using (public.is_admin() or public.is_group_teacher(group_id) or public.is_group_member(group_id));
create policy sessions_write on public.class_sessions for all to authenticated
  using (public.is_admin() or public.is_group_teacher(group_id))
  with check (public.is_admin() or public.is_group_teacher(group_id));

-- Présences : l'apprenant voit les siennes, l'enseignant du groupe fait l'appel
create policy attendance_read on public.attendance for select to authenticated
  using (learner_id = auth.uid() or public.is_admin()
         or public.is_group_teacher((select group_id from public.class_sessions s where s.id = session_id)));
create policy attendance_write on public.attendance for all to authenticated
  using (public.is_admin() or public.is_group_teacher((select group_id from public.class_sessions s where s.id = session_id)))
  with check (public.is_admin() or public.is_group_teacher((select group_id from public.class_sessions s where s.id = session_id)));

-- Argent : chacun voit le sien, l'admin voit tout ; écritures côté serveur
create policy subscriptions_read on public.subscriptions for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy payments_read on public.payments for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy payments_admin_update on public.payments for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy invoices_read on public.invoices for select to authenticated using (user_id = auth.uid() or public.is_admin());
