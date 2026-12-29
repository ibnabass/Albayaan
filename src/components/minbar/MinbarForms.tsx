"use client";
import { useActionState, useState, useTransition } from "react";
import { Check, Info, Send, X } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { PublicQuestion } from "@/lib/content/types";
import { pick } from "@/lib/l10n";
import { registerToConference, submitQuestionnaire, type QuizResult, type RegisterState } from "@/app/[locale]/al-minbar/actions";
import { Khatam } from "@/components/site/Ornaments";

const field = "w-full rounded-xl bg-parchment px-4 py-3.5 text-[16px] text-ink outline-none transition-colors hairline focus:border-gold";

/** Inscription gratuite à la prochaine conférence */
export function RegisterForm({ slug, locale, t }: { slug: string; locale: Locale; t: Messages["minbarPage"] }) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerToConference, { status: "idle" });
  if (state.status === "ok" || state.status === "already") {
    return <p className="flex items-start gap-3 rounded-2xl bg-parchment/10 p-5 text-parchment"><Check className="mt-0.5 h-5 w-5 shrink-0 text-gold" />{state.status === "ok" ? t.regOk : t.regAlready}</p>;
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="conference" value={slug} />
      <input type="hidden" name="locale" value={locale} />
      <div aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 overflow-hidden"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input id="reg-name" name="name" required minLength={2} placeholder={t.regName} aria-label={t.regName} autoComplete="name" className={field} />
        <input id="reg-email" name="email" type="email" required placeholder={t.regEmail} aria-label={t.regEmail} autoComplete="email" className={field} dir="ltr" />
      </div>
      <button disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3.5 font-medium text-ink hover:bg-gold-300 disabled:opacity-60 sm:w-auto">
        <Send className="h-4 w-4 rtl:-scale-x-100" />{t.regSubmit}
      </button>
      <div aria-live="polite">
        {(state.status === "error" || state.status === "limited") && <p role="alert" className="text-[.88rem] text-[#F2B8AC]">{state.status === "limited" ? t.tooMany : t.regError}</p>}
        {state.status === "demo" && <p className="flex items-center gap-2 text-[.85rem] text-gold-300"><Info className="h-4 w-4" />{t.regDemo}</p>}
      </div>
    </form>
  );
}

/** Questionnaire post-conférence : notation, QCM (corrigé côté serveur), réponse libre */
export function Questionnaire({ slug, questions, locale, t }: { slug: string; questions: PublicQuestion[]; locale: Locale; t: Messages["minbarPage"]["quiz"] }) {
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [result, setResult] = useState<QuizResult>({ status: "idle" });
  const [pending, start] = useTransition();
  const done = result.status === "ok" || result.status === "demo";
  const set = (id: string, v: number | string) => !done && setAnswers((a) => ({ ...a, [id]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => setResult(await submitQuestionnaire(slug, answers)));
  };

  return (
    <form onSubmit={submit} className="relative overflow-hidden rounded-[26px] bg-parchment p-6 shadow-leaf hairline sm:p-8">
      <span className="frame-gold" />
      <div className="relative">
        <h2 className="flex items-center gap-2.5 font-display text-[1.6rem] text-ink"><Khatam className="h-5 w-5 text-gold-600" sw={1.4} />{t.title}</h2>
        <p className="mt-2 text-ink-600">{t.lead}</p>
        <ol className="mt-8 space-y-8">
          {questions.map((q, qi) => {
            const corr = done ? result.corrections[q.id] : undefined;
            return (
              <li key={q.id}>
                <p className="flex gap-3 font-medium text-ink"><span className="font-display text-gold-600" dir="ltr">{qi + 1}.</span>{pick(q.prompt, locale)}</p>
                {q.kind === "rating" && (
                  <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label={pick(q.prompt, locale)}>
                    {[1, 2, 3, 4, 5].map((n) => {
                      const on = typeof answers[q.id] === "number" && (answers[q.id] as number) >= n;
                      return (
                        <button type="button" key={n} role="radio" aria-checked={answers[q.id] === n} title={t.ratingLabels[n - 1]} onClick={() => set(q.id, n)}
                          className={`grid h-12 w-12 place-items-center rounded-xl transition-all ${on ? "bg-emerald text-gold" : "text-gold/40 hairline hover:text-gold"}`}>
                          <Khatam className="h-6 w-6" sw={on ? 1.8 : 1.2} />
                        </button>
                      );
                    })}
                    {typeof answers[q.id] === "number" && <span className="self-center ps-2 text-[.88rem] text-ink-600">{t.ratingLabels[(answers[q.id] as number) - 1]}</span>}
                  </div>
                )}
                {q.kind === "choice" && (
                  <div className="mt-4 grid gap-2" role="radiogroup">
                    {q.options.map((o, oi) => {
                      const chosen = answers[q.id] === oi;
                      const right = corr && corr.correct === oi;
                      const wrong = corr && chosen && corr.correct !== oi;
                      return (
                        <button type="button" key={oi} role="radio" aria-checked={chosen} onClick={() => set(q.id, oi)}
                          className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-start text-[.95rem] transition-all ${right ? "bg-emerald text-parchment" : wrong ? "bg-[#9B3B2E]/10 text-[#9B3B2E] ring-1 ring-[#9B3B2E]/30" : chosen ? "bg-emerald/[.08] text-emerald ring-1 ring-emerald" : "hairline hover:bg-parchment-100"}`}>
                          {pick(o, locale)}
                          {right ? <Check className="h-4 w-4 shrink-0 text-gold" /> : wrong ? <X className="h-4 w-4 shrink-0" /> : null}
                        </button>
                      );
                    })}
                  </div>
                )}
                {q.kind === "text" && (
                  <textarea rows={3} maxLength={1000} placeholder={t.placeholder} disabled={done} value={(answers[q.id] as string) ?? ""} onChange={(e) => set(q.id, e.target.value)} className={`mt-4 ${field} resize-y`} />
                )}
              </li>
            );
          })}
        </ol>
        <div aria-live="polite" className="mt-8">
          {done ? (
            <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-emerald p-5 text-parchment">
              <span className="font-display text-[1.3rem]">{t.thanks}</span>
              {result.max > 0 && <span className="rounded-full bg-gold px-3 py-1 text-[.85rem] font-semibold text-ink">{t.score} : <span dir="ltr">{result.score} / {result.max}</span></span>}
              {result.status === "demo" && <span className="flex items-center gap-1.5 text-[.82rem] text-gold-300"><Info className="h-4 w-4" />{t.demo}</span>}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <button disabled={pending} className="flex items-center gap-2 rounded-full bg-emerald px-7 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700 disabled:opacity-60">
                <Send className="h-4 w-4 rtl:-scale-x-100" />{pending ? t.sending : t.submit}
              </button>
              {result.status === "error" && <p role="alert" className="text-[.88rem] text-[#9B3B2E]">{t.required}</p>}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
