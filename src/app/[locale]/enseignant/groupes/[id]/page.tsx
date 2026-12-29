import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, MessageSquare, Pin, PinOff, Plus, Send, Trash2 } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate, pick } from "@/lib/l10n";
import { getAttendance, getSessions } from "@/lib/scheduling/queries";
import { attendanceRate } from "@/lib/scheduling/types";
import { addDays, dayOf } from "@/lib/scheduling/time";
import { teacherScope } from "@/lib/teaching/guard";
import { getAnnouncements, getAssignments, getMaterials, getRecitations, getReports, getSubmissions } from "@/lib/teaching/queries";
import { averageOn20, formatBytes, MATERIAL_KINDS } from "@/lib/teaching/types";
import { surahName } from "@/lib/teaching/quran";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Seats } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { AnnouncementCard, KindIcon, SectionTabs, TeachFlash, dueLabel } from "@/components/teaching/ui";
import { FileField } from "@/components/teaching/FileField";
import { getAttempts, getExams } from "@/lib/exams/queries";
import { examWindow } from "@/lib/exams/types";
import { createExam } from "../../actions";
import { createAssignment, createMaterial, deleteAssignment, deleteMaterial, postAnnouncement, toggleMaterial, updateAnnouncement } from "../../actions";

export const dynamic = "force-dynamic";
type Tab = "learners" | "materials" | "homework" | "exams" | "news";
const TABS: Tab[] = ["learners", "materials", "homework", "exams", "news"];

