import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageSquare, Plus, Trash2 } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate } from "@/lib/l10n";
import { getAttendance, getSessions } from "@/lib/scheduling/queries";
import { attendanceRate } from "@/lib/scheduling/types";
import { teacherScope } from "@/lib/teaching/guard";
import { getAssignments, getRecitations, getReports, getSubmissions } from "@/lib/teaching/queries";
import { GRADE_TONE, SKILLS, averageOn20 } from "@/lib/teaching/types";
import { SURAHS, surahName } from "@/lib/teaching/quran";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { ReportCard, RecitationProgress } from "@/components/teaching/Progress";
import { StatusPill, TeachFlash } from "@/components/teaching/ui";
import { addRecitation, deleteRecitation, issueCertificate, saveReport } from "../../../../actions";
import { getCertificates } from "@/lib/exams/queries";
import { Award } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LearnerFollowUp({ params, searchParams }: {
  params: Promise<{ locale: string; id: string; learner: string }>; searchParams: Promise<{ ok?: string; err?: string; demo?: string }>;
}) {
  const { locale, id, learner } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const tt = t.teach;
  const { groups, demo } = await teacherScope(locale, `/${locale}/enseignant/groupes/${id}/apprenants/${learner}`);
  const group = groups.find((g) => g.id === id);
  const member = group?.members.find((m) => m.learner_id === learner);
  if (!group || !member) notFound();

  const now = new Date();
  const [reports, recitations, assignments, past] = await Promise.all([
    getReports([id], learner), getRecitations([id], learner), getAssignments([id]),
    getSessions({ groupId: id, from: new Date(now.getTime() - 90 * 864e5).toISOString(), to: now.toISOString() }),
  ]);
  const [subs, att] = await Promise.all([
    getSubmissions({ assignmentIds: assignments.map((a) => a.id), learnerId: learner }),
    getAttendance(past.list.map((s) => s.id)).then((r) => r.filter((a) => a.learner_id === learner)),
  ]);
  const certs = (await getCertificates({ groupIds: [id] })).filter((c) => c.learner_id === learner);
  const rate = attendanceRate(att);
  const avg = averageOn20(subs.map((s) => ({ score: s.score, max: assignments.find((a) => a.id === s.assignment_id)?.max_score ?? 20 })));
  const back = `/${locale}/enseignant/groupes/${id}/apprenants/${learner}`;
  const hidden = (<><input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={back} /><input type="hidden" name="group" value={id} /><input type="hidden" name="learner" value={learner} /></>);
  const isQuran = group.discipline_id === "quran";
  const label = "mb-1 block text-[.76rem] text-ink-400";

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[1240px] px-5 pb-24 pt-12">
        <Link href={`/${locale}/enseignant/groupes/${id}`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{group.name}</Link>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <span className="arch grid h-20 w-[68px] place-items-center bg-emerald font-display text-[1.8rem] text-gold-300">{member.name.slice(0, 1)}</span>
          <div className="flex-1">
            <Kicker>{tt.learners.follow}</Kicker>
            <h1 className="font-display text-[clamp(1.9rem,3.4vw,2.6rem)] leading-tight text-ink">{member.name}</h1>
            <Link href={`/${locale}/messages/nouveau?to=user:${learner}`} className="mt-2 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[.84rem] text-emerald hairline hover:bg-emerald/5"><MessageSquare className="h-4 w-4" />{t.comm.msg.writeLearner}</Link>
          </div>
          <dl className="flex gap-3">
            {[[rate === null ? "—" : `${rate} %`, tt.learners.attendance], [avg === null ? "—" : `${avg}${tt.learners.on20}`, tt.learners.average], [`${subs.length}/${assignments.length}`, tt.homework.submitted]].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-parchment px-4 py-3 text-center hairline"><dd className="font-display text-[1.4rem] text-emerald" dir="ltr">{v}</dd><dt className="text-[.74rem] text-ink-400">{l}</dt></div>
            ))}
          </dl>
        </div>
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
        <div className="mt-8"><TeachFlash sp={sp} t={t} /></div>

        <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <div className="space-y-6">
            {/* Récitation (Coran) */}
            {isQuran && (
              <section className="rounded-[22px] bg-parchment p-6 hairline">
                <h2 className="font-display text-[1.35rem] text-ink">{tt.recitation.title}</h2>
                <div className="mt-4"><RecitationProgress logs={recitations} locale={locale} t={t} /></div>
                <form action={addRecitation} className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-parchment-100/70 p-4 sm:grid-cols-6">{hidden}
                  <label className="col-span-2 sm:col-span-2"><span className={label}>{tt.recitation.surah}</span>
                    <select name="surah" defaultValue={recitations[0]?.surah ?? 67} className={fieldCls}>{SURAHS.map((_, i) => <option key={i} value={i + 1}>{surahName(i + 1, locale)} ({SURAHS[i][2]})</option>)}</select></label>
                  <label className="sm:col-span-1"><span className={label}>{tt.recitation.from}</span><input name="from" type="number" min={1} max={286} required defaultValue={recitations[0] ? recitations[0].to_ayah + 1 : 1} className={fieldCls} dir="ltr" /></label>
                  <label className="sm:col-span-1"><span className={label}>{tt.recitation.to}</span><input name="to" type="number" min={1} max={286} required defaultValue={recitations[0] ? recitations[0].to_ayah + 5 : 5} className={fieldCls} dir="ltr" /></label>
                  <label className="col-span-2 sm:col-span-2"><span className={label}>{tt.recitation.kind}</span>
                    <select name="kind" className={fieldCls}>{(["memorization", "revision", "reading"] as const).map((k) => <option key={k} value={k}>{tt.recitation.kinds[k]}</option>)}</select></label>
                  <fieldset className="col-span-2 sm:col-span-6"><legend className={label}>{tt.recitation.grade}</legend>
                    <div className="flex flex-wrap gap-2">{(["excellent", "good", "review"] as const).map((g, i) => (
                      <label key={g} className="cursor-pointer rounded-full px-3.5 py-1.5 text-[.82rem] text-ink-600 hairline has-[:checked]:border-transparent has-[:checked]:bg-emerald has-[:checked]:text-parchment">
                        <input type="radio" name="grade" value={g} defaultChecked={i === 1} className="sr-only" />{tt.recitation.grades[g]}</label>))}</div>
                  </fieldset>
                  <label className="col-span-2 sm:col-span-5"><span className="sr-only">{tt.recitation.note}</span><input name="note" maxLength={500} placeholder={tt.recitation.note} className={fieldCls} /></label>
                  <button className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-emerald px-4 py-2.5 text-[.86rem] font-medium text-parchment sm:col-span-1"><Plus className="h-4 w-4" />{tt.recitation.add}</button>
                </form>
                <ul className="mt-4">
                  {recitations.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 py-2.5 hairline-b last:border-0">
                      <span className={`rounded-full px-2.5 py-0.5 text-[.72rem] font-medium ${GRADE_TONE[r.grade]}`}>{tt.recitation.grades[r.grade]}</span>
                      <span className="min-w-0 flex-1"><span className="block text-[.9rem] text-ink">{surahName(r.surah, locale)} · <span dir="ltr">{r.from_ayah}–{r.to_ayah}</span> <span className="text-ink-400">({tt.recitation.kinds[r.kind]})</span></span>
                        {r.note && <span dir="auto" className="text-[.78rem] text-ink-600">{r.note}</span>}</span>
                      <time className="text-[.76rem] text-ink-400" dateTime={r.created_at}>{formatDate(r.created_at, locale, { day: "numeric", month: "short" })}</time>
                      <form action={deleteRecitation}>{hidden}<input type="hidden" name="recitation" value={r.id} /><button aria-label={tt.recitation.delete} className="grid h-7 w-7 place-items-center rounded-full text-ink-400 hover:text-[#9B3B2E]"><Trash2 className="h-3.5 w-3.5" /></button></form>
                    </li>
                  ))}
                  {!recitations.length && <li className="py-4 text-center text-[.88rem] text-ink-400">{tt.recitation.empty}</li>}
                </ul>
              </section>
            )}

            {/* Bilans */}
            <section className="rounded-[22px] bg-parchment p-6 hairline">
              <h2 className="font-display text-[1.35rem] text-ink">{tt.report.history}</h2>
              <div className="mt-4 space-y-4">
                {reports.map((r) => <ReportCard key={r.id} r={r} locale={locale} t={t} author={r.author_name ?? group.teacher_name} />)}
                {!reports.length && <p className="py-4 text-center text-[.88rem] text-ink-400">{tt.report.empty}</p>}
              </div>
            </section>

            {/* Copies */}
            <section className="rounded-[22px] bg-parchment p-6 hairline">
              <h2 className="font-display text-[1.35rem] text-ink">{tt.groupTabs.homework}</h2>
              <ul className="mt-3">
                {assignments.map((a) => {
                  const s = subs.find((x) => x.assignment_id === a.id);
                  return (
                    <li key={a.id} className="flex items-center gap-3 py-2.5 hairline-b last:border-0">
                      <Link href={`/${locale}/enseignant/devoirs/${a.id}#${learner}`} className="ink-link min-w-0 flex-1 truncate text-[.9rem] text-ink">{a.title}</Link>
                      {s?.score != null && <span className="text-[.86rem] text-emerald" dir="ltr">{s.score}/{a.max_score}</span>}
                      <StatusPill status={s?.status ?? "missing"} t={t} />
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Attestations */}
            <section className="rounded-[22px] bg-parchment p-6 hairline">
              <h2 className="flex items-center gap-2 font-display text-[1.35rem] text-ink"><Award className="h-5 w-5 text-gold-600" />{t.certs.issueTitle}</h2>
              <ul className="mt-3">
                {certs.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 py-2.5 hairline-b last:border-0">
                    <span className="flex-1 text-[.9rem] text-ink">{t.certs.kind[c.kind]}{c.mention ? ` · ${t.certs.mention[c.mention]}` : ""}</span>
                    <span className="text-[.78rem] text-ink-400" dir="ltr">{c.serial}</span>
                    <a href={`/api/certificates/${c.id}/pdf?locale=${locale}`} target="_blank" rel="noopener" className="ink-link text-[.82rem] text-emerald">PDF</a>
                  </li>
                ))}
              </ul>
              <form action={issueCertificate} className="mt-4 grid gap-2 rounded-2xl bg-parchment-100/70 p-4 sm:grid-cols-[auto_1fr_auto]">{hidden}
                <select name="kind" aria-label={t.exams.teacher.kindLabel} className={fieldCls}><option value="course">{t.certs.kind.course}</option><option value="participation">{t.certs.kind.participation}</option></select>
                <input dir="auto" name="note" maxLength={300} placeholder={t.certs.note} aria-label={t.certs.note} className={fieldCls} />
                <button className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.86rem] font-medium text-parchment"><Award className="h-4 w-4" />{t.certs.issue}</button>
              </form>
              <p className="mt-2 text-[.76rem] text-ink-400">{t.certs.issueLead}</p>
            </section>
          </div>

          {/* Nouveau bilan */}
          <form action={saveReport} className="space-y-4 rounded-[22px] bg-parchment p-6 hairline lg:sticky lg:top-24">{hidden}
            <h2 className="font-display text-[1.35rem] text-ink">{tt.report.title}</h2>
            <fieldset><legend className={label}>{tt.report.skillsTitle}</legend>
              <div className="space-y-2">
                {SKILLS[group.discipline_id].map((k) => (
                  <div key={k} className="flex items-center justify-between gap-3">
                    <span className="text-[.88rem] text-ink" id={`sk-${k}`}>{tt.skills[k as keyof typeof tt.skills]}</span>
                    <div role="radiogroup" aria-labelledby={`sk-${k}`} className="flex gap-1" dir="ltr">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <label key={n} className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[.8rem] text-ink-600 hairline has-[:checked]:border-transparent has-[:checked]:bg-emerald has-[:checked]:text-parchment has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold">
                          <input type="radio" name={`skill_${k}`} value={n} defaultChecked={n === 3} className="sr-only" />{n}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
            <label className="block"><span className={label}>{tt.report.strengths}</span><textarea name="strengths" dir="auto" rows={2} maxLength={2000} className={fieldCls} /></label>
            <label className="block"><span className={label}>{tt.report.to_improve}</span><textarea name="to_improve" dir="auto" rows={2} maxLength={2000} className={fieldCls} /></label>
            <label className="block"><span className={label}>{tt.report.next_goals}</span><textarea name="next_goals" dir="auto" rows={2} maxLength={2000} className={fieldCls} /></label>
            <label className="block"><span className={label}>{tt.report.advice}</span>
              <select name="advice" className={fieldCls}>{(["continue", "advance", "consolidate"] as const).map((k) => <option key={k} value={k}>{tt.report.adviceOpts[k]}</option>)}</select></label>
            <label className="flex items-center gap-2 text-[.88rem] text-ink"><input name="shared" type="checkbox" defaultChecked className="h-4 w-4 accent-emerald" />{tt.report.shared}</label>
            <button className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment">{tt.report.save}</button>
          </form>
        </div>
      </section>
    </PublicShell>
  );
}
