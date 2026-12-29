"use client";
/**
 * Assistant d'inscription — 6 étapes : compte, formation, test, format & horaires, formule, récapitulatif.
 * Le brouillon est conservé dans le navigateur : après la confirmation de l'e-mail, l'apprenant reprend là où il s'était arrêté.
 */
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CreditCard, Info, Landmark, LogIn, Pencil, RotateCcw, Sparkles, UserRound } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { Discipline, DisciplineId, Program } from "@/lib/content/types";
import { formatPrice, pick, type CourseFormat, type PricePlan } from "@/lib/pricing";
import { optionText, type ByLevel, type PlacementQuestion } from "@/lib/enrolment/placement";
import { SLOTS, type Slot } from "@/lib/enrolment/types";
import { gradePlacement, signUpAction, submitEnrolment, type SignUpState } from "@/app/[locale]/inscription/actions";
import { Flip, Khatam, Seats } from "@/components/site/Ornaments";
import { DISCIPLINE_ICON, LevelBar } from "@/components/programs/ProgramCard";

type Props = {
  locale: Locale;
  t: Messages;
  user: { email: string | null; fullName: string | null } | null;
  authReady: boolean;
  disciplines: Discipline[];
  programs: Program[];
  plans: PricePlan[];
  questions: Record<DisciplineId, PlacementQuestion[]>;
  initial: { formule?: string; paiement?: string; programme?: string };
};

type Placement = { attemptId: string | null; score: number; max: number; byLevel: ByLevel; recommended: number } | { skipped: true };
type Draft = {
  step: number; programSlug: string; forOther: boolean; learnerName: string; placement: Placement | null; level: number;
  format: CourseFormat | ""; slots: Slot[]; timezone: string; notes: string; planCode: string; method: "stripe" | "bank_transfer";
};
const KEY = "albayan-enrol-v1";
const TZ = ["Europe/Paris", "Africa/Dakar", "Africa/Casablanca", "Europe/Brussels", "Europe/London", "America/Montreal", "America/New_York", "Asia/Riyadh", "Asia/Dubai"];
const field = "w-full rounded-xl bg-parchment px-4 py-3.5 text-[16px] outline-none transition-colors hairline focus:border-emerald";

function Choice({ on, onClick, children, className = "" }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick}
      className={`relative rounded-2xl p-4 text-start transition-all ${on ? "bg-emerald text-parchment shadow-leaf ring-1 ring-emerald" : "bg-parchment hairline hover:bg-parchment-100"} ${className}`}>
      {on && <span className="absolute end-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-gold text-ink"><Check className="h-3.5 w-3.5" /></span>}
      {children}
    </button>
  );
}

