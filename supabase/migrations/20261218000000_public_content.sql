-- ════════════════════════════════════════════════════════════════════
-- Académie Al-Bayan — Phase 1 : contenus publics
-- Formations, enseignants, actualités & tableau d'affichage, contact,
-- Al-Minbar (conférenciers, conférences, inscriptions, questionnaires), bibliothèque.
-- Les textes affichés sont en jsonb {"fr","ar","en"}.
-- `is_sample` marque le contenu d'exemple (supprimable d'un coup avant la mise en ligne).
-- ════════════════════════════════════════════════════════════════════

create type public.news_category   as enum ('announcement', 'communique', 'pedagogy', 'minbar');
create type public.minbar_theme    as enum ('language', 'quran', 'sciences', 'society');
create type public.question_kind   as enum ('rating', 'choice', 'text');
create type public.library_kind    as enum ('book', 'pdf', 'course_material', 'audio', 'video');
create type public.library_access  as enum ('public', 'members');
create type public.content_lang    as enum ('ar', 'fr', 'en');

-- ── Enseignants ──────────────────────────────────────────────────────
create table public.teachers (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9-]+$'),
  profile_id         uuid unique references public.profiles on delete set null,   -- compte enseignant (facultatif)
  name               text not null,
  name_ar            text,
  honorific          jsonb,                 -- {"fr":"Oustaz","ar":"الأستاذ","en":"Oustaz"}
  monogram           text,                  -- lettre arabe affichée dans l'arche
  photo_path         text,                  -- Supabase Storage (bucket public "media")
  bio                jsonb not null,
  subjects           jsonb not null default '[]',
  specialties        text[] not null default '{}',          -- ids de disciplines
  teaching_languages public.content_lang[] not null default '{}',
  levels             int[] not null default '{}',
  formats            public.course_format[] not null default '{}',
  sort_order         int not null default 0,
  is_published       boolean not null default true,
  is_sample          boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- ── Formations (programmes) ─────────────────────────────────────────
create table public.programs (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  discipline_id text not null references public.disciplines,
  title         jsonb not null,
  summary       jsonb not null,
  objectives    jsonb not null default '[]',
  rhythm        jsonb,
  levels        int[] not null default '{}',
  formats       public.course_format[] not null default '{}',
  sort_order    int not null default 0,
  is_published  boolean not null default true,
  is_sample     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.program_teachers (
  program_id uuid references public.programs on delete cascade,
  teacher_id uuid references public.teachers on delete cascade,
  primary key (program_id, teacher_id)
);

-- ── Actualités, communiqués, tableau d'affichage ────────────────────
create table public.news_posts (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category      public.news_category not null,
  title         jsonb not null,
  excerpt       jsonb not null,
  body          jsonb not null,             -- {"fr":["§1","§2"],"ar":[…],"en":[…]}
  cover_path    text,
  is_pinned     boolean not null default false,
  is_published  boolean not null default true,
  is_sample     boolean not null default false,
  published_at  timestamptz not null default now(),
  created_at    timestamptz not null default now()
);
create index on public.news_posts (published_at desc);

create table public.notices (
  id           uuid primary key default gen_random_uuid(),
  text         jsonb not null,
  starts_at    timestamptz not null default now(),
  ends_at      timestamptz,
  sort_order   int not null default 0,
  is_sample    boolean not null default false
);

-- ── Contact ─────────────────────────────────────────────────────────
create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 120),
  email      text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject    text not null check (char_length(subject) <= 80),
  message    text not null check (char_length(message) between 10 and 5000),
  locale     public.content_lang not null default 'fr',
  status     text not null default 'new' check (status in ('new', 'answered', 'archived', 'spam')),
  created_at timestamptz not null default now()
);

-- ── Al-Minbar ───────────────────────────────────────────────────────
create table public.minbar_speakers (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]+$'),
  teacher_id   uuid references public.teachers on delete set null,
  name         text not null,
  name_ar      text,
  honorific    jsonb,
  monogram     text,
  bio          jsonb not null,
  topics       jsonb not null default '[]',
  sort_order   int not null default 0,
  is_sample    boolean not null default false
);

create table public.minbar_conferences (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  speaker_id    uuid references public.minbar_speakers on delete set null,
  title         jsonb not null,
  summary       jsonb not null,
  theme         public.minbar_theme not null,
  starts_at     timestamptz not null,
  duration_min  int not null default 60 check (duration_min > 0),
  stream_url    text,             -- lien de diffusion (YouTube Live, Zoom webinaire…)
  replay_url    text,             -- replay après la conférence
  is_published  boolean not null default true,
  is_sample     boolean not null default false,
  created_at    timestamptz not null default now()
);
create index on public.minbar_conferences (starts_at desc);

