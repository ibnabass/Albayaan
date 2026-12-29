import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, UserRound } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getAttendance, getGroups, getNotices, getSessions } from "@/lib/scheduling/queries";
import { DEMO_LEARNER } from "@/lib/scheduling/sample";
import { ATTENDANCE_TONE, attendanceRate } from "@/lib/scheduling/types";
import { addDays, dayOf, mondayOf, zonedToUtc } from "@/lib/scheduling/time";
import { formatDate } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Seats } from "@/components/site/Ornaments";
import { PageHero, SampleNote } from "@/components/ui";
import { WeekAgenda, WeekNav } from "@/components/scheduling/WeekAgenda";
import { SpaceTabs } from "@/components/scheduling/ui";
import { AbsenceButton, JoinButton } from "@/components/scheduling/SessionActions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").learnerSchedule.title, robots: { index: false } };
}

export default async function LearnerSchedule({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ semaine?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const ls = t.learnerSchedule;
  const user = await getSessionUser();
  if (hasSupabase() && !user) redirect(`/${locale}/connexion?next=/${locale}/espace/emploi-du-temps`);
  const me = user?.id ?? DEMO_LEARNER;
  const tz = user?.timezone ?? "Europe/Paris";

  const { list: all, demo } = await getGroups();
  const groups = all.filter((g) => g.members.some((m) => m.learner_id === me)); // RLS : seulement ses groupes
  const monday = mondayOf(/^\d{4}-\d{2}-\d{2}$/.test(sp.semaine ?? "") ? sp.semaine! : dayOf(new Date(), tz));
  const now = new Date();
  const [{ list: week }, { list: past }] = await Promise.all([
    getSessions({ from: zonedToUtc(monday, "00:00", tz).toISOString(), to: zonedToUtc(addDays(monday, 7), "00:00", tz).toISOString(), groupIds: groups.map((g) => g.id) }),
    getSessions({ from: new Date(now.getTime() - 56 * 864e5).toISOString(), to: now.toISOString(), groupIds: groups.map((g) => g.id) }),
  ]);
  const [att, notices] = await Promise.all([
    getAttendance(past.map((s) => s.id)).then((r) => r.filter((a) => a.learner_id === me)),
    getNotices(week.map((s) => s.id)).then((r) => r.filter((n) => n.learner_id === me)),
  ]);

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={ls.kicker} title={ls.title} lead={ls.lead}>
        <SpaceTabs locale={locale} t={t} current="schedule" />
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto max-w-[1240px] px-5">
        {groups.length === 0 ? (
          <div className="rounded-[24px] bg-parchment-100 p-10 text-center">
            <p className="text-ink-600">{ls.noGroup}</p>
            <Link href={`/${locale}/espace/inscriptions`} className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-3 font-medium text-parchment">{ls.tabs.enrolments}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
          </div>
        ) : (
          <>
            <WeekNav base={`/${locale}/espace/emploi-du-temps`} monday={monday} locale={locale} t={t} tz={tz} />
            <WeekAgenda monday={monday} sessions={week} locale={locale} t={t} tz={tz}
              actionFor={(s) => s.status === "cancelled" ? null : (
                <div className="space-y-1">
                  <JoinButton sessionId={s.id} startsAt={s.starts_at} endsAt={s.ends_at} label={t.sched.join} soon={t.sched.joinSoon} locale={locale} />
                  <AbsenceButton sessionId={s.id} startsAt={s.starts_at} locale={locale} t={t} already={notices.some((n) => n.session_id === s.id)} />
                </div>
              )} />
          </>
        )}
      </section>

      {groups.length > 0 && (
        <section className="mx-auto max-w-[1240px] px-5 py-16">
          <h2 className="font-display text-[1.8rem] text-ink">{ls.history}</h2>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {groups.map((g) => {
              const sessions = past.filter((s) => s.group_id === g.id && s.status !== "cancelled");
              const rows = att.filter((a) => sessions.some((s) => s.id === a.session_id));
              const rate = attendanceRate(rows);
              return (
                <article key={g.id} className="rounded-[22px] bg-parchment p-6 hairline">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-emerald"><Seats format={g.format} /></p>
                      <h3 className="mt-3 font-display text-[1.2rem] text-ink">{g.name}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-[.84rem] text-ink-600"><UserRound className="h-3.5 w-3.5 text-gold-600" />{ls.with} {g.teacher_name}</p>
                    </div>
                    {rate !== null && (
                      <div className="text-end">
                        <p className="font-display text-[2rem] leading-none text-emerald" dir="ltr">{rate}<span className="text-[1rem]"> %</span></p>
                        <p className="text-[.74rem] text-ink-400">{t.sched.rate}</p>
                      </div>
                    )}
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {sessions.map((s) => {
                      const r = rows.find((a) => a.session_id === s.id);
                      return (
                        <li key={s.id} title={`${formatDate(s.starts_at, locale, { day: "numeric", month: "short", timeZone: tz })} · ${r ? t.sched.attendance[r.status] : "—"}${r?.note ? ` · ${r.note}` : ""}`}
                          className={`grid h-9 w-9 place-items-center rounded-lg text-[.7rem] font-semibold ${r ? ATTENDANCE_TONE[r.status] : "text-ink-400 hairline"}`}>
                          <span dir="ltr">{formatDate(s.starts_at, locale, { day: "numeric", timeZone: tz })}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-3 flex flex-wrap gap-3 text-[.72rem] text-ink-400">
                    {(["present", "late", "absent", "excused"] as const).map((k) => <span key={k} className="inline-flex items-center gap-1"><i className={`h-2.5 w-2.5 rounded-sm ${ATTENDANCE_TONE[k].split(" ")[0]}`} />{t.sched.attendance[k]}</span>)}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </PublicShell>
  );
}
