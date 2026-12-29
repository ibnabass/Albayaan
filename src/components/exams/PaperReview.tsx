/** Relecture d'une copie : réponses de l'apprenant, et correction si elle est disponible. */
import { Check, X } from "lucide-react";
import type { Messages } from "@/i18n/messages";
import { arabicCls, type Paper } from "@/lib/exams/types";

export function PaperReview({ paper, t, gradeInputs = false }: { paper: Paper; t: Messages; gradeInputs?: boolean }) {
  const e = t.exams, a = paper.attempt;
  return (
    <ol className="space-y-4">
      {paper.questions.map((q, i) => {
        const ans = a.answers[q.id];
        const sel = Array.isArray(ans) ? ans : [];
        const hasCorr = Array.isArray(q.correct);
        const right = hasCorr && q.type !== "text" && [...new Set(sel)].sort().join() === [...new Set(q.correct!)].sort().join();
        const textScore = a.text_scores?.[q.id];
        return (
          <li key={q.id} className="rounded-[20px] bg-parchment p-5 hairline">
            <p className="flex items-center justify-between gap-3 text-[.78rem] text-ink-400">
              <span className="font-medium text-gold-600">{e.runner.question} <span dir="ltr">{i + 1}</span></span>
              <span className="inline-flex items-center gap-2">
                {q.type !== "text" && hasCorr && (right ? <span className="inline-flex items-center gap-1 text-emerald"><Check className="h-3.5 w-3.5" /><span dir="ltr">{q.points}/{q.points}</span></span> : <span className="inline-flex items-center gap-1 text-[#9B3B2E]"><X className="h-3.5 w-3.5" /><span dir="ltr">0/{q.points}</span></span>)}
                {q.type === "text" && textScore !== undefined && <span className="text-emerald" dir="ltr">{Math.min(textScore, q.points)}/{q.points}</span>}
                {(q.type === "text" ? textScore === undefined : !hasCorr) && <span dir="ltr">/{q.points}</span>}
              </span>
            </p>
            <p dir="auto" className="mt-2 whitespace-pre-line leading-relaxed text-ink">{q.prompt}</p>
            {q.type === "text" ? (
              <div className="mt-3">
                <p className="text-[.74rem] text-ink-400">{e.result.yourAnswer}</p>
                <p dir="auto" className="mt-1 whitespace-pre-line rounded-xl bg-parchment-100/60 p-3 text-[.94rem] text-ink">{typeof ans === "string" && ans.trim() ? ans : <span className="text-ink-400">{e.result.noAnswer}</span>}</p>
                {gradeInputs && (
                  <label className="mt-3 inline-flex items-center gap-2 text-[.84rem] text-ink-600">{t.exams.teacher.pointsLabel}
                    <input name={`score_${q.id}`} type="number" min={0} max={q.points} step={0.25} defaultValue={textScore ?? ""} required
                      className="w-24 rounded-lg bg-parchment px-3 py-1.5 text-[16px] hairline sm:text-[.9rem]" dir="ltr" /><span dir="ltr">/ {q.points}</span></label>
                )}
              </div>
            ) : (
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {q.options.map((o, k) => {
                  const mine = sel.includes(k), good = hasCorr && q.correct!.includes(k);
                  const tone = good ? "bg-emerald/10 text-emerald border-transparent" : mine && hasCorr ? "bg-[#9B3B2E]/[.08] text-[#9B3B2E] border-transparent" : mine ? "bg-gold/15 text-ink border-transparent" : "text-ink-600";
                  return (
                    <li key={k} className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[.92rem] hairline ${tone}`}>
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[.68rem] font-semibold hairline">{String.fromCharCode(65 + k)}</span>
                      <span dir="auto" className={`flex-1 ${arabicCls(o)}`}>{o}</span>
                      {mine && <span className="text-[.7rem]">{e.result.yourAnswer}</span>}
                      {good && !mine && <span className="text-[.7rem]">{e.result.correctAnswer}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
            {q.explanation && <p dir="auto" className="mt-3 rounded-xl bg-gold/[.08] px-3.5 py-2.5 text-[.88rem] leading-relaxed text-ink-600">{q.explanation}</p>}
          </li>
        );
      })}
    </ol>
  );
}