create table public.minbar_registrations (
  id            uuid primary key default gen_random_uuid(),
  conference_id uuid not null references public.minbar_conferences on delete cascade,
  user_id       uuid references public.profiles on delete set null,
  name          text not null check (char_length(name) between 2 and 120),
  email         text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  locale        public.content_lang not null default 'fr',
  created_at    timestamptz not null default now(),
  unique (conference_id, email)
);

create table public.minbar_questions (
  id            uuid primary key default gen_random_uuid(),
  conference_id uuid not null references public.minbar_conferences on delete cascade,
  position      int not null,
  kind          public.question_kind not null,
  prompt        jsonb not null,
  options       jsonb not null default '[]',   -- [{"fr","ar","en"}, …] pour kind = choice
  correct_index int,                            -- jamais envoyé au navigateur avant la réponse
  unique (conference_id, position)
);

create table public.minbar_responses (
  id            uuid primary key default gen_random_uuid(),
  conference_id uuid not null references public.minbar_conferences on delete cascade,
  user_id       uuid references public.profiles on delete set null,
  answers       jsonb not null,                 -- {"<question_id>": 4 | 0 | "texte"}
  score         int,
  max_score     int,
  created_at    timestamptz not null default now()
);

-- ── Bibliothèque numérique ──────────────────────────────────────────
create table public.library_items (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9-]+$'),
  kind           public.library_kind not null,
  discipline_id  text references public.disciplines,
  level_rank     int check (level_rank between 1 and 4),
  language       public.content_lang not null,
  title          jsonb not null,
  author         jsonb,
  description    jsonb not null,
  pages          int,
  duration_min   int,
  file_path      text,              -- Supabase Storage (bucket privé "library", URL signée pour les membres)
  external_url   text,
  access         public.library_access not null default 'members',
  is_published   boolean not null default true,
  is_sample      boolean not null default false,
  published_at   timestamptz not null default now()
);
create index on public.library_items (kind, discipline_id);

-- updated_at
create trigger teachers_touch before update on public.teachers for each row execute function public.touch_updated_at();
create trigger programs_touch before update on public.programs for each row execute function public.touch_updated_at();

-- ════════════════════════════════════════════════════════════════════
-- RLS : lecture publique du contenu publié, écriture admin.
-- Contact, inscriptions et réponses passent par des Server Actions (clé service_role).
-- ════════════════════════════════════════════════════════════════════
alter table public.teachers             enable row level security;
alter table public.programs             enable row level security;
alter table public.program_teachers     enable row level security;
alter table public.news_posts           enable row level security;
alter table public.notices              enable row level security;
alter table public.contact_messages     enable row level security;
alter table public.minbar_speakers      enable row level security;
alter table public.minbar_conferences   enable row level security;
alter table public.minbar_registrations enable row level security;
alter table public.minbar_questions     enable row level security;
alter table public.minbar_responses     enable row level security;
alter table public.library_items        enable row level security;

create policy teachers_read on public.teachers for select to anon, authenticated using (is_published or public.is_admin());
create policy teachers_admin on public.teachers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy teachers_self_update on public.teachers for update to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy programs_read on public.programs for select to anon, authenticated using (is_published or public.is_admin());
create policy programs_admin on public.programs for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy program_teachers_read on public.program_teachers for select to anon, authenticated using (true);
create policy program_teachers_admin on public.program_teachers for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy news_read on public.news_posts for select to anon, authenticated using ((is_published and published_at <= now()) or public.is_admin());
create policy news_admin on public.news_posts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy notices_read on public.notices for select to anon, authenticated using ((starts_at <= now() and (ends_at is null or ends_at > now())) or public.is_admin());
create policy notices_admin on public.notices for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy contact_admin on public.contact_messages for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy speakers_read on public.minbar_speakers for select to anon, authenticated using (true);
create policy speakers_admin on public.minbar_speakers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy conferences_read on public.minbar_conferences for select to anon, authenticated using (is_published or public.is_admin());
create policy conferences_admin on public.minbar_conferences for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy registrations_own on public.minbar_registrations for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy responses_own on public.minbar_responses for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy questions_admin on public.minbar_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Les questions sont lisibles sans la bonne réponse : vue publique sans correct_index
create view public.minbar_questions_public with (security_invoker = false) as
  select id, conference_id, position, kind, prompt, options from public.minbar_questions;
grant select on public.minbar_questions_public to anon, authenticated;

create policy library_read on public.library_items for select to anon, authenticated using (is_published or public.is_admin());
create policy library_admin on public.library_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Purge du contenu d'exemple avant la mise en ligne :
--   delete from public.minbar_conferences where is_sample; delete from public.minbar_speakers where is_sample;
--   delete from public.programs where is_sample; delete from public.teachers where is_sample;
--   delete from public.news_posts where is_sample; delete from public.notices where is_sample;
--   delete from public.library_items where is_sample;