export default async function GroupSpace({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ onglet?: string; ok?: string; err?: string; demo?: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const tab: Tab = TABS.includes(sp.onglet as Tab) ? (sp.onglet as Tab) : "learners";
  const t = getMessages(locale);
  const tt = t.teach;
  const { groups, demo, tz } = await teacherScope(locale, `/${locale}/enseignant/groupes/${id}`);
  const group = groups.find((g) => g.id === id);
  if (!group) notFound();

  const now = new Date();
  const [materials, assignments, announcements, reports, recitations, past] = await Promise.all([
    getMaterials([id]), getAssignments([id]), getAnnouncements([id]), getReports([id]), getRecitations([id]),
    getSessions({ groupId: id, from: new Date(now.getTime() - 90 * 864e5).toISOString(), to: now.toISOString() }),
  ]);
  const exams = await getExams([id]);
  const [subs, att, examAttempts] = await Promise.all([getSubmissions({ assignmentIds: assignments.map((a) => a.id) }), getAttendance(past.list.map((s) => s.id)), getAttempts({ examIds: exams.map((e) => e.id) })]);
  const base = `/${locale}/enseignant/groupes/${id}`;
  const back = `${base}?onglet=${tab}`;
  const hidden = (<><input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={back} /><input type="hidden" name="group" value={id} /></>);
  const isQuran = group.discipline_id === "quran";
  const today = dayOf(now, group.timezone);
  const label = "mb-1 block text-[.76rem] text-ink-400";

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[1240px] px-5 pb-24 pt-12">
        <Link href={`/${locale}/enseignant/groupes`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{tt.groupsTitle}</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-emerald"><Seats format={group.format} /><span className="text-[.85rem] text-gold-600">{t.common.formats[group.format]}{group.level_rank ? ` · ${t.common.levels[group.level_rank - 1]}` : ""}</span></p>
            <h1 className="mt-2 font-display text-[clamp(1.9rem,3.4vw,2.6rem)] leading-tight text-ink">{group.name}</h1>
            <p className="mt-1 text-[.9rem] text-ink-600">{group.schedules.map((s) => `${t.sched.weekdays[s.weekday - 1]} ${s.start_time}`).join(" · ")}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Link href={`/${locale}/messages/nouveau?to=group:${id}`} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.86rem] text-emerald hairline hover:bg-emerald/5"><MessageSquare className="h-4 w-4" />{t.comm.msg.writeGroup}</Link>
            {demo && <SampleNote>{t.sched.demo}</SampleNote>}
          </div>
        </div>

        <div className="mt-8"><SectionTabs base={base} current={tab} items={[
          { key: "learners", label: tt.groupTabs.learners, count: group.members.length },
          { key: "materials", label: tt.groupTabs.materials, count: materials.length },
          { key: "homework", label: tt.groupTabs.homework, count: assignments.length },
          { key: "exams", label: t.exams.teacher.tab, count: exams.length },
          { key: "news", label: tt.groupTabs.news, count: announcements.length },
        ]} /></div>
        <div className="mt-8"><TeachFlash sp={sp} t={t} /></div>

        {/* ─────────── Apprenants ─────────── */}
        {tab === "learners" && (
          <div className="overflow-hidden rounded-[22px] bg-parchment hairline">
            <table className="w-full text-start text-[.9rem]">
              <thead className="bg-parchment-100/70 text-[.76rem] text-ink-400">
                <tr>
                  <th scope="col" className="px-5 py-3 text-start font-medium">{tt.groupTabs.learners}</th>
                  <th scope="col" className="hidden px-3 py-3 text-start font-medium sm:table-cell">{tt.learners.attendance}</th>
                  <th scope="col" className="hidden px-3 py-3 text-start font-medium sm:table-cell">{tt.learners.average}</th>
                  <th scope="col" className="hidden px-3 py-3 text-start font-medium md:table-cell">{isQuran ? tt.learners.lastRecitation : tt.learners.lastReport}</th>
                  <th scope="col" className="px-5 py-3"><span className="sr-only">{tt.learners.follow}</span></th>
                </tr>
              </thead>
              <tbody>
                {group.members.map((m) => {
                  const rate = attendanceRate(att.filter((a) => a.learner_id === m.learner_id));
                  const avg = averageOn20(subs.filter((s) => s.learner_id === m.learner_id).map((s) => ({ score: s.score, max: assignments.find((a) => a.id === s.assignment_id)?.max_score ?? 20 })));
                  const lastR = reports.find((r) => r.learner_id === m.learner_id);
                  const lastRec = recitations.find((r) => r.learner_id === m.learner_id);
                  return (
                    <tr key={m.learner_id} className="hairline-t">
                      <th scope="row" className="px-5 py-3.5 text-start font-normal">
                        <span className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald/[.08] font-display text-emerald">{m.name.slice(0, 1)}</span><span className="text-ink">{m.name}</span></span>
                      </th>
                      <td className="hidden px-3 sm:table-cell">{rate === null ? "—" : <span className={rate >= 80 ? "text-emerald" : "text-gold-600"} dir="ltr">{rate} %</span>}</td>
                      <td className="hidden px-3 sm:table-cell">{avg === null ? "—" : <span dir="ltr">{avg}{tt.learners.on20}</span>}</td>
                      <td className="hidden px-3 text-[.84rem] text-ink-600 md:table-cell">
                        {isQuran
                          ? (lastRec ? <>{surahName(lastRec.surah, locale)} <span dir="ltr">{lastRec.from_ayah}–{lastRec.to_ayah}</span> · {tt.recitation.grades[lastRec.grade]}</> : "—")
                          : (lastR ? formatDate(lastR.created_at, locale, { day: "numeric", month: "short" }) : <span className="text-ink-400">{tt.learners.never}</span>)}
                      </td>
                      <td className="px-5 text-end">
                        <Link href={`${base}/apprenants/${m.learner_id}`} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[.84rem] font-medium text-emerald hairline hover:bg-emerald/5">{tt.learners.follow}<ArrowRight className={`h-3.5 w-3.5 ${Flip}`} /></Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ─────────── Supports ─────────── */}
        {tab === "materials" && (
          <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_.75fr]">
            <ul className="space-y-3">
              {materials.map((m) => (
                <li key={m.id} className={`flex items-start gap-4 rounded-[20px] p-4 hairline ${m.is_published ? "bg-parchment" : "bg-parchment-100/60"}`}>
                  <span className="arch-sm grid h-12 w-11 shrink-0 place-items-center bg-emerald text-gold-300"><KindIcon kind={m.kind} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2"><span className="font-medium text-ink">{m.title}</span>{!m.is_published && <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[.7rem] text-ink-400">{tt.materials.draft}</span>}</p>
                    {m.description && <p dir="auto" className="mt-0.5 text-[.84rem] text-ink-600">{m.description}</p>}
                    <p className="mt-1 text-[.76rem] text-ink-400">{tt.materials.kinds[m.kind]}{m.size_bytes ? <> · <span dir="ltr">{formatBytes(m.size_bytes, locale)}</span></> : null} · {formatDate(m.created_at, locale, { day: "numeric", month: "short" })}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <a href={`/api/course-files/material/${m.id}?locale=${locale}`} target="_blank" rel="noopener" className="rounded-full px-3 py-1.5 text-[.8rem] font-medium text-emerald hairline hover:bg-emerald/5">{tt.materials.open}</a>
                    <form action={toggleMaterial}>{hidden}<input type="hidden" name="material" value={m.id} /><input type="hidden" name="published" value={m.is_published ? "0" : "1"} />
                      <button title={m.is_published ? tt.materials.unpublish : tt.materials.publish} aria-label={m.is_published ? tt.materials.unpublish : tt.materials.publish} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-parchment-100 hover:text-emerald">{m.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></form>
                    <form action={deleteMaterial}>{hidden}<input type="hidden" name="material" value={m.id} />
                      <button title={tt.materials.delete} aria-label={`${tt.materials.delete} — ${m.title}`} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-[#9B3B2E]/10 hover:text-[#9B3B2E]"><Trash2 className="h-4 w-4" /></button></form>
                  </div>
                </li>
              ))}
              {!materials.length && <li className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400">{tt.materials.empty}</li>}
            </ul>
            <form action={createMaterial} className="space-y-3 rounded-[22px] bg-parchment p-6 hairline lg:sticky lg:top-24">
              <h2 className="font-display text-[1.25rem] text-ink">{tt.materials.add}</h2>{hidden}
              <label className="block"><span className={label}>{tt.materials.titleLabel}</span><input name="title" required minLength={2} maxLength={160} className={fieldCls} /></label>
              <label className="block"><span className={label}>{tt.materials.description}</span><textarea name="description" dir="auto" rows={2} maxLength={1000} className={fieldCls} /></label>
              <div><span className={label}>{tt.materials.file}</span>
                <FileField purpose="material" groupId={id} locale={locale} t={tt.upload} /></div>
              <p className="text-center text-[.76rem] text-ink-400">— {tt.materials.or} —</p>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <input name="link" type="url" placeholder={tt.materials.link} aria-label={tt.materials.link} pattern="https://.*" className={fieldCls} dir="ltr" />
                <select name="kind" aria-label={tt.materials.linkKind} defaultValue="link" className={fieldCls}>{MATERIAL_KINDS.map((k) => <option key={k} value={k}>{tt.materials.kinds[k]}</option>)}</select>
              </div>
              <label className="flex items-center gap-2 text-[.88rem] text-ink"><input name="published" type="checkbox" defaultChecked className="h-4 w-4 accent-emerald" />{tt.materials.published}</label>
              <button className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment"><Plus className="h-4 w-4" />{tt.materials.add}</button>
            </form>
          </div>
        )}

        {/* ─────────── Devoirs ─────────── */}
        {tab === "homework" && (
          <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_.75fr]">
            <ul className="space-y-3">
              {assignments.map((a) => {
                const as = subs.filter((s) => s.assignment_id === a.id);
                const late = new Date(a.due_at) < now;
                return (
                  <li key={a.id} className="rounded-[20px] bg-parchment p-5 hairline">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{a.title}</p>
                        <p className={`mt-0.5 text-[.8rem] ${late ? "text-ink-400" : "text-gold-600"}`}>{tt.homework.dueOn} {dueLabel(a.due_at, locale, group.timezone)}{late && ` · ${tt.homework.late}`} · <span dir="ltr">/{a.max_score}</span></p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Link href={`/${locale}/enseignant/devoirs/${a.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-emerald px-4 py-2 text-[.82rem] font-medium text-parchment">{tt.homework.open}<ArrowRight className={`h-3.5 w-3.5 ${Flip}`} /></Link>
                        <form action={deleteAssignment}>{hidden}<input type="hidden" name="assignment" value={a.id} />
                          <button aria-label={`${tt.homework.delete} — ${a.title}`} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-[#9B3B2E]/10 hover:text-[#9B3B2E]"><Trash2 className="h-4 w-4" /></button></form>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex flex-1 gap-1" aria-hidden="true">
                        {group.members.map((m) => {
                          const s = as.find((x) => x.learner_id === m.learner_id);
                          return <i key={m.learner_id} title={m.name} className={`h-2 flex-1 rounded-full ${!s ? "bg-gold/20" : s.status === "graded" ? "bg-emerald" : s.status === "returned" ? "bg-[#9B3B2E]/70" : "bg-gold"}`} />;
                        })}
                      </div>
                      <p className="shrink-0 text-[.78rem] text-ink-600"><span dir="ltr">{as.length}/{group.members.length}</span> {tt.homework.submitted} · <span dir="ltr">{as.filter((s) => s.status === "graded").length}</span> {tt.homework.graded}</p>
                    </div>
                  </li>
                );
              })}
              {!assignments.length && <li className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400">{tt.homework.empty}</li>}
            </ul>
            <form action={createAssignment} className="space-y-3 rounded-[22px] bg-parchment p-6 hairline lg:sticky lg:top-24">
              <h2 className="font-display text-[1.25rem] text-ink">{tt.homework.add}</h2>{hidden}
              <input type="hidden" name="timezone" value={group.timezone} />
              <label className="block"><span className={label}>{tt.homework.titleLabel}</span><input name="title" required minLength={2} maxLength={160} className={fieldCls} /></label>
              <label className="block"><span className={label}>{tt.homework.instructions}</span><textarea name="instructions" dir="auto" rows={4} maxLength={5000} className={fieldCls} /></label>
              <div className="grid grid-cols-2 gap-2">
                <label><span className={label}>{tt.homework.due}</span><input name="due_day" type="date" required min={today} defaultValue={addDays(today, 7)} className={fieldCls} dir="ltr" /></label>
                <label><span className={label}>{tt.homework.dueTime}</span><input name="due_time" type="time" defaultValue="22:00" className={fieldCls} dir="ltr" /></label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label><span className={label}>{tt.homework.maxScore}</span><input name="max_score" type="number" min={1} max={100} step={0.5} defaultValue={20} className={fieldCls} dir="ltr" /></label>
                <label><span className={label}>{tt.homework.attach}</span><select name="material" className={fieldCls}><option value="">{tt.homework.none}</option>{materials.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
              </div>
              <label className="flex items-center gap-2 text-[.88rem] text-ink"><input name="allow_files" type="checkbox" defaultChecked className="h-4 w-4 accent-emerald" />{tt.homework.allowFiles}</label>
              <label className="flex items-center gap-2 text-[.88rem] text-ink"><input name="published" type="checkbox" defaultChecked className="h-4 w-4 accent-emerald" />{tt.homework.published}</label>
              <p className="text-[.74rem] text-ink-400">{t.sched.timezone} {group.timezone}</p>
              <button className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment"><Plus className="h-4 w-4" />{tt.homework.add}</button>
            </form>
          </div>
        )}

        {/* ─────────── Examens ─────────── */}
        {tab === "exams" && (
          <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_.75fr]">
            <ul className="space-y-3">
              {exams.map((e) => {
                const ea = examAttempts.filter((a) => a.exam_id === e.id);
                const graded = ea.filter((a) => a.status === "graded");
                const avg = graded.length ? Math.round(graded.reduce((x, a) => x + (a.percent ?? 0), 0) / graded.length) : null;
                const toGrade = ea.filter((a) => a.status === "submitted").length;
                const w = examWindow(e);
                return (
                  <li key={e.id}>
                    <Link href={`/${locale}/enseignant/examens/${e.id}`} className="block rounded-[20px] bg-parchment p-5 hairline transition-colors hover:bg-parchment-100/60">
                      <div className="flex flex-wrap items-center gap-2 text-[.74rem]">
                        <span className={`rounded-full px-2.5 py-0.5 font-medium ${e.kind === "level" ? "bg-emerald text-parchment" : "bg-gold/[.12] text-gold-600"}`}>{t.exams.kind[e.kind]}</span>
                        <span className={`rounded-full px-2.5 py-0.5 ${e.is_published ? "bg-emerald/10 text-emerald" : "bg-ink/5 text-ink-400"}`}>{e.is_published ? t.exams.window[w] : t.exams.teacher.draft}</span>
                        {toGrade > 0 && <span className="rounded-full bg-gold/[.12] px-2.5 py-0.5 font-medium text-gold-600"><span dir="ltr">{toGrade}</span> {t.exams.teacher.toGrade}</span>}
                      </div>
                      <p className="mt-2 font-medium text-ink">{e.title}</p>
                      <p className="mt-1 text-[.8rem] text-ink-600">{dueLabel(e.opens_at, locale, group.timezone)} → {dueLabel(e.closes_at, locale, group.timezone)} · <span dir="ltr">{e.duration_min}</span> {t.exams.minutes}</p>
                      <p className="mt-3 flex flex-wrap gap-4 text-[.8rem] text-ink-600">
                        <span><span dir="ltr">{e.question_count}</span> {t.exams.questions} · <span dir="ltr">{e.total_points}</span> {t.exams.points}</span>
                        <span><span dir="ltr">{ea.length}/{group.members.length}</span> {t.exams.teacher.attemptsCount}</span>
                        {avg !== null && <span>{t.exams.teacher.average} <span dir="ltr">{avg} %</span></span>}
                      </p>
                    </Link>
                  </li>
                );
              })}
              {!exams.length && <li className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400">{t.exams.none}</li>}
            </ul>
            <form action={createExam} className="space-y-3 rounded-[22px] bg-parchment p-6 hairline lg:sticky lg:top-24">
              <h2 className="font-display text-[1.25rem] text-ink">{t.exams.teacher.create}</h2>{hidden}
              <input type="hidden" name="timezone" value={group.timezone} />
              <label className="block"><span className={label}>{t.exams.teacher.titleLabel}</span><input name="title" required minLength={2} maxLength={160} className={fieldCls} /></label>
              <label className="block"><span className={label}>{t.exams.teacher.description}</span><textarea dir="auto" name="description" rows={2} maxLength={3000} className={fieldCls} /></label>
              <label className="block"><span className={label}>{t.exams.teacher.kindLabel}</span>
                <select name="kind" className={fieldCls}><option value="quiz">{t.exams.kind.quiz}</option><option value="level">{t.exams.kind.level}</option></select></label>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <label><span className={label}>{t.exams.teacher.opensDay}</span><input name="opens_day" type="date" required defaultValue={today} className={fieldCls} dir="ltr" /></label>
                <label><span className={label}>{t.exams.teacher.time}</span><input name="opens_time" type="time" defaultValue="08:00" className={fieldCls} dir="ltr" /></label>
                <label><span className={label}>{t.exams.teacher.closesDay}</span><input name="closes_day" type="date" required defaultValue={addDays(today, 7)} className={fieldCls} dir="ltr" /></label>
                <label><span className={label}>{t.exams.teacher.time}</span><input name="closes_time" type="time" defaultValue="22:00" className={fieldCls} dir="ltr" /></label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label><span className={label}>{t.exams.teacher.duration}</span><input name="duration" type="number" min={5} max={240} defaultValue={30} className={fieldCls} dir="ltr" /></label>
                <label><span className={label}>{t.exams.teacher.passMark}</span><input name="pass_mark" type="number" min={1} max={100} defaultValue={60} className={fieldCls} dir="ltr" /></label>
                <label><span className={label}>{t.exams.teacher.maxAttempts}</span><input name="max_attempts" type="number" min={1} max={5} defaultValue={1} className={fieldCls} dir="ltr" /></label>
              </div>
              <label className="flex items-center gap-2 text-[.86rem] text-ink"><input name="show_correction" type="checkbox" defaultChecked className="h-4 w-4 accent-emerald" />{t.exams.teacher.showCorrection}</label>
              <p className="text-[.74rem] text-ink-400">{t.sched.timezone} {group.timezone}</p>
              <button className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment"><Plus className="h-4 w-4" />{t.exams.teacher.create}</button>
            </form>
          </div>
        )}

        {/* ─────────── Annonces ─────────── */}
        {tab === "news" && (
          <div className="mx-auto max-w-[760px] space-y-4">
            <form action={postAnnouncement} className="rounded-[22px] bg-parchment p-5 hairline">{hidden}
              <label className="sr-only" htmlFor="ann-body">{tt.news.placeholder}</label>
              <textarea id="ann-body" dir="auto" name="body" required minLength={2} maxLength={2000} rows={3} placeholder={tt.news.placeholder} className={fieldCls} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-[.86rem] text-ink-600"><input name="pinned" type="checkbox" className="h-4 w-4 accent-emerald" />{tt.news.pinned}</label>
                <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.88rem] font-medium text-parchment"><Send className="h-4 w-4 rtl:-scale-x-100" />{tt.news.post}</button>
              </div>
            </form>
            {announcements.map((a) => (
              <AnnouncementCard key={a.id} a={a} locale={locale} t={t} author={a.author_name ?? group.teacher_name}>
                <form action={updateAnnouncement}>{hidden}<input type="hidden" name="announcement" value={a.id} /><input type="hidden" name="pinned" value={a.pinned ? "0" : "1"} />
                  <button aria-label={a.pinned ? tt.news.unpin : tt.news.pin} title={a.pinned ? tt.news.unpin : tt.news.pin} className="grid h-7 w-7 place-items-center rounded-full hover:bg-parchment-100 hover:text-emerald">{a.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}</button></form>
                <form action={updateAnnouncement}>{hidden}<input type="hidden" name="announcement" value={a.id} /><input type="hidden" name="op" value="delete" />
                  <button aria-label={tt.news.delete} title={tt.news.delete} className="grid h-7 w-7 place-items-center rounded-full hover:bg-[#9B3B2E]/10 hover:text-[#9B3B2E]"><Trash2 className="h-3.5 w-3.5" /></button></form>
              </AnnouncementCard>
            ))}
            {!announcements.length && <p className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400">{tt.news.empty}</p>}
          </div>
        )}
      </section>
    </PublicShell>
  );
}
