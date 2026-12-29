/** Types du contenu public — miroir des tables de supabase/migrations/20261218000000_public_content.sql */
import type { L10n, L10nList } from "@/lib/l10n";
import type { CourseFormat } from "@/lib/pricing";

export type DisciplineId = "arabic" | "quran" | "islamic_sciences";
export type ContentLang = "ar" | "fr" | "en";
export type NewsCategory = "announcement" | "communique" | "pedagogy" | "minbar";
export type MinbarTheme = "language" | "quran" | "sciences" | "society";
export type LibraryKind = "book" | "pdf" | "course_material" | "audio" | "video";

export type Discipline = { id: DisciplineId; name: L10n; sort_order: number };
export type Level = { discipline_id: DisciplineId; rank: number; name: L10n };

type Sample = { is_sample: boolean };

export type Teacher = Sample & {
  id: string; slug: string; name: string; name_ar: string | null; honorific: L10n | null; monogram: string | null;
  photo_url: string | null; bio: L10n; subjects: L10n[]; specialties: DisciplineId[];
  teaching_languages: ContentLang[]; levels: number[]; formats: CourseFormat[];
};

export type Program = Sample & {
  id: string; slug: string; discipline_id: DisciplineId; title: L10n; summary: L10n; objectives: L10n[];
  rhythm: L10n | null; levels: number[]; formats: CourseFormat[]; teacher_slugs: string[];
};

export type NewsPost = Sample & {
  id: string; slug: string; category: NewsCategory; title: L10n; excerpt: L10n; body: L10nList;
  is_pinned: boolean; published_at: string;
};

export type Notice = Sample & { id: string; text: L10n };

export type Speaker = Sample & {
  id: string; slug: string; teacher_slug: string | null; name: string; name_ar: string | null;
  honorific: L10n | null; monogram: string | null; bio: L10n; topics: L10n[];
};

export type Conference = Sample & {
  id: string; slug: string; speaker_slug: string | null; title: L10n; summary: L10n; theme: MinbarTheme;
  starts_at: string; duration_min: number; stream_url: string | null; replay_url: string | null;
};

/** Question telle qu'envoyée au navigateur : sans la bonne réponse */
export type PublicQuestion = { id: string; position: number; kind: "rating" | "choice" | "text"; prompt: L10n; options: L10n[] };

export type LibraryItem = Sample & {
  id: string; slug: string; kind: LibraryKind; discipline_id: DisciplineId | null; level_rank: number | null;
  language: ContentLang; title: L10n; author: L10n | null; description: L10n; pages: number | null;
  duration_min: number | null; access: "public" | "members"; has_file: boolean; published_at: string;
};

export const isUpcoming = (c: Conference, now = Date.now()) => new Date(c.starts_at).getTime() + c.duration_min * 60_000 > now;
export const isLive = (c: Conference, now = Date.now()) => {
  const s = new Date(c.starts_at).getTime();
  return now >= s - 10 * 60_000 && now <= s + c.duration_min * 60_000;
};
