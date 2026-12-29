"use client";
/**
 * Passage d'un examen : chronomètre (heure limite fixée par le serveur), enregistrement automatique,
 * remise manuelle ou automatique à la fin du temps. Les bonnes réponses ne sont jamais envoyées au navigateur.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CloudOff, Loader2, Send, Timer } from "lucide-react";
import { arabicCls, type Answers, type Question } from "@/lib/exams/types";
import { saveAnswers, submitAttempt, type DemoResult } from "@/app/[locale]/espace/examens/actions";

type T = { remaining: string; saved: string; saving: string; unsaved: string; submit: string; confirm: string; answered: string; single: string; multiple: string; text: string; textPlaceholder: string; timeUp: string; question: string; demoResult: string };
type R = { passed: string; failed: string; pending: string; score: string };

export function ExamRunner({ attemptId, deadline, questions, initial, locale, t, r, pointsLabel }: {
  attemptId: string; deadline: string; questions: Question[]; initial: Answers; locale: string; t: T; r: R; pointsLabel: string;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>(initial ?? {});
  const [save, setSave] = useState<"saved" | "saving" | "unsaved">("saved");
  const [left, setLeft] = useState(() => new Date(deadline).getTime() - Date.now());
  const [demo, setDemo] = useState<DemoResult | null>(null);
  const [timeUp, setTimeUp] = useState(false);
  const [pending, start] = useTransition();
  const dirty = useRef(false);
  const latest = useRef(answers);
  latest.current = answers;
  const submitted = useRef(false);

  const persist = useCallback(async () => {
    if (!dirty.current) return;
    dirty.current = false; setSave("saving");
    const res = await saveAnswers(attemptId, latest.current);
    setSave(res.status === "closed" ? "unsaved" : "saved");
  }, [attemptId]);

  const doSubmit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    start(async () => {
      const res = await submitAttempt(attemptId, latest.current, locale);
      if (res.status === "demo") setDemo(res.result);
      else router.refresh();
    });
  }, [attemptId, locale, router]);

  // Chronomètre + remise automatique
  useEffect(() => {
    const id = setInterval(() => {
      const ms = new Date(deadline).getTime() - Date.now();
      setLeft(ms);
      if (ms <= 0) { clearInterval(id); setTimeUp(true); doSubmit(); }
    }, 1000);
    return () => clearInterval(id);
  }, [deadline, doSubmit]);
  // Enregistrement automatique toutes les 15 s et en quittant la page
  useEffect(() => {
    const id = setInterval(persist, 15000);
    const onHide = () => { if (document.visibilityState === "hidden") void persist(); };
    document.addEventListener("visibilitychange", onHide);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onHide); };
  }, [persist]);

  function set(qid: string, v: number[] | string) {
    setAnswers((a) => ({ ...a, [qid]: v }));
    dirty.current = true; setSave("unsaved");
  }
  const answered = useMemo(() => questions.filter((q) => { const a = answers[q.id]; return Array.isArray(a) ? a.length > 0 : typeof a === "string" && a.trim() !== ""; }).length, [answers, questions]);
  const mm = Math.max(0, Math.floor(left / 60000)), ss = Math.max(0, Math.floor((left % 60000) / 1000));
  const urgent = left < 120000;

  if (demo) {
    return (
      <div role="status" className="rounded-[24px] bg-parchment p-8 text-center hairline">
        <p className="text-[.8rem] text-gold-600">{t.demoResult}</p>
        <p className="mt-4 font-display text-[3.4rem] leading-none text-emerald" dir="ltr">{demo.score}<span className="text-[1.4rem] text-ink-400">/{demo.max}</span></p>
        <p className={`mt-3 inline-flex rounded-full px-4 py-1 text-[.9rem] font-medium ${demo.pending ? "bg-gold/[.12] text-gold-600" : demo.passed ? "bg-emerald text-parchment" : "bg-[#9B3B2E]/10 text-[#9B3B2E]"}`}>
          {demo.pending ? r.pending : demo.passed ? r.passed : r.failed}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="sticky top-[72px] z-20 -mx-5 mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 bg-parchment/95 px-5 py-3 backdrop-blur hairline-b">
        <span className={`inline-flex items-center gap-2 font-display text-[1.5rem] ${urgent ? "text-[#9B3B2E]" : "text-emerald"}`} aria-live={urgent ? "polite" : "off"} aria-label={t.remaining}>
          <Timer className="h-5 w-5" /><span dir="ltr" className="tabular-nums">{String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}</span>
        </span>
        <span className="text-[.84rem] text-ink-600"><span dir="ltr">{answered}/{questions.length}</span> {t.answered}</span>
        <span className="inline-flex items-center gap-1.5 text-[.78rem] text-ink-400">
          {save === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : save === "saved" ? <Check className="h-3.5 w-3.5 text-emerald" /> : <CloudOff className="h-3.5 w-3.5" />}
          {t[save]}
        </span>
        <button type="button" disabled={pending} onClick={() => { if (window.confirm(t.confirm)) doSubmit(); }}
          className="ms-auto inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.88rem] font-medium text-parchment disabled:opacity-60">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}{t.submit}
        </button>
      </div>
      {timeUp && <p role="alert" className="mb-6 rounded-xl bg-gold/15 px-4 py-3 text-[.9rem] text-gold-600">{t.timeUp}</p>}

      <ol className="space-y-5">
        {questions.map((q, i) => {
          const a = answers[q.id];
          const sel = Array.isArray(a) ? a : [];
          return (
            <li key={q.id} className="rounded-[22px] bg-parchment p-6 hairline">
              <fieldset disabled={pending || timeUp}>
                <legend className="w-full">
                  <span className="flex items-center justify-between gap-3 text-[.78rem] text-ink-400">
                    <span className="font-medium text-gold-600">{t.question} <span dir="ltr">{i + 1}</span></span>
                    <span>{q.type === "single" ? t.single : q.type === "multiple" ? t.multiple : t.text} · <span dir="ltr">{q.points}</span> {pointsLabel}</span>
                  </span>
                  <span dir="auto" className={`mt-2 block whitespace-pre-line text-[1.05rem] leading-relaxed text-ink ${arabicCls(q.prompt)}`}>{q.prompt}</span>
                </legend>
                {q.type === "text" ? (
                  <textarea dir="auto" rows={4} maxLength={4000} value={typeof a === "string" ? a : ""} onChange={(e) => set(q.id, e.target.value)} onBlur={persist}
                    placeholder={t.textPlaceholder} aria-label={`${t.question} ${i + 1}`}
                    className="mt-4 w-full rounded-xl bg-parchment-100/60 px-4 py-3 text-[16px] outline-none hairline focus:border-emerald sm:text-[.95rem]" />
                ) : (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {q.options.map((o, k) => {
                      const on = sel.includes(k);
                      return (
                        <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 transition-colors hairline ${on ? "border-transparent bg-emerald text-parchment" : "bg-parchment hover:bg-parchment-100"}`}>
                          <input type={q.type === "single" ? "radio" : "checkbox"} name={q.id} checked={on} className="sr-only"
                            onChange={() => { set(q.id, q.type === "single" ? [k] : on ? sel.filter((x) => x !== k) : [...sel, k]); setTimeout(persist, 0); }} />
                          <span className={`grid h-6 w-6 shrink-0 place-items-center text-[.72rem] font-semibold ${q.type === "single" ? "rounded-full" : "rounded-md"} ${on ? "bg-gold text-ink" : "text-ink-400 hairline"}`}>{on ? <Check className="h-3.5 w-3.5" /> : String.fromCharCode(65 + k)}</span>
                          <span dir="auto" className={`text-[.98rem] ${arabicCls(o)}`}>{o}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>
      <div className="mt-8 flex justify-center">
        <button type="button" disabled={pending} onClick={() => { if (window.confirm(t.confirm)) doSubmit(); }}
          className="inline-flex items-center gap-2 rounded-full bg-emerald px-8 py-3.5 font-medium text-parchment shadow-leaf disabled:opacity-60"><Send className="h-4 w-4 rtl:-scale-x-100" />{t.submit}</button>
      </div>
    </div>
  );
}
