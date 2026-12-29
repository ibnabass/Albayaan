/**
 * Contenu d'exemple — utilisé quand Supabase n'est pas configuré.
 * Les mêmes fichiers JSON génèrent supabase/seed_sample_content.sql (scripts/build-sample-seed.mjs) :
 * une seule source, aucune divergence entre la démo et la base.
 */
import teachersJson from "@/content/sample/teachers.json";
import programsJson from "@/content/sample/programs.json";
import newsJson from "@/content/sample/news.json";
import minbarJson from "@/content/sample/minbar.json";
import libraryJson from "@/content/sample/library.json";
import type { Conference, Discipline, Level, LibraryItem, NewsPost, Notice, Program, PublicQuestion, Speaker, Teacher } from "./types";

const id = (k: string) => `sample-${k}`;

export const SAMPLE_DISCIPLINES: Discipline[] = [
  { id: "arabic", name: { fr: "Langue arabe", ar: "اللغة العربية", en: "Arabic language" }, sort_order: 1 },
  { id: "quran", name: { fr: "Coran", ar: "القرآن الكريم", en: "Qur'an" }, sort_order: 2 },
  { id: "islamic_sciences", name: { fr: "Sciences islamiques", ar: "العلوم الإسلامية", en: "Islamic sciences" }, sort_order: 3 },
];

const LEVEL_NAMES = [
  { fr: "Initiation", ar: "تمهيدي", en: "Starter" },
  { fr: "Fondamental", ar: "أساسي", en: "Foundation" },
  { fr: "Intermédiaire", ar: "متوسّط", en: "Intermediate" },
  { fr: "Avancé", ar: "متقدّم", en: "Advanced" },
];
export const SAMPLE_LEVELS: Level[] = SAMPLE_DISCIPLINES.flatMap((d) => LEVEL_NAMES.map((name, i) => ({ discipline_id: d.id, rank: i + 1, name })));

export const SAMPLE_TEACHERS: Teacher[] = (teachersJson as any[]).map((t) => ({
  ...t, id: id(t.slug), photo_url: null, is_sample: true,
}));

export const SAMPLE_PROGRAMS: Program[] = (programsJson as any[]).map(({ teachers, ...p }) => ({
  ...p, id: id(p.slug), teacher_slugs: teachers, is_sample: true,
}));

export const SAMPLE_NEWS: NewsPost[] = (newsJson.posts as any[]).map((p) => ({ ...p, id: id(p.slug), is_sample: true }));
export const SAMPLE_NOTICES: Notice[] = newsJson.notices.map((n, i) => ({ id: id(`notice-${i}`), text: n.text, is_sample: true }));

export const SAMPLE_SPEAKERS: Speaker[] = (minbarJson.speakers as any[]).map(({ teacher, ...s }) => ({
  ...s, id: id(`speaker-${s.slug}`), teacher_slug: teacher ?? null, is_sample: true,
}));

export const SAMPLE_CONFERENCES: Conference[] = (minbarJson.conferences as any[]).map(({ speaker, quiz: _q, ...c }) => ({
  ...c, id: id(`conf-${c.slug}`), speaker_slug: speaker, stream_url: null, replay_url: null, is_sample: true,
}));

/** Questions complètes (avec bonne réponse) — usage serveur uniquement */
export function sampleQuestionsFull(slug: string) {
  const conf = (minbarJson.conferences as any[]).find((c) => c.slug === slug);
  if (!conf) return [];
  const base = minbarJson.defaultQuestions as any[];
  const list = conf.quiz
    ? [base[0], { kind: "choice", prompt: conf.quiz.prompt, options: conf.quiz.options, correct_index: conf.quiz.correct }, base[1], base[2]]
    : base;
  return list.map((q, i) => ({
    id: id(`q-${slug}-${i + 1}`), position: i + 1, kind: q.kind, prompt: q.prompt, options: q.options ?? [],
    correct_index: q.correct_index ?? null,
  })) as (PublicQuestion & { correct_index: number | null })[];
}

export const SAMPLE_LIBRARY: LibraryItem[] = (libraryJson as any[]).map((l) => ({
  ...l, id: id(l.slug), author: l.author ?? null, pages: l.pages ?? null, duration_min: l.duration_min ?? null,
  has_file: false, published_at: new Date(l.published_at).toISOString(), is_sample: true,
}));
