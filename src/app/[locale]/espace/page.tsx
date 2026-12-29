import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Award, BookOpen, CalendarClock, ClipboardList, GraduationCap, Megaphone, Pin } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate, formatTime } from "@/lib/l10n";
import { getAttendance, getSessions } from "@/lib/scheduling/queries";
import { attendanceRate } from "@/lib/scheduling/types";
import { learnerScope } from "@/lib/teaching/guard";
import { getAnnouncements, getAssignments, getRecitations, getSubmissions } from "@/lib/teaching/queries";
import { averageOn20 } from "@/lib/teaching/types";
import { getAttempts, getCertificates, getExams } from "@/lib/exams/queries";
import { examWindow } from "@/lib/exams/types";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker, Seats } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { Countdown } from "@/components/ui/client";
import { SpaceTabs } from "@/components/scheduling/ui";
import { JoinButton } from "@/components/scheduling/SessionActions";
import { dueLabel } from "@/components/teaching/ui";
import { InstallBanner } from "@/components/app/InstallCard";
import { memorizedBySurah } from "@/components/teaching/Progress";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").dash.title, robots: { index: false } };
}

export default async function Dashboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const d = t.dash;
  const { user, demo, me, groups, tz } = await learnerScope(locale, `/${locale}/espace`);
  const gids = groups.map((g) => g.id);
  const now = new Date();
  const [upcoming, past, assignments, exams, news, recitations, certs] = await Promise.all([
    getSessions({ from: new Date(now.getTime() - 60 * 60000).toISOString(), to: new Date(now.getTime() + 21 * 864e5).toISOString(), groupIds: gids }),
    getSessions({ from: new Date(now.getTime() - 90 * 864e5).toISOString(), to: now.toISOString(), groupIds: gids }),
    getAssignments(gids, { publishedOnly: true }), getExams(gids, { publishedOnly: true }), getAnnouncements(gids),
    getRecitations(gids, me), getCertificates({ learnerId: me }),
  ]);
  const [subs, attempts, att] = await Promise.all([
    getSubmissions({ assignmentIds: assignments.map((a) => a.id), learnerId: me }),
    getAttempts({ examIds: exams.map((e) => e.id), learnerId: me }),
    getAttendance(past.list.map((s) => s.id)).then((r) => r.filter((a) => a.learner_id === me)),
  ]);
  const next = upcoming.list.find((s) => s.status !== "cancelled" && new Date(s.ends_at) > now);
  const groupName = (id: string) => groups.find((g) => g.id === id)?.name ?? "";

  // À faire : devoirs non rendus (ou à reprendre) encore ouverts + examens ouverts sans tentative restante utilisée
  const todo = [
    ...assignments.filter((a) => new Date(a.due_at).getTime() + 7 * 864e5 > now.getTime() && !subs.some((s) => s.assignment_id === a.id && s.status !== "returned"))
      .map((a) => ({ key: a.id, kind: "homework" as const, title: a.title, group: groupName(a.group_id), due: a.due_at, href: `/${locale}/espace/cours/${a.group_id}?onglet=homework#${a.id}` })),
    ...exams.filter((e) => examWindow(e) !== "closed" && attempts.filter((x) => x.exam_id === e.id).length < e.max_attempts && !attempts.some((x) => x.exam_id === e.id && x.status !== "in_progress"))
      .map((e) => ({ key: e.id, kind: "exam" as const, title: e.title, group: groupName(e.group_id), due: examWindow(e) === "upcoming" ? e.opens_at : e.closes_at, href: `/${locale}/espace/examens` })),
  ].sort((a, b) => a.due.localeCompare(b.due));

  const grades = [
    ...subs.filter((s) => s.status === "graded" && s.score !== null).map((s) => {
      const a = assignments.find((x) => x.id === s.assignment_id)!;
      return { key: s.id, title: a.title, group: groupName(a.group_id), score: `${s.score}/${a.max_score}`, on20: (s.score! / a.max_score) * 20, date: s.graded_at ?? s.submitted_at };
    }),
    ...attempts.filter((x) => x.status === "graded" && x.score !== null).map((x) => {
      const e = exams.find((y) => y.id === x.exam_id)!;
      return { key: x.id, title: e.title, group: groupName(e.group_id), score: `${x.score}/${x.max_score}`, on20: (x.score! / x.max_score) * 20, date: x.submitted_at ?? x.started_at };
    }),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  const firstName = (user?.fullName ?? "Fatou Sow").split(" ")[0];

  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden">
        <span className="zellige-light pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-[1240px] px-5 pb-8 pt-14">
          <Kicker>{t.learnerSchedule.kicker}</Kicker>
          <h1 className="font-display text-[clamp(2.2rem,4.6vw,3.4rem)] leading-tight text-ink">{d.greeting} {firstName}</h1>
          <p className="mt-2 max-w-[60ch] text-[1.05rem] text-ink-600">{d.lead}</p>
          <SpaceTabs locale={locale} t={t} current="dashboard" />
          {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-5"><InstallBanner labels={t.app.install} href={`/${locale}/application#installer`} /></div>
      <section className="mx-auto grid max-w-[1240px] gap-6 px-5 lg:grid-cols-[1.05fr_.95fr]">
        {/* Prochain cours */}
        <article className="relative overflow-hidden rounded-[28px] bg-emerald p-7 text-parchment shadow-leaf">
          <span className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
          <p className="relative flex items-center gap-2 text-[.84rem] text-gold-300"><CalendarClock className="h-4 w-4" />{d.next}</p>
          {next ? (
            <div className="relative">
              <p className="mt-3 flex items-center gap-3 text-gold-300"><Seats format={next.format} /></p>
              <h2 className="mt-2 font-display text-[clamp(1.6rem,2.8vw,2.1rem)] leading-tight">{next.group_name}</h2>
              {next.topic && <p dir="auto" className="mt-1 text-parchment/80">{next.topic}</p>}
              <p className="mt-3 text-[.95rem] text-parchment/90">{formatDate(next.starts_at, locale, { weekday: "long", day: "numeric", month: "long", timeZone: tz })} · <span dir="ltr">{formatTime(next.starts_at, locale, tz)}–{formatTime(next.ends_at, locale, tz)}</span></p>
              <div className="mt-5 max-w-[360px]"><Countdown target={next.starts_at} units={t.common.units} dark compact /></div>
              <div className="mt-5 max-w-[260px]"><JoinButton sessionId={next.id} startsAt={next.starts_at} endsAt={next.ends_at} label={t.sched.join} soon={t.sched.joinSoon} locale={locale} /></div>
            </div>
          ) : <p className="relative mt-4 text-parchment/80">{d.noNext}</p>}
          <Link href={`/${locale}/espace/emploi-du-temps`} className="relative mt-6 inline-flex items-center gap-2 text-[.88rem] text-gold-300 hover:text-gold">{t.learnerSchedule.tabs.schedule}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
        </article>

        {/* À faire */}
        <article className="rounded-[28px] bg-parchment p-7 hairline">
          <h2 className="flex items-center gap-2 font-display text-[1.5rem] text-ink"><ClipboardList className="h-5 w-5 text-gold-600" />{d.todo}
            {todo.length > 0 && <span className="rounded-full bg-gold/[.12] px-2.5 text-[.8rem] font-sans text-gold-600" dir="ltr">{todo.length}</span>}</h2>
          <ul className="mt-4 space-y-2">
            {todo.slice(0, 6).map((x) => (
              <li key={x.key}>
                <Link href={x.href} className="flex items-center gap-3 rounded-2xl p-3 hairline transition-colors hover:bg-parchment-100">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${x.kind === "exam" ? "bg-emerald text-gold-300" : "bg-gold/15 text-gold-600"}`}>{x.kind === "exam" ? <GraduationCap className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[.95rem] text-ink">{x.title}</span>
                    <span className="block truncate text-[.78rem] text-ink-400">{x.kind === "exam" ? d.exam : d.homework} · {x.group}</span>
                    <span className="block text-[.76rem] text-gold-600 sm:hidden">{d.due} {dueLabel(x.due, locale, tz)}</span></span>
                  <span className="hidden shrink-0 text-end text-[.76rem] text-gold-600 sm:block">{d.due}<br />{dueLabel(x.due, locale, tz)}</span>
                </Link>
              </li>
            ))}
            {!todo.length && <li className="rounded-2xl bg-parchment-100/60 p-6 text-center text-[.92rem] text-ink-400">{d.noTodo}</li>}
          </ul>
        </article>
      </section>

      {/* Progression par cours */}
      <section className="mx-auto max-w-[1240px] px-5 pt-12">
        <h2 className="font-display text-[1.7rem] text-ink">{d.progress}</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => {
            const sessions = past.list.filter((s) => s.group_id === g.id && s.status !== "cancelled");
            const rate = attendanceRate(att.filter((a) => sessions.some((s) => s.id === a.session_id)));
            const ga = assignments.filter((a) => a.group_id === g.id);
            const avg = averageOn20(subs.filter((s) => ga.some((a) => a.id === s.assignment_id)).map((s) => ({ score: s.score, max: ga.find((a) => a.id === s.assignment_id)!.max_score })));
            const memo = g.discipline_id === "quran" ? memorizedBySurah(recitations.filter((r) => r.group_id === g.id)).reduce((a, [, n]) => a + n, 0) : null;
            return (
              <Link key={g.id} href={`/${locale}/espace/cours/${g.id}?onglet=progress`} className="arch-card group relative bg-parchment px-6 pb-6 pt-12 hairline transition-shadow hover:shadow-leaf">
                <span className="arch-frame" />
                <p className="relative text-emerald"><Seats format={g.format} /></p>
                <h3 className="relative mt-3 font-display text-[1.2rem] leading-snug text-ink">{g.name}</h3>
                <dl className="relative mt-5 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-parchment-100 py-3"><dd className="font-display text-[1.3rem] text-emerald" dir="ltr">{rate === null ? "—" : `${rate}%`}</dd><dt className="text-[.7rem] text-ink-400">{t.teach.learners.attendance}</dt></div>
                  <div className="rounded-xl bg-parchment-100 py-3"><dd className="font-display text-[1.3rem] text-emerald" dir="ltr">{avg === null ? "—" : avg}</dd><dt className="text-[.7rem] text-ink-400">{t.teach.learners.average} /20</dt></div>
                  <div className="rounded-xl bg-parchment-100 py-3"><dd className="font-display text-[1.3rem] text-emerald" dir="ltr">{memo ?? sessions.length}</dd><dt className="text-[.7rem] text-ink-400">{memo !== null ? t.teach.recitation.verses : t.sched.sessions}</dt></div>
                </dl>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1240px] gap-6 px-5 pb-24 pt-12 lg:grid-cols-3">
        {/* Dernières notes */}
        <article className="rounded-[24px] bg-parchment p-6 hairline">
          <h2 className="font-display text-[1.3rem] text-ink">{d.grades}</h2>
          <ul className="mt-3">
            {grades.map((g) => (
              <li key={g.key} className="flex items-center gap-3 py-2.5 hairline-b last:border-0">
                <span className="min-w-0 flex-1"><span className="block truncate text-[.92rem] text-ink">{g.title}</span><span className="block truncate text-[.74rem] text-ink-400">{g.group}</span></span>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[.82rem] font-medium ${g.on20 >= 14 ? "bg-emerald/10 text-emerald" : g.on20 >= 10 ? "bg-gold/[.12] text-gold-600" : "bg-[#9B3B2E]/10 text-[#9B3B2E]"}`} dir="ltr">{g.score}</span>
              </li>
            ))}
            {!grades.length && <li className="py-6 text-center text-[.9rem] text-ink-400">{d.noGrades}</li>}
          </ul>
        </article>
        {/* Annonces */}
        <article className="rounded-[24px] bg-parchment p-6 hairline">
          <h2 className="flex items-center gap-2 font-display text-[1.3rem] text-ink"><Megaphone className="h-5 w-5 text-gold-600" />{d.news}</h2>
          <ul className="mt-3 space-y-3">
            {news.slice(0, 3).map((a) => (
              <li key={a.id}>
                <Link href={`/${locale}/espace/cours/${a.group_id}?onglet=news`} className="block rounded-2xl bg-parchment-100/60 p-3.5 hover:bg-parchment-100">
                  <p className="flex items-center gap-1.5 text-[.74rem] text-ink-400">{a.pinned && <Pin className="h-3 w-3 text-gold-600" />}{groupName(a.group_id)} · {formatDate(a.created_at, locale, { day: "numeric", month: "short" })}</p>
                  <p dir="auto" className="mt-1 line-clamp-2 text-[.9rem] leading-relaxed text-ink">{a.body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </article>
        {/* Attestations */}
        <Link href={`/${locale}/espace/attestations`} className="group relative overflow-hidden rounded-[24px] bg-ink p-6 text-parchment">
          <span className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
          <Award className="relative h-9 w-9 text-gold" />
          <p className="relative mt-4 font-display text-[3rem] leading-none text-gold-300" dir="ltr">{certs.length}</p>
          <p className="relative mt-1 text-parchment/80">{d.certificates}</p>
          {certs[0] && <p className="relative mt-4 text-[.86rem] text-parchment/70">{t.certs.kind[certs[0].kind]} · {formatDate(certs[0].issued_at, locale)}</p>}
          <span className="relative mt-6 inline-flex items-center gap-2 text-[.88rem] text-gold-300 group-hover:text-gold">{t.learnerSchedule.tabs.certificates}<ArrowRight className={`h-4 w-4 ${Flip}`} /></span>
        </Link>
      </section>
    </PublicShell>
  );
}
