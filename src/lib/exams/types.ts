import type { L10n } from "@/lib/l10n";
import type { DisciplineId } from "@/lib/content/types";

export type ExamKind = "quiz" | "level";
export type QuestionType = "single" | "multiple" | "text";
export type AttemptStatus = "in_progress" | "submitted" | "graded";

export type Exam = {
  id: string; group_id: string; title: string; description: string | null; kind: ExamKind;
  opens_at: string; closes_at: string; duration_min: number; pass_mark: number; max_attempts: number;
  show_correction: boolean; is_published: boolean; question_count: number; total_points: number;
};

export type Question = {
  id: string; type: QuestionType; prompt: string; options: string[]; points: number;
  correct?: number[] | null; explanation?: string | null; position?: number;
};

export type Attempt = {
  id: string; exam_id: string; learner_id: string; attempt_no: number; status: AttemptStatus;
  started_at: string; deadline_at: string; submitted_at: string | null;
  score: number | null; max_score: number; percent: number | null; passed: boolean | null; feedback: string | null;
};

export type Answers = Record<string, number[] | string>;

export type Paper = {
  attempt: Attempt & { answers: Answers; text_scores: Record<string, number> };
  exam: { id: string; title: string; kind: ExamKind; pass_mark: number; group_id: string; description: string | null };
  questions: Question[];
};

export type Mention = "excellent" | "very_good" | "good" | "fairly_good" | "pass";
export type CertificateKind = "level" | "course" | "participation";
export type Certificate = {
  id: string; serial: string; verify_code: string; kind: CertificateKind; learner_id: string; learner_name: string;
  group_id: string | null; discipline_id: DisciplineId | null; program_title: L10n | null; level_rank: number | null;
  mention: Mention | null; percent: number | null; note: string | null; issued_at: string; revoked: boolean;
};

/** État d'un examen pour l'apprenant */
export function examWindow(e: Pick<Exam, "opens_at" | "closes_at">, now = Date.now()): "upcoming" | "open" | "closed" {
  if (now < new Date(e.opens_at).getTime()) return "upcoming";
  if (now > new Date(e.closes_at).getTime()) return "closed";
  return "open";
}

/** Correction côté serveur, identique à public.grade_attempt (sert au mode démo) */
export function gradeLocally(questions: Question[], answers: Answers, textScores: Record<string, number> = {}) {
  let score = 0, max = 0, pending = false;
  for (const q of questions) {
    max += q.points;
    const a = answers[q.id];
    if (q.type === "text") {
      if (q.id in textScores) score += Math.min(Math.max(textScores[q.id], 0), q.points);
      else if (typeof a === "string" && a.trim()) pending = true;
    } else if (Array.isArray(a) && q.correct) {
      const x = [...new Set(a)].sort().join(","), c = [...new Set(q.correct)].sort().join(",");
      if (x === c) score += q.points;
    }
  }
  return { score, max, pending, percent: max ? Math.round((score / max) * 10000) / 100 : 0 };
}

/** Texte contenant de l'arabe : affiché en Amiri, un peu plus grand (énoncés et propositions mixtes) */
export const arabicCls = (s: string) => (/[\u0600-\u06FF]/.test(s) ? "font-amiri text-[1.25em] leading-[1.9]" : "");
