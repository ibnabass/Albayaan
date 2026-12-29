import type { DisciplineId } from "@/lib/content/types";

export type MaterialKind = "pdf" | "document" | "audio" | "video" | "image" | "link";
export const MATERIAL_KINDS: MaterialKind[] = ["pdf", "document", "audio", "video", "image", "link"];

export type Material = {
  id: string; group_id: string; session_id: string | null; title: string; description: string | null; kind: MaterialKind;
  file_name: string | null; size_bytes: number | null; external_url: string | null; has_file: boolean; is_published: boolean; created_at: string;
};

export type Assignment = {
  id: string; group_id: string; title: string; instructions: string | null; due_at: string; max_score: number;
  allow_files: boolean; material_id: string | null; is_published: boolean; created_at: string;
};

export type SubmissionStatus = "submitted" | "graded" | "returned";
export type Submission = {
  id: string; assignment_id: string; learner_id: string; body: string | null; file_name: string | null; has_file: boolean;
  status: SubmissionStatus; submitted_at: string; score: number | null; feedback: string | null; graded_at: string | null;
};

export type LevelAdvice = "continue" | "advance" | "consolidate";
export type Report = {
  id: string; group_id: string; learner_id: string; author_name: string | null; skills: Record<string, number>;
  strengths: string | null; to_improve: string | null; next_goals: string | null; advice: LevelAdvice; shared: boolean; created_at: string;
};

export type RecitationGrade = "excellent" | "good" | "review";
export type RecitationKind = "memorization" | "revision" | "reading";
export type Recitation = {
  id: string; group_id: string; learner_id: string; surah: number; from_ayah: number; to_ayah: number;
  kind: RecitationKind; grade: RecitationGrade; note: string | null; created_at: string;
};

export type Announcement = { id: string; group_id: string; author_name: string | null; body: string; pinned: boolean; created_at: string };

/** Compétences évaluées dans les bilans, par discipline (libellés dans les fichiers de traduction : teach.skills.*) */
export const SKILLS: Record<DisciplineId, string[]> = {
  arabic: ["reading", "writing", "comprehension", "oral", "grammar"],
  quran: ["tajwid", "makharij", "fluency", "memorization"],
  islamic_sciences: ["knowledge", "understanding", "expression", "involvement"],
};

export const GRADE_TONE: Record<RecitationGrade, string> = {
  excellent: "bg-emerald text-parchment", good: "bg-gold/80 text-ink", review: "bg-[#9B3B2E]/90 text-parchment",
};

/** Limites de téléversement */
export const UPLOAD = {
  material: { maxBytes: 200 * 1024 * 1024 },
  submission: { maxBytes: 20 * 1024 * 1024 },
  /** Types acceptés (extension → type de support) */
  ext: {
    pdf: "pdf", doc: "document", docx: "document", odt: "document", ppt: "document", pptx: "document", txt: "document",
    mp3: "audio", m4a: "audio", wav: "audio", ogg: "audio", mp4: "video", webm: "video", mov: "video",
    jpg: "image", jpeg: "image", png: "image", webp: "image",
  } as Record<string, MaterialKind>,
};

export function extOf(name: string) { return (name.split(".").pop() ?? "").toLowerCase(); }

/** Nom de fichier sûr pour le stockage (lettres, chiffres, . _ -) */
export function safeFileName(name: string) {
  const ext = extOf(name);
  const base = name.slice(0, name.length - ext.length - 1).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "fichier";
  return `${base}.${ext}`;
}

export function formatBytes(n: number | null, locale: string) {
  if (!n) return "";
  const units = locale === "ar" ? ["ب", "ك.ب", "م.ب", "ج.ب"] : locale === "en" ? ["B", "KB", "MB", "GB"] : ["o", "Ko", "Mo", "Go"];
  let i = 0, v = n;
  while (v >= 1024 && i < 3) { v /= 1024; i++; }
  return `${v.toFixed(v < 10 && i ? 1 : 0)} ${units[i]}`;
}

/** Moyenne sur 20 des copies notées */
export function averageOn20(rows: { score: number | null; max: number }[]) {
  const graded = rows.filter((r) => r.score !== null);
  if (!graded.length) return null;
  return Math.round((graded.reduce((a, r) => a + (r.score! / r.max) * 20, 0) / graded.length) * 10) / 10;
}