export function EnrolmentWizard({ locale, t, user, authReady, disciplines, programs, plans, questions, initial }: Props) {
  const e = t.enrol;
  const router = useRouter();
  const initialPlan = plans.find((p) => p.code === initial.formule);
  const [d, setD] = useState<Draft>({
    step: 0, programSlug: programs.find((p) => p.slug === initial.programme)?.slug ?? "", forOther: false, learnerName: "", placement: null, level: 0,
    format: (initialPlan?.course_format as CourseFormat) ?? "", slots: [], timezone: "Europe/Paris", notes: "",
    planCode: initialPlan?.code ?? "", method: initial.paiement === "virement" ? "bank_transfer" : "stripe",
  });
  const [resumed, setResumed] = useState(false);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  // Reprise du brouillon + fuseau horaire du navigateur
  useEffect(() => {
    let tz = "Europe/Paris";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Draft | null;
      if (saved && saved.programSlug && !initial.formule && !initial.programme) { setD({ ...saved, step: user ? Math.max(1, saved.step) : 0 }); setResumed(true); return; }
    } catch {}
    setD((x) => ({ ...x, timezone: tz, step: user ? 1 : 0 }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} }, [d]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [d.step]);

  const program = programs.find((p) => p.slug === d.programSlug);
  const discipline = program?.discipline_id;
  const plan = plans.find((p) => p.code === d.planCode);
  const formatPlans = plans.filter((p) => p.course_format === d.format);

  const canNext = [
    Boolean(user) || !authReady,
    Boolean(program) && (!d.forOther || d.learnerName.trim().length >= 2),
    d.level > 0,
    Boolean(d.format) && d.slots.length > 0,
    Boolean(plan) && plan?.course_format === d.format,
    true,
  ][d.step];

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      {/* Étapes */}
      <ol className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:sticky lg:top-24 lg:flex-col lg:self-start lg:overflow-visible">
        {e.steps.map((label, i) => {
          const done = i < d.step, cur = i === d.step;
          return (
            <li key={label} className="flex-none">
              <button type="button" disabled={i > d.step} onClick={() => set({ step: i })}
                className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition-all disabled:cursor-default ${cur ? "bg-emerald text-parchment shadow-leaf" : done ? "text-emerald hover:bg-emerald/5" : "text-ink-400"}`}>
                <span className={`arch-sm grid h-9 w-8 shrink-0 place-items-center text-[.85rem] font-semibold ${cur ? "bg-gold text-ink" : done ? "bg-emerald text-gold-300" : "bg-parchment-200 text-ink-400"}`}>
                  {done ? <Check className="h-4 w-4" /> : <span dir="ltr">{i + 1}</span>}
                </span>
                <span className="whitespace-nowrap text-[.9rem] font-medium">{label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <section className="relative overflow-hidden rounded-[26px] bg-parchment p-6 shadow-leaf hairline sm:p-8">
        <span className="frame-gold" />
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.04]" />
        <div className="relative">
          <p className="text-[.8rem] text-gold-600">{e.stepOf} {d.step + 1} {e.test.of} {e.steps.length}</p>
          {resumed && d.step > 0 && <p className="mt-3 flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-2.5 text-[.85rem] text-gold-600"><RotateCcw className="h-4 w-4" />{e.resumed}</p>}

          <div key={d.step} className="animate-fadeUp">
            {d.step === 0 && <AccountStep locale={locale} t={t} user={user} authReady={authReady} onReady={() => { router.refresh(); set({ step: 1 }); }} />}
            {d.step === 1 && <ProgramStep locale={locale} t={t} d={d} set={set} disciplines={disciplines} programs={programs} />}
            {d.step === 2 && program && discipline && (
              <TestStep key={program.slug} locale={locale} t={t} program={program} discipline={discipline} questions={questions[discipline] ?? []} d={d} set={set} />
            )}
            {d.step === 3 && program && <FormatStep t={t} program={program} d={d} set={set} />}
            {d.step === 4 && <PlanStep locale={locale} t={t} plans={formatPlans} d={d} set={set} />}
            {d.step === 5 && program && plan && <SummaryStep locale={locale} t={t} d={d} set={set} program={program} plan={plan} user={user} />}
          </div>

          {d.step < 5 && (
            <div className="mt-10 flex items-center justify-between gap-3 pt-6 hairline-t">
              {d.step > (user ? 1 : 0) ? (
                <button type="button" onClick={() => set({ step: d.step - 1 })} className="inline-flex items-center gap-2 rounded-full px-5 py-3 font-medium text-ink-600 hairline hover:bg-parchment-100">
                  <ArrowLeft className={`h-4 w-4 ${Flip}`} />{e.back}
                </button>
              ) : <span />}
              {(d.step > 0 || !authReady) && (
                <button type="button" disabled={!canNext} onClick={() => set({ step: d.step + 1 })}
                  className="group inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40">
                  {e.next}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} />
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ── 1. Compte ───────────────────────────────────────────────────── */
function AccountStep({ locale, t, user, authReady, onReady }: { locale: Locale; t: Messages; user: Props["user"]; authReady: boolean; onReady: () => void }) {
  const a = t.enrol.account;
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUpAction, { status: "idle" });
  useEffect(() => { if (state.status === "ok") onReady(); }, [state.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (user) {
    return (
      <div className="mt-4">
        <h2 className="font-display text-[1.9rem] text-ink">{a.title}</h2>
        <p className="mt-6 flex items-center gap-3 rounded-2xl bg-emerald/[.06] p-5 text-ink"><UserRound className="h-5 w-5 text-emerald" />{a.connectedAs} <strong className="font-semibold">{user.fullName ?? user.email}</strong></p>
        <button type="button" onClick={onReady} className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment">{t.enrol.next}<ArrowRight className={`h-4 w-4 ${Flip}`} /></button>
      </div>
    );
  }
  return (
    <div className="mt-4">
      <h2 className="font-display text-[1.9rem] text-ink">{a.title}</h2>
      <p className="mt-2 text-ink-600">{a.lead}</p>
      {!authReady && <p className="mt-5 flex items-start gap-2 rounded-xl bg-gold/10 p-4 text-[.88rem] text-gold-600"><Info className="mt-0.5 h-4 w-4 shrink-0" />{a.demo}</p>}
      <form action={action} className="mt-6 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="locale" value={locale} />
        <div aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 overflow-hidden"><input name="website" tabIndex={-1} autoComplete="off" /></div>
        <label className="sm:col-span-2"><span className="mb-1.5 block text-[.85rem] text-ink-600">{a.fullName}</span><input id="su-name" name="fullName" required minLength={2} autoComplete="name" className={field} /></label>
        <label><span className="mb-1.5 block text-[.85rem] text-ink-600">{a.email}</span><input id="su-email" name="email" type="email" required autoComplete="email" className={field} dir="ltr" /></label>
        <label><span className="mb-1.5 block text-[.85rem] text-ink-600">{a.phone}</span><input id="su-phone" name="phone" type="tel" autoComplete="tel" className={field} dir="ltr" /></label>
        <label className="sm:col-span-2"><span className="mb-1.5 block text-[.85rem] text-ink-600">{a.password}</span><input name="password" type="password" required minLength={8} autoComplete="new-password" className={field} dir="ltr" /></label>
        <label className="flex items-start gap-3 text-[.88rem] text-ink-600 sm:col-span-2"><input id="su-consent" name="consent" type="checkbox" required className="mt-1 h-4 w-4 accent-emerald" /><span>{a.consent}{" "}
          <a href={`/${locale}/conditions`} target="_blank" className="text-emerald underline decoration-gold/50 underline-offset-2">{a.termsLink}</a> · <a href={`/${locale}/confidentialite`} target="_blank" className="text-emerald underline decoration-gold/50 underline-offset-2">{a.privacyLink}</a></span></label>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <button disabled={pending || !authReady} className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700 disabled:opacity-50">{pending ? a.creating : a.create}</button>
          <a href={`/${locale}/connexion?next=/${locale}/inscription`} className="inline-flex items-center gap-1.5 text-[.9rem] text-emerald underline-offset-4 hover:underline"><LogIn className={`h-4 w-4 ${Flip}`} />{a.have} {a.signIn}</a>
        </div>
      </form>
      <div aria-live="polite">
        {state.status === "confirm" && <p className="mt-5 rounded-xl bg-emerald/[.07] p-4 text-[.9rem] text-emerald">{a.confirm}</p>}
        {state.status === "exists" && <p className="mt-5 rounded-xl bg-gold/10 p-4 text-[.9rem] text-gold-600">{a.exists}</p>}
        {(state.status === "error" || state.status === "limited") && <p role="alert" className="mt-5 rounded-xl bg-[#9B3B2E]/[.07] p-4 text-[.9rem] text-[#9B3B2E]">{state.status === "limited" ? a.tooMany : a.error}</p>}
      </div>
    </div>
  );
}

/* ── 2. Formation ────────────────────────────────────────────────── */
function ProgramStep({ locale, t, d, set, disciplines, programs }: { locale: Locale; t: Messages; d: Draft; set: (p: Partial<Draft>) => void; disciplines: Discipline[]; programs: Program[] }) {
  const p = t.enrol.program;
  const current = programs.find((x) => x.slug === d.programSlug);
  const [disc, setDisc] = useState<DisciplineId>(current?.discipline_id ?? disciplines[0]?.id ?? "arabic");
  return (
    <div className="mt-4">
      <h2 className="font-display text-[1.9rem] text-ink">{p.title}</h2>
      <p className="mt-2 text-ink-600">{p.lead}</p>
      <div className="mt-6 flex flex-wrap gap-2" role="tablist">
        {disciplines.map((x) => {
          const Icon = DISCIPLINE_ICON[x.id];
          return (
            <button key={x.id} type="button" role="tab" aria-selected={disc === x.id} onClick={() => setDisc(x.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.88rem] font-medium ${disc === x.id ? "bg-ink text-parchment" : "text-ink-600 hairline hover:bg-parchment-100"}`}>
              <Icon className="h-4 w-4" />{pick(x.name, locale)}
            </button>
          );
        })}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup">
        {programs.filter((x) => x.discipline_id === disc).map((x) => (
          <Choice key={x.slug} on={d.programSlug === x.slug} onClick={() => set({ programSlug: x.slug, placement: null, level: 0, format: x.formats.includes(d.format as CourseFormat) ? d.format : "" })}>
            <span className="block pe-8 font-display text-[1.2rem] leading-snug">{pick(x.title, locale)}</span>
            <span className={`mt-1.5 block text-[.86rem] ${d.programSlug === x.slug ? "text-parchment/75" : "text-ink-600"}`}>{pick(x.summary, locale)}</span>
            <span className="mt-4 block"><LevelBar levels={x.levels} names={t.common.levels} dark={d.programSlug === x.slug} /></span>
          </Choice>
        ))}
      </div>
      <label className="mt-6 flex items-center gap-3 text-[.92rem] text-ink">
        <input type="checkbox" checked={d.forOther} onChange={(ev) => set({ forOther: ev.target.checked })} className="h-4 w-4 accent-emerald" />{p.forOther}
      </label>
      {d.forOther && (
        <label className="mt-3 block max-w-md"><span className="mb-1.5 block text-[.85rem] text-ink-600">{p.learnerName}</span>
          <input id="learner-name" value={d.learnerName} onChange={(ev) => set({ learnerName: ev.target.value })} className={field} maxLength={120} /></label>
      )}
    </div>
  );
}

