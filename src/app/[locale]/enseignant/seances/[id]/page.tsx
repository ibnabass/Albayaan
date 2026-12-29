import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getAttendance, getGroup, getNotices, getSession } from "@/lib/scheduling/queries";
import { formatDate, formatTime } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { JoinButton, RollCall } from "@/components/scheduling/SessionActions";

export const dynamic = "force-dynamic";

export default async function RollCallPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const ts = t.teacherSpace;
  const user = await getSessionUser();
  if (hasSupabase()) {
    if (!user) redirect(`/${locale}/connexion?next=/${locale}/enseignant/seances/${id}`);
    if (!["teacher", "admin"].includes(user.role)) redirect(`/${locale}?acces=refuse`);
  }
  const session = await getSession(id); // RLS : enseignant du groupe ou admin
  if (!session) notFound();
  const { group, demo } = await getGroup(session.group_id);
  if (!group) notFound();
  const [att, notices] = await Promise.all([getAttendance([id]), getNotices([id])]);
  const s = await createClient();
  const joined = s ? ((await s.from("session_joins").select("user_id").eq("session_id", id)).data ?? []).map((j) => j.user_id as string) : [];
  const tz = user?.timezone ?? group.timezone;

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[1000px] px-5 pb-24 pt-12">
        <Link href={`/${locale}/enseignant`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{ts.back}</Link>
        <div className="mt-8"><Kicker>{ts.rollTitle}</Kicker></div>
        <h1 className="font-display text-[clamp(2rem,4vw,2.8rem)] leading-tight text-ink">{group.name}</h1>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-ink-600">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-gold-600" />{formatDate(session.starts_at, locale, { weekday: "long", day: "numeric", month: "long", timeZone: tz })}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-gold-600" /><span dir="ltr">{formatTime(session.starts_at, locale, tz)}–{formatTime(session.ends_at, locale, tz)}</span></span>
          <span className="rounded-full bg-parchment-100 px-2.5 py-0.5 text-[.8rem] hairline">{t.sched.sessionStatus[session.status]}</span>
        </p>
        {demo && <p className="mt-3"><SampleNote>{t.sched.demo}</SampleNote></p>}
        <div className="mt-5 max-w-xs"><JoinButton sessionId={session.id} startsAt={session.starts_at} endsAt={session.ends_at} label={t.sched.joinHost} soon={t.sched.joinSoon} host locale={locale} /></div>
        <div className="relative mt-10 overflow-hidden rounded-[26px] bg-parchment p-6 shadow-leaf hairline sm:p-8">
          <span className="frame-gold" />
          <div className="relative">
            <RollCall sessionId={session.id} locale={locale} t={t} members={group.members} topic={session.topic ?? ""} joined={joined}
              initial={Object.fromEntries(att.map((a) => [a.learner_id, { status: a.status, note: a.note }]))}
              notices={Object.fromEntries(notices.map((n) => [n.learner_id, n.reason]))} />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
