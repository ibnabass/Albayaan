import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getSessions } from "@/lib/scheduling/queries";
import { addDays, dayOf, mondayOf, zonedToUtc } from "@/lib/scheduling/time";
import { teacherScope } from "@/lib/teaching/guard";
import { getAssignments, getSubmissions } from "@/lib/teaching/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip } from "@/components/site/Ornaments";
import { PageHero, SampleNote } from "@/components/ui";
import { WeekAgenda, WeekNav } from "@/components/scheduling/WeekAgenda";
import { JoinButton } from "@/components/scheduling/SessionActions";
import { InstallBanner } from "@/components/app/InstallCard";
import { TeacherTabs, dueLabel } from "@/components/teaching/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").teacherSpace.title, robots: { index: false } };
}

export default async function TeacherHome({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ semaine?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const ts = t.teacherSpace, tt = t.teach;
  const { groups, demo, tz } = await teacherScope(locale, `/${locale}/enseignant`);
  const monday = mondayOf(/^\d{4}-\d{2}-\d{2}$/.test(sp.semaine ?? "") ? sp.semaine! : dayOf(new Date(), tz));
  const gids = groups.map((g) => g.id);
  const [{ list }, assignments] = await Promise.all([
    getSessions({ from: zonedToUtc(monday, "00:00", tz).toISOString(), to: zonedToUtc(addDays(monday, 7), "00:00", tz).toISOString(), groupIds: gids }),
    getAssignments(gids),
  ]);
  const subs = await getSubmissions({ assignmentIds: assignments.map((a) => a.id) });
  const pending = subs.filter((s) => s.status === "submitted");
  const learners = new Set(groups.flatMap((g) => g.members.map((m) => m.learner_id))).size;
  const stats = [
    [pending.length, tt.summary.toGrade, `/${locale}/enseignant/copies`],
    [list.filter((s) => s.status !== "cancelled").length, tt.summary.sessions, null],
    [groups.length, tt.summary.groups, `/${locale}/enseignant/groupes`],
    [learners, tt.summary.learners, `/${locale}/enseignant/groupes`],
  ] as const;

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={ts.kicker} title={ts.title} lead={ts.lead}>
        <TeacherTabs locale={locale} t={t} current="week" toGrade={pending.length} />
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto max-w-[1240px] px-5">
        <InstallBanner labels={t.app.install} href={`/${locale}/application#installer`} />
        <dl className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map(([n, label, href], i) => {
            const inner = (<><dd className={`font-display text-[2.2rem] leading-none ${i === 0 && n ? "text-gold-600" : "text-emerald"}`} dir="ltr">{n}</dd><dt className="mt-2 text-[.84rem] text-ink-600">{label}</dt></>);
            return href
              ? <Link key={label} href={href} className="rounded-[20px] bg-parchment p-5 hairline transition-colors hover:bg-parchment-100">{inner}</Link>
              : <div key={label} className="rounded-[20px] bg-parchment p-5 hairline">{inner}</div>;
          })}
        </dl>
        <WeekNav base={`/${locale}/enseignant`} monday={monday} locale={locale} t={t} tz={tz} />
        <WeekAgenda monday={monday} sessions={list} locale={locale} t={t} tz={tz}
          actionFor={(s) => s.status === "cancelled" ? null : (
            <div className="space-y-1.5">
              <JoinButton sessionId={s.id} startsAt={s.starts_at} endsAt={s.ends_at} label={t.sched.joinHost} soon={t.sched.joinSoon} host locale={locale} />
              <Link href={`/${locale}/enseignant/seances/${s.id}`} className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[.72rem] font-medium text-emerald hairline hover:bg-emerald/5"><ClipboardCheck className="h-3.5 w-3.5" />{ts.rollcall}</Link>
            </div>
          )} />
      </section>
      {pending.length > 0 && (
        <section className="mx-auto max-w-[1240px] px-5 pt-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-[1.6rem] text-ink">{tt.tabs.copies}</h2>
            <Link href={`/${locale}/enseignant/copies`} className="ink-link inline-flex items-center gap-1.5 text-[.9rem] text-emerald">{t.common.viewAll}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
          </div>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {pending.slice(0, 4).map((s) => {
              const a = assignments.find((x) => x.id === s.assignment_id)!;
              const g = groups.find((x) => x.id === a.group_id);
              return (
                <li key={s.id}>
                  <Link href={`/${locale}/enseignant/devoirs/${a.id}#${s.learner_id}`} className="flex items-center gap-4 rounded-[18px] bg-parchment p-4 hairline hover:bg-parchment-100">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/15 font-display text-gold-600">{(g?.members.find((m) => m.learner_id === s.learner_id)?.name ?? "?").slice(0, 1)}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-ink">{g?.members.find((m) => m.learner_id === s.learner_id)?.name} · {a.title}</span>
                      <span className="text-[.78rem] text-ink-400">{g?.name} · {tt.grading.submittedOn} {dueLabel(s.submitted_at, locale, tz)}</span></span>
                    <ArrowRight className={`h-4 w-4 text-emerald ${Flip}`} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <div className="pb-20" />
    </PublicShell>
  );
}