/* ── 3. Test de positionnement ───────────────────────────────────── */
function TestStep({ locale, t, program, discipline, questions, d, set }: {
  locale: Locale; t: Messages; program: Program; discipline: DisciplineId; questions: PlacementQuestion[]; d: Draft; set: (p: Partial<Draft>) => void;
}) {
  const s = t.enrol.test;
  const [phase, setPhase] = useState<"intro" | "quiz" | "result">(d.placement ? "result" : "intro");
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [err, setErr] = useState(false);
  const [pending, start] = useTransition();
  const q = questions[i];

  const answer = (idx: number) => {
    const next = { ...answers, [q.id]: idx };
    setAnswers(next);
    if (i < questions.length - 1) { setTimeout(() => setI(i + 1), 220); return; }
    start(async () => {
      const r = await gradePlacement(discipline, program.slug, next);
      if (r.status !== "ok") { setErr(true); return; }
      set({ placement: { attemptId: r.attemptId, score: r.score, max: r.max, byLevel: r.byLevel, recommended: r.recommended }, level: r.recommended });
      setPhase("result");
    });
  };

  if (phase === "intro") {
    return (
      <div className="mt-4">
        <h2 className="font-display text-[1.9rem] text-ink">{s.title}</h2>
        <p className="mt-2 text-ink-600">{s.lead}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => { setPhase("quiz"); setI(0); setAnswers({}); }} className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700"><Sparkles className="h-4 w-4 text-gold-300" />{s.start}</button>
          <button type="button" onClick={() => { set({ placement: { skipped: true }, level: Math.min(...program.levels) }); setPhase("result"); }} className="rounded-full px-5 py-3 font-medium text-emerald hairline hover:bg-emerald/5">{s.skip}</button>
        </div>
        {discipline === "quran" && <p className="mt-6 flex items-start gap-2 text-[.86rem] text-ink-600"><Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />{s.quranNote}</p>}
      </div>
    );
  }

  if (phase === "quiz" && q) {
    return (
      <div className="mt-4">
        <div className="flex items-center justify-between text-[.85rem] text-ink-400">
          <span>{s.question} <span dir="ltr">{i + 1}</span> {s.of} <span dir="ltr">{questions.length}</span></span>
          <span className="flex gap-1">{questions.map((_, k) => <i key={k} className={`h-1.5 rounded-full transition-all duration-500 ${k < i ? "w-4 bg-emerald" : k === i ? "w-6 bg-gold" : "w-2 bg-gold/25"}`} />)}</span>
        </div>
        <div key={q.id} className="animate-fadeUp">
          <h2 className="mt-6 font-display text-[1.6rem] leading-snug text-ink">{pick(q.prompt, locale)}</h2>
          <div className="mt-6 grid gap-3" role="radiogroup">
            {q.options.map((o, k) => {
              const txt = optionText(o, locale);
              const arabicOnly = typeof o === "string" && /[\u0600-\u06FF]/.test(o);
              return (
                <button key={k} type="button" role="radio" aria-checked={answers[q.id] === k} disabled={pending} onClick={() => answer(k)}
                  className={`flex items-center justify-between gap-3 rounded-2xl px-5 py-4 text-start transition-all ${answers[q.id] === k ? "bg-emerald text-parchment" : "hairline hover:border-emerald hover:bg-emerald/[.04]"}`}>
                  <span className={arabicOnly ? "font-amiri text-[1.5rem]" : "text-[1rem]"} dir={arabicOnly ? "rtl" : undefined}>{txt}</span>
                  <ArrowRight className={`h-4 w-4 opacity-40 ${Flip}`} />
                </button>
              );
            })}
          </div>
          {i > 0 && <button type="button" onClick={() => setI(i - 1)} className="mt-5 text-[.85rem] text-ink-400 hover:text-emerald">← {t.enrol.back}</button>}
          {pending && <p className="mt-5 text-[.9rem] text-gold-600">{s.grading}</p>}
          {err && <p role="alert" className="mt-5 text-[.9rem] text-[#9B3B2E]">{s.error}</p>}
        </div>
      </div>
    );
  }

  const res = d.placement;
  return (
    <div className="mt-4">
      <h2 className="font-display text-[1.9rem] text-ink">{s.resultTitle}</h2>
      {res && "skipped" in res ? (
        <p className="mt-4 rounded-xl bg-parchment-100 p-4 text-ink-600">{s.skipped}</p>
      ) : res ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-[auto_1fr]">
          <div className="arch grid h-[170px] w-[150px] place-items-center bg-emerald px-3 pt-6 text-center text-parchment">
            <span className="min-w-0"><span className="block text-[.75rem] text-gold-300">{t.common.levelsLabel}</span><span className="mt-1 block break-words font-display text-[1.15rem] leading-tight">{t.common.levels[res.recommended - 1]}</span></span>
          </div>
          <div>
            <p className="text-ink-600">{s.score} : <strong className="font-display text-[1.3rem] text-emerald" dir="ltr">{res.score} / {res.max}</strong></p>
            <p className="mt-4 text-[.8rem] text-ink-400">{s.byLevel}</p>
            <ul className="mt-2 space-y-2">
              {[1, 2, 3, 4].map((l) => {
                const [ok, tot] = res.byLevel[String(l)] ?? [0, 0];
                return (
                  <li key={l} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-[.85rem]">
                    <span className="text-ink-600">{t.common.levels[l - 1]}</span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-gold/20"><span className="block h-full rounded-full bg-emerald" style={{ width: `${tot ? (ok / tot) * 100 : 0}%` }} /></span>
                    <span className="text-ink-400" dir="ltr">{ok}/{tot}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
      <p className="mt-8 text-[.9rem] font-medium text-ink">{s.choose}</p>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup">
        {program.levels.map((l) => (
          <button key={l} type="button" role="radio" aria-checked={d.level === l} onClick={() => set({ level: l })}
            className={`rounded-full px-4 py-2 text-[.88rem] font-medium ${d.level === l ? "bg-emerald text-parchment" : "text-ink-600 hairline hover:bg-parchment-100"}`}>{t.common.levels[l - 1]}</button>
        ))}
      </div>
      <p className="mt-3 text-[.82rem] text-ink-400">{s.chooseHint}</p>
      {discipline === "quran" && <p className="mt-3 flex items-start gap-2 text-[.84rem] text-ink-600"><Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />{s.quranNote}</p>}
      <button type="button" onClick={() => { set({ placement: null, level: 0 }); setPhase("intro"); }} className="mt-5 inline-flex items-center gap-2 text-[.86rem] text-emerald hover:underline"><RotateCcw className="h-4 w-4" />{s.retake}</button>
    </div>
  );
}

/* ── 4. Format & horaires ────────────────────────────────────────── */
function FormatStep({ t, program, d, set }: { t: Messages; program: Program; d: Draft; set: (p: Partial<Draft>) => void }) {
  const f = t.enrol.format;
  const tzs = useMemo(() => [...new Set([d.timezone, ...TZ])], [d.timezone]);
  return (
    <div className="mt-4">
      <h2 className="font-display text-[1.9rem] text-ink">{f.title}</h2>
      <p className="mt-2 text-ink-600">{f.lead}</p>
      <p className="mt-6 text-[.9rem] font-medium text-ink">{f.formatTitle}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3" role="radiogroup">
        {program.formats.map((fm) => (
          <Choice key={fm} on={d.format === fm} onClick={() => set({ format: fm, planCode: "" })}>
            <span className={d.format === fm ? "text-gold-300" : "text-emerald"}><Seats format={fm} /></span>
            <span className="mt-4 block font-display text-[1.15rem]">{t.common.formats[fm]}</span>
            <span className={`text-[.85rem] italic ${d.format === fm ? "text-gold-300" : "text-gold-600"}`} dir="ltr">{t.common.ratio[fm]}</span>
          </Choice>
        ))}
      </div>
      <p className="mt-8 text-[.9rem] font-medium text-ink">{f.slotsTitle}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {SLOTS.map((s) => {
          const on = d.slots.includes(s);
          return (
            <button key={s} type="button" aria-pressed={on} onClick={() => set({ slots: on ? d.slots.filter((x) => x !== s) : [...d.slots, s] })}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[.88rem] font-medium ${on ? "bg-emerald text-parchment" : "text-ink-600 hairline hover:bg-parchment-100"}`}>
              {on && <Check className="h-3.5 w-3.5 text-gold-300" />}{f.slots[s]}
            </button>
          );
        })}
      </div>
      {d.format && !d.slots.length && <p className="mt-2 text-[.8rem] text-ink-400">{f.needSlot}</p>}
      <div className="mt-8 grid gap-4 sm:grid-cols-[1fr_2fr]">
        <label><span className="mb-1.5 block text-[.85rem] text-ink-600">{f.timezone}</span>
          <select value={d.timezone} onChange={(ev) => set({ timezone: ev.target.value })} className={field} dir="ltr">{tzs.map((z) => <option key={z}>{z}</option>)}</select></label>
        <label><span className="mb-1.5 block text-[.85rem] text-ink-600">{f.notes}</span>
          <textarea value={d.notes} onChange={(ev) => set({ notes: ev.target.value })} rows={2} maxLength={1000} placeholder={f.notesPh} className={`${field} resize-none`} /></label>
      </div>
    </div>
  );
}

/* ── 5. Formule ──────────────────────────────────────────────────── */
function PlanStep({ locale, t, plans, d, set }: { locale: Locale; t: Messages; plans: PricePlan[]; d: Draft; set: (p: Partial<Draft>) => void }) {
  const p = t.enrol.plan;
  const plan = plans.find((x) => x.code === d.planCode);
  return (
    <div className="mt-4">
      <h2 className="font-display text-[1.9rem] text-ink">{p.title}</h2>
      <p className="mt-2 text-ink-600">{p.lead}</p>
      {plans.length === 0 ? <p className="mt-6 rounded-xl bg-parchment-100 p-5 text-ink-600">{p.none}</p> : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup">
          {plans.map((x) => (
            <Choice key={x.code} on={d.planCode === x.code} onClick={() => set({ planCode: x.code, method: x.allow_bank_transfer ? d.method : "stripe" })} className="arch-card !rounded-[22px] pt-6">
              <span className="block pe-8 font-display text-[1.2rem]">{pick(x.label, locale)}</span>
              <span className="mt-3 flex items-baseline gap-1.5">
                <span className="font-display text-[2rem] leading-none" dir="ltr">{formatPrice(x, locale)}</span>
                <span className="text-[.85rem] opacity-70">{t.pricing.billing[x.billing]}</span>
              </span>
              <span className={`mt-2 block text-[.84rem] ${d.planCode === x.code ? "text-parchment/75" : "text-ink-600"}`}>{pick(x.description, locale)}</span>
            </Choice>
          ))}
        </div>
      )}
      {plan && (
        <>
          <p className="mt-8 text-[.9rem] font-medium text-ink">{p.method}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup">
            <Choice on={d.method === "stripe"} onClick={() => set({ method: "stripe" })}>
              <CreditCard className={`h-5 w-5 ${d.method === "stripe" ? "text-gold-300" : "text-gold-600"}`} />
              <span className="mt-2 block font-medium">{p.stripe}</span>
              <span className={`text-[.82rem] ${d.method === "stripe" ? "text-parchment/70" : "text-ink-400"}`}>{p.stripeHint}</span>
            </Choice>
            {plan.allow_bank_transfer && (
              <Choice on={d.method === "bank_transfer"} onClick={() => set({ method: "bank_transfer" })}>
                <Landmark className={`h-5 w-5 ${d.method === "bank_transfer" ? "text-gold-300" : "text-gold-600"}`} />
                <span className="mt-2 block font-medium">{p.bank}</span>
                <span className={`text-[.82rem] ${d.method === "bank_transfer" ? "text-parchment/70" : "text-ink-400"}`}>{p.bankHint}</span>
              </Choice>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ── 6. Récapitulatif & paiement ─────────────────────────────────── */
function SummaryStep({ locale, t, d, set, program, plan, user }: { locale: Locale; t: Messages; d: Draft; set: (p: Partial<Draft>) => void; program: Program; plan: PricePlan; user: Props["user"] }) {
  const s = t.enrol.summary;
  const [pending, start] = useTransition();
  const [result, setResult] = useState<"" | "demo" | "auth" | "generic" | "payment">("");
  const rows: [string, string, number][] = [
    [s.learner, d.forOther ? d.learnerName : user?.fullName ?? user?.email ?? "—", 1],
    [s.program, pick(program.title, locale), 1],
    [s.level, t.common.levels[d.level - 1] ?? "—", 2],
    [s.format, d.format ? `${t.common.formats[d.format]} · ${t.common.ratio[d.format]}` : "—", 3],
    [s.slots, d.slots.map((x) => t.enrol.format.slots[x]).join(" · "), 3],
    [s.plan, `${pick(plan.label, locale)} — ${formatPrice(plan, locale)} ${t.pricing.billing[plan.billing]}`, 4],
    [s.method, d.method === "stripe" ? t.enrol.plan.stripe : t.enrol.plan.bank, 4],
  ];
  const pay = () => start(async () => {
    const r = await submitEnrolment({
      programSlug: d.programSlug, level: d.level, format: d.format as CourseFormat, slots: d.slots, timezone: d.timezone, notes: d.notes,
      learnerName: d.learnerName, forSomeoneElse: d.forOther, planCode: d.planCode, method: d.method,
      placementAttemptId: d.placement && "attemptId" in d.placement ? d.placement.attemptId : null,
    }, locale);
    if (r.status === "redirect") { try { localStorage.removeItem(KEY); } catch {} window.location.href = r.url; return; }
    setResult(r.status === "demo" ? "demo" : r.status === "auth" ? "auth" : r.status === "error" && r.code === "payment" ? "payment" : "generic");
  });

  if (result === "demo") {
    return (
      <div className="mt-4 text-center">
        <div className="mx-auto grid h-[110px] w-[92px] place-items-center arch bg-emerald"><Khatam className="h-10 w-10 text-gold" sw={1.3} /></div>
        <h2 className="mt-6 font-display text-[1.9rem] text-ink">{s.demoTitle}</h2>
        <p className="mx-auto mt-3 max-w-lg text-ink-600">{s.demoLead}</p>
        <button type="button" onClick={() => { try { localStorage.removeItem(KEY); } catch {} set({ step: 1, programSlug: "", placement: null, level: 0, format: "", slots: [], planCode: "" }); setResult(""); }}
          className="mt-6 inline-flex items-center gap-2 rounded-full px-5 py-3 font-medium text-emerald hairline"><RotateCcw className="h-4 w-4" />{s.restart}</button>
      </div>
    );
  }
  return (
    <div className="mt-4">
      <h2 className="font-display text-[1.9rem] text-ink">{s.title}</h2>
      <p className="mt-2 text-ink-600">{s.lead}</p>
      <dl className="mt-6 overflow-hidden rounded-[20px] bg-parchment-100/60 hairline">
        {rows.map(([k, v, step]) => (
          <div key={k} className="grid grid-cols-[120px_1fr_auto] items-center gap-3 px-5 py-3.5 hairline-b last:border-0 sm:grid-cols-[160px_1fr_auto]">
            <dt className="text-[.84rem] text-ink-400">{k}</dt>
            <dd className="text-ink">{v}</dd>
            <button type="button" onClick={() => set({ step })} aria-label={`${s.edit} — ${k}`} className="grid h-8 w-8 place-items-center rounded-full text-gold-600 hover:bg-gold/10"><Pencil className="h-3.5 w-3.5" /></button>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-[.88rem] text-ink-600">{s.after}</p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => set({ step: 4 })} className="inline-flex items-center gap-2 rounded-full px-5 py-3 font-medium text-ink-600 hairline"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{t.enrol.back}</button>
        <button type="button" disabled={pending} onClick={pay} className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 font-semibold text-ink shadow-leaf hover:bg-gold-300 disabled:opacity-60">
          {d.method === "stripe" ? <CreditCard className="h-4 w-4" /> : <Landmark className="h-4 w-4" />}{pending ? s.processing : d.method === "stripe" ? s.pay : s.payBank}
        </button>
      </div>
      <div aria-live="polite">
        {result === "auth" && <p role="alert" className="mt-5 rounded-xl bg-[#9B3B2E]/[.07] p-4 text-[.9rem] text-[#9B3B2E]">{t.enrol.errors.auth} <a className="underline" href={`/${locale}/connexion?next=/${locale}/inscription`}>{t.enrol.account.signIn}</a></p>}
        {(result === "generic" || result === "payment") && <p role="alert" className="mt-5 rounded-xl bg-[#9B3B2E]/[.07] p-4 text-[.9rem] text-[#9B3B2E]">{t.enrol.errors[result]}</p>}
      </div>
    </div>
  );
}
