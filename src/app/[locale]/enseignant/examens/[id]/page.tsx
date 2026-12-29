import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { teacherScope } from "@/lib/teaching/guard";
import { getAttempts, getExam, getQuestions } from "@/lib/exams/queries";
import { arabicCls, examWindow } from "@/lib/exams/types";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { TeachFlash, dueLabel } from "@/components/teaching/ui";
import { addQuestion, deleteExam, deleteQuestion, toggleExam } from "../../actions";

export const dynamic = "force-dynamic";

export default async function ExamBuilder({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ ok?: string; err?: string; demo?: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const e = t.exams, et = e.teacher;
  const { groups, demo, tz } = await teacherScope(locale, `/${locale}/enseignant/examens/${id}`);
  const exam = await getExam(id);
  const group = exam && groups.find((g) => g.id === exam.group_id);
  if (!exam || !group) notFound();
  const [questions, attempts] = await Promise.all([getQuestions(id), getAttempts({ examIds: [id] })]);
  const back = `/${locale}/enseignant/examens/${id}`;
  const hidden = (<><input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={back} /><input type="hidden" name="exam" value={id} /></>);
  const graded = attempts.filter((a) => a.status === "graded");
  const avg = graded.length ? Math.round(graded.reduce((x, a) => x + (a.percent ?? 0), 0) / graded.length) : null;
  const passRate = graded.length ? Math.round((graded.filter((a) => a.passed).length / graded.length) * 100) : null;
  const label = "mb-1 block text-[.76rem] text-ink-400";

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[1240px] px-5 pb-24 pt-12">
        <Link href={`/${locale}/enseignant/groupes/${group.id}?onglet=exams`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{group.name}</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Kicker>{e.kind[exam.kind]} · {exam.is_published ? e.window[examWindow(exam)] : et.draft}</Kicker>
            <h1 className="font-display text-[clamp(1.9rem,3.4vw,2.6rem)] leading-tight text-ink">{exam.title}</h1>
            <p className="mt-1 text-[.9rem] text-ink-600">{dueLabel(exam.opens_at, locale, tz)} → {dueLabel(exam.closes_at, locale, tz)} · <span dir="ltr">{exam.duration_min}</span> {e.minutes} · {e.passMark} <span dir="ltr">{exam.pass_mark} %</span> · {e.attempts} <span dir="ltr">{exam.max_attempts}</span></p>
          </div>
          <div className="flex items-center gap-2">
            <form action={toggleExam}>{hidden}<input type="hidden" name="published" value={exam.is_published ? "0" : "1"} />
              <button className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[.88rem] font-medium ${exam.is_published ? "text-ink-600 hairline" : "bg-emerald text-parchment"}`}>{exam.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{exam.is_published ? et.unpublish : et.publish}</button></form>
            <form action={deleteExam}><input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={`/${locale}/enseignant/groupes/${group.id}?onglet=exams`} /><input type="hidden" name="exam" value={id} />
              <button aria-label={et.delete} title={et.delete} className="grid h-10 w-10 place-items-center rounded-full text-ink-400 hairline hover:bg-[#9B3B2E]/10 hover:text-[#9B3B2E]"><Trash2 className="h-4 w-4" /></button></form>
          </div>
        </div>
        {demo && <p className="mt-3"><SampleNote>{t.sched.demo}</SampleNote></p>}
        <div className="mt-8"><TeachFlash sp={sp} t={t} /></div>

        <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <div className="space-y-4">
            <h2 className="font-display text-[1.5rem] text-ink">{et.builder} <span className="text-[1rem] text-ink-400" dir="ltr">· {questions.length} · {questions.reduce((x, q) => x + q.points, 0)} {e.points}</span></h2>
            {!questions.length && <p className="rounded-[20px] bg-parchment-100 p-6 text-center text-ink-400">{et.empty}</p>}
            <ol className="space-y-3">
              {questions.map((q, i) => (
                <li key={q.id} className="rounded-[20px] bg-parchment p-5 hairline">
                  <div className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald text-[.8rem] font-semibold text-gold-300" dir="ltr">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[.74rem] text-ink-400">{et.type[q.type]} · <span dir="ltr">{q.points}</span> {e.points}</p>
                      <p dir="auto" className="mt-1 whitespace-pre-line text-ink">{q.prompt}</p>
                      {q.type !== "text" && (
                        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                          {q.options.map((o, k) => (
                            <li key={k} className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-[.88rem] ${q.correct?.includes(k) ? "bg-emerald/10 text-emerald" : "text-ink-600"}`}>
                              {q.correct?.includes(k) ? <Check className="h-3.5 w-3.5" /> : <span className="h-3.5 w-3.5" />}<span dir="auto" className={arabicCls(o)}>{o}</span></li>
                          ))}
                        </ul>
                      )}
                      {q.explanation && <p dir="auto" className="mt-2 text-[.82rem] text-ink-400">{q.explanation}</p>}
                    </div>
                    <form action={deleteQuestion}>{hidden}<input type="hidden" name="question" value={q.id} />
                      <button aria-label={`${et.delete} ${i + 1}`} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-[#9B3B2E]/10 hover:text-[#9B3B2E]"><Trash2 className="h-4 w-4" /></button></form>
                  </div>
                </li>
              ))}
            </ol>

            <form action={addQuestion} className="space-y-3 rounded-[22px] bg-parchment-100/60 p-6 hairline">{hidden}
              <h3 className="font-display text-[1.2rem] text-ink">{et.addQuestion}</h3>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <label><span className={label}>{t.exams.teacher.kindLabel}</span>
                  <select name="type" className={fieldCls}>{(["single", "multiple", "text"] as const).map((k) => <option key={k} value={k}>{et.type[k]}</option>)}</select></label>
                <label><span className={label}>{et.pointsLabel}</span><input name="points" type="number" min={0.5} max={50} step={0.5} defaultValue={1} className={`${fieldCls} w-24`} dir="ltr" /></label>
              </div>
              <label className="block"><span className={label}>{et.prompt}</span><textarea dir="auto" name="prompt" required minLength={2} maxLength={2000} rows={2} className={fieldCls} /></label>
              <fieldset><legend className={label}>{et.options} — {et.correctHint}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[0, 1, 2, 3, 4, 5].map((k) => (
                    <div key={k} className="flex items-center gap-2">
                      <label className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-[.78rem] font-semibold text-ink-400 hairline has-[:checked]:border-transparent has-[:checked]:bg-emerald has-[:checked]:text-parchment" title={e.result.correctAnswer}>
                        <input type="checkbox" name={`correct_${k}`} className="sr-only" aria-label={`${e.result.correctAnswer} ${String.fromCharCode(65 + k)}`} />{String.fromCharCode(65 + k)}</label>
                      <input dir="auto" name={`option_${k}`} maxLength={300} aria-label={`${et.options} ${String.fromCharCode(65 + k)}`} className={fieldCls} />
                    </div>
                  ))}
                </div>
              </fieldset>
              <label className="block"><span className={label}>{et.explanation}</span><input dir="auto" name="explanation" maxLength={2000} className={fieldCls} /></label>
              <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.88rem] font-medium text-parchment"><Plus className="h-4 w-4" />{et.addQuestion}</button>
            </form>
          </div>

          <aside className="rounded-[22px] bg-parchment p-6 hairline lg:sticky lg:top-24">
            <h2 className="font-display text-[1.4rem] text-ink">{et.results}</h2>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-parchment-100 py-3"><dd className="font-display text-[1.3rem] text-emerald" dir="ltr">{attempts.length}/{group.members.length}</dd><dt className="text-[.7rem] text-ink-400">{et.attemptsCount}</dt></div>
              <div className="rounded-xl bg-parchment-100 py-3"><dd className="font-display text-[1.3rem] text-emerald" dir="ltr">{avg === null ? "—" : `${avg}%`}</dd><dt className="text-[.7rem] text-ink-400">{et.average}</dt></div>
              <div className="rounded-xl bg-parchment-100 py-3"><dd className="font-display text-[1.3rem] text-emerald" dir="ltr">{passRate === null ? "—" : `${passRate}%`}</dd><dt className="text-[.7rem] text-ink-400">{et.passRate}</dt></div>
            </dl>
            <ul className="mt-4">
              {group.members.map((m) => {
                const a = attempts.find((x) => x.learner_id === m.learner_id && x.status !== "in_progress") ?? attempts.find((x) => x.learner_id === m.learner_id);
                return (
                  <li key={m.learner_id} className="flex items-center gap-3 py-2.5 hairline-b last:border-0">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald/[.08] font-display text-emerald">{m.name.slice(0, 1)}</span>
                    <span className="min-w-0 flex-1 truncate text-[.9rem] text-ink">{m.name}</span>
                    {!a ? <span className="text-[.76rem] text-ink-400">{t.teach.grading.status.missing}</span>
                      : a.status === "in_progress" ? <span className="text-[.76rem] text-gold-600">{e.window.open}…</span>
                      : (
                        <Link href={`/${locale}/enseignant/examens/${id}/copie/${a.id}`} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[.78rem] font-medium ${a.status === "submitted" ? "bg-gold text-ink" : a.passed ? "bg-emerald/10 text-emerald" : "bg-[#9B3B2E]/10 text-[#9B3B2E]"}`}>
                          {a.status === "submitted" ? et.grade : <span dir="ltr">{a.score}/{a.max_score}</span>}<ArrowRight className={`h-3 w-3 ${Flip}`} /></Link>
                      )}
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </section>
    </PublicShell>
  );
}
