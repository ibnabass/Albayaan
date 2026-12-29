/**
 * Test de positionnement — logique pure (partagée serveur / générateur de seed).
 * Chaque discipline : 2 questions par niveau (1 → 4).
 */
import type { L10n } from "@/lib/l10n";
import type { DisciplineId } from "@/lib/content/types";

export type OptionText = string | L10n;
export type PlacementQuestionFull = {
  id: string; discipline_id: DisciplineId; level_rank: number; position: number;
  prompt: L10n; options: OptionText[]; correct_index: number;
};
export type PlacementQuestion = Omit<PlacementQuestionFull, "correct_index">;
export type ByLevel = Record<string, [number, number]>; // niveau → [bonnes réponses, total]

export const optionText = (o: OptionText, locale: keyof L10n) => (typeof o === "string" ? o : o[locale] || o.fr);

/** Mélange déterministe des options : la bonne réponse ne se trouve pas toujours au même rang */
export function rotateOptions<T>(options: T[], correct: number, position: number) {
  const k = position % options.length;
  const rotated = options.map((_, i) => options[(i + k) % options.length]);
  return { options: rotated, correct: (correct - k + options.length) % options.length };
}

/**
 * Niveau conseillé = 1 + nombre de niveaux consécutifs entièrement réussis à partir du niveau 1,
 * borné à 4 et ramené dans les niveaux proposés par la formation choisie.
 */
export function recommendLevel(byLevel: ByLevel, allowed: number[] = [1, 2, 3, 4]) {
  let mastered = 0;
  for (let lvl = 1; lvl <= 4; lvl++) {
    const [ok, total] = byLevel[String(lvl)] ?? [0, 0];
    if (total > 0 && ok === total) mastered = lvl; else break;
  }
  const raw = Math.min(4, mastered + 1);
  const sorted = [...allowed].sort((a, b) => a - b);
  if (!sorted.length) return raw;
  return sorted.reduce((best, l) => (l <= raw ? l : best), sorted[0]);
}

export function grade(questions: PlacementQuestionFull[], answers: Record<string, number>) {
  const byLevel: ByLevel = {};
  let score = 0;
  for (const q of questions) {
    const key = String(q.level_rank);
    byLevel[key] ??= [0, 0];
    byLevel[key][1]++;
    if (answers[q.id] === q.correct_index) { byLevel[key][0]++; score++; }
  }
  return { byLevel, score, max: questions.length };
}
