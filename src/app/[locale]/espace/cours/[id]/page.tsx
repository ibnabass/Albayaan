import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText, Lock, MessageSquare, RotateCcw, Send } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate } from "@/lib/l10n";
import { getAttendance, getSessions } from "@/lib/scheduling/queries";
import { attendanceRate } from "@/lib/scheduling/types";
import { learnerScope } from "@/lib/teaching/guard";
import { getAnnouncements, getAssignments, getMaterials, getRecitations, getReports, getSubmissions } from "@/lib/teaching/queries";
import { averageOn20, formatBytes } from "@/lib/teaching/types";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Seats } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { AnnouncementCard, KindIcon, SectionTabs, StatusPill, TeachFlash, dueLabel } from "@/components/teaching/ui";
import { RecitationProgress, ReportCard } from "@/components/teaching/Progress";
import { FileField } from "@/components/teaching/FileField";
import { submitAssignment } from "../../actions";

export const dynamic = "force-dynamic";
type Tab = "homework" | "materials" | "news" | "progress";
const TABS: Tab[] = ["homework", "materials", "news", "progress"];

export default async function CourseSpace({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ onglet?: string; ok?: string; err?: string; demo?: string; sent?: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const tab: Tab = TABS.includes(sp.onglet as Tab) ? (sp.onglet as Tab) : "homework";
  const t = getMessages(locale);
  const tt = t.teach, tl = tt.learner;
  const { groups, demo, me, tz } = await learnerScope(locale, `/${locale}/espace/cours/${id}`);
  const group = groups.find((g) => g.id === id);
  if (!group) notFound();

  const now = new Date();
  const [materials, assignments, news, reports, recitations, past] = await Promise.all([
    getMaterials([id], { publishedOnly: true }), getAssignments([id], { publishedOnly: true }), getAnnouncements([id]),
    getReports([id], me).then((r) => r.filter((x) => x.shared)), getRecitations([id], me),
    getSessions({ groupId: id, from: new Date(now.getTime() - 90 * 864e5).toISOString(), to: now.toISOString() }),
  ]);
  const [subs, att] = await Promise.all([
    getSubmissions({ assignmentIds: assignments.map((a) => a.id), learnerId: me }),
    getAttendance(past.list.map((s) => s.id)).then((r) => r.filter((a) => a.learner_id === me)),
  ]);
  const base = `/${locale}/espace/cours/${id}`;
  const avg = averageOn20(subs.map((s) => ({ score: s.score, max: assignments.find((a) => a.id === s.assignment_id)?.max_score ?? 20 })));
  const rate = attendanceRate(att);

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[1100px] px-5 pb-24 pt-12">
        <Link href={`/${locale}/espace/cours`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{tl.title}</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-emerald"><Seats format={group.format} /></p>
            <h1 className="mt-3 font-display text-[clamp(1.9rem,3.4vw,2.6rem)] leading-tight text-ink">{group.name}</h1>
            <p className="mt-1 text-[.9rem] text-ink-600">{tl.teacher} : {group.teacher_name}</p>
            {group.teacher_id && <Link href={`/${locale}/messages/nouveau?to=user:${group.teacher_id}`} className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.86rem] text-emerald hairline hover:bg-emerald/5"><MessageSquare className="h-4 w-4" />{t.comm.msg.writeTeacher}</Link>}
          </div>
          {demo && <SampleNote>{t.sched.demo}</SampleNote>}
        </div>
        <div className="mt-8"><SectionTabs base={base} current={tab} items={[
          { key: "homework", label: tl.tabs.homework, count: assignments.length },
          { key: "materials", label: tl.tabs.materials, count: materials.length },
          { key: "news", label: tl.tabs.news, count: news.length },
          { key: "progress", label: tl.tabs.progress },
        ]} /></div>
        <div className="mt-8"><TeachFlash sp={sp} t={t} /></div>

        {tab === "homework" && (
          <ul className="space-y-5">
            {assignments.map((a) => {
              const s = subs.find((x) => x.assignment_id === a.id);
              const open = new Date(a.due_at).getTime() + 7 * 864e5 > now.getTime() && s?.status !== "graded";
              const late = new Date(a.due_at) < now;
              const material = materials.find((m) => m.id === a.material_id);
              return (
                <li key={a.id} id={a.id} className="scroll-mt-28 rounded-[22px] bg-parchment p-6 hairline">
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[1.3rem] text-ink">{a.title}</h2>
                      <p className={`mt-0.5 text-[.84rem] ${late ? "text-ink-400" : "text-gold-600"}`}>{tt.homework.dueOn} {dueLabel(a.due_at, locale, tz)}{late && !s && ` · ${tt.homework.late}`}</p>
                    </div>
                    <StatusPill status={s?.status ?? "missing"} t={t} />
                  </header>
                  {a.instructions && <p dir="auto" className="mt-3 whitespace-pre-line text-[.95rem] leading-relaxed text-ink">{a.instructions}</p>}
                  {material && <a href={`/api/course-files/material/${material.id}?locale=${locale}`} target="_blank" rel="noopener" className="ink-link mt-3 inline-flex items-center gap-2 text-[.88rem] text-emerald"><KindIcon kind={material.kind} className="h-4 w-4" />{material.title}</a>}

                  {s?.status === "graded" && (
                    <div className="mt-5 flex flex-wrap items-start gap-5 rounded-2xl bg-emerald/[.05] p-5">
                      <p className="font-display text-[2.2rem] leading-none text-emerald" dir="ltr">{s.score}<span className="text-[1rem] text-ink-400">/{a.max_score}</span></p>
                      <div className="min-w-[200px] flex-1"><p className="flex items-center gap-1.5 text-[.78rem] text-ink-400"><Lock className="h-3.5 w-3.5" />{tl.locked}</p>
                        {s.feedback && <p dir="auto" className="mt-1 text-[.92rem] leading-relaxed text-ink"><span className="font-medium text-emerald">{tl.feedback} · </span><bdi>{s.feedback}</bdi></p>}</div>
                    </div>
                  )}
                  {s?.status === "returned" && (
                    <p className="mt-5 flex items-start gap-2 rounded-2xl bg-[#9B3B2E]/[.06] p-4 text-[.9rem] text-[#9B3B2E]"><RotateCcw className="mt-0.5 h-4 w-4 shrink-0" /><span>{tl.returned}{s.feedback && <><br /><span dir="auto" className="text-ink">{s.feedback}</span></>}</span></p>
                  )}
                  {open && (
                    <form action={submitAssignment} className="mt-5 space-y-3">
                      <input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={`${base}?onglet=homework`} /><input type="hidden" name="assignment" value={a.id} />
                      <label className="block"><span className="mb-1 block text-[.78rem] text-ink-400">{tl.yourAnswer}</span>
                        <textarea name="body" dir="auto" rows={4} maxLength={10000} defaultValue={s?.body ?? ""} className={fieldCls} /></label>
                      {s?.has_file && <a href={`/api/course-files/submission/${s.id}?locale=${locale}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 text-[.84rem] text-emerald ink-link"><FileText className="h-4 w-4" />{tl.yourFile} : {s.file_name}</a>}
                      {a.allow_files && <FileField purpose="submission" assignmentId={a.id} locale={locale} t={tt.upload} />}
                      <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 text-[.9rem] font-medium text-parchment"><Send className="h-4 w-4 rtl:-scale-x-100" />{s ? tl.resend : tl.send}</button>
                    </form>
                  )}
                  {!open && !s && <p className="mt-4 text-[.86rem] text-ink-400">{tt.homework.closed}</p>}
                </li>
              );
            })}
            {!assignments.length && <li className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400">{tt.homework.empty}</li>}
          </ul>
        )}

        {tab === "materials" && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {materials.map((m) => (
              <li key={m.id}>
                <a href={`/api/course-files/material/${m.id}?locale=${locale}`} target="_blank" rel="noopener" className="group flex h-full items-start gap-4 rounded-[20px] bg-parchment p-4 hairline transition-colors hover:bg-parchment-100">
                  <span className="arch-sm grid h-12 w-11 shrink-0 place-items-center bg-emerald text-gold-300"><KindIcon kind={m.kind} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-ink group-hover:text-emerald">{m.title}</span>
                    {m.description && <span dir="auto" className="mt-0.5 block text-[.84rem] text-ink-600">{m.description}</span>}
                    <span className="mt-1 block text-[.76rem] text-ink-400">{tt.materials.kinds[m.kind]}{m.size_bytes ? <> · <span dir="ltr">{formatBytes(m.size_bytes, locale)}</span></> : null} · {formatDate(m.created_at, locale, { day: "numeric", month: "short" })}</span>
                  </span>
                  <Download className="mt-1 h-4 w-4 shrink-0 text-ink-400 group-hover:text-emerald" />
                </a>
              </li>
            ))}
            {!materials.length && <li className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400 sm:col-span-2">{tt.materials.empty}</li>}
          </ul>
        )}

        {tab === "news" && (
          <div className="mx-auto max-w-[760px] space-y-4">
            {news.map((a) => <AnnouncementCard key={a.id} a={a} locale={locale} t={t} author={a.author_name ?? group.teacher_name} />)}
            {!news.length && <p className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400">{tt.news.empty}</p>}
          </div>
        )}

        {tab === "progress" && (
          <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_.9fr]">
            <div className="space-y-4">
              <h2 className="font-display text-[1.4rem] text-ink">{tt.report.history}</h2>
              {reports.map((r) => <ReportCard key={r.id} r={r} locale={locale} t={t} author={r.author_name ?? group.teacher_name} />)}
              {!reports.length && <p className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400">{tt.report.empty}</p>}
            </div>
            <div className="space-y-6">
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-[20px] bg-parchment p-5 hairline"><dd className="font-display text-[2rem] leading-none text-emerald" dir="ltr">{rate === null ? "—" : `${rate} %`}</dd><dt className="mt-2 text-[.82rem] text-ink-600">{tt.learners.attendance}</dt></div>
                <div className="rounded-[20px] bg-parchment p-5 hairline"><dd className="font-display text-[2rem] leading-none text-emerald" dir="ltr">{avg === null ? "—" : `${avg}${tt.learners.on20}`}</dd><dt className="mt-2 text-[.82rem] text-ink-600">{tt.learners.average}</dt></div>
              </dl>
              {group.discipline_id === "quran" && (
                <section className="rounded-[22px] bg-parchment p-6 hairline"><h2 className="mb-4 font-display text-[1.25rem] text-ink">{tt.recitation.title}</h2><RecitationProgress logs={recitations} locale={locale} t={t} /></section>
              )}
              <section className="rounded-[22px] bg-parchment p-6 hairline">
                <h2 className="font-display text-[1.25rem] text-ink">{tl.grades}</h2>
                <ul className="mt-3">
                  {assignments.map((a) => {
                    const s = subs.find((x) => x.assignment_id === a.id);
                    return (
                      <li key={a.id} className="flex items-center gap-3 py-2.5 hairline-b last:border-0">
                        <Link href={`${base}?onglet=homework#${a.id}`} className="ink-link min-w-0 flex-1 truncate text-[.9rem] text-ink">{a.title}</Link>
                        {s?.score != null ? <span className="text-emerald" dir="ltr">{s.score}/{a.max_score}</span> : <StatusPill status={s?.status ?? "missing"} t={t} />}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </div>
        )}
      </section>
    </PublicShell>
  );
}
