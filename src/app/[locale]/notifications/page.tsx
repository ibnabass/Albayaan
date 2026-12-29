import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Award, Bell, BookOpen, CalendarClock, CalendarX, Check, CheckCheck, ClipboardList, GraduationCap, Info, Megaphone, MessageSquare, Mic, UserCheck } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getSessionUser } from "@/lib/auth";
import { dayOf } from "@/lib/scheduling/time";
import { formatDate, formatTime } from "@/lib/l10n";
import { getNotifications, getSettings } from "@/lib/comm/queries";
import { renderNotification, type NotificationKind } from "@/lib/comm/types";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero, SampleNote } from "@/components/ui";
import { markAllRead, saveSettings } from "./actions";
import { PushToggle } from "@/components/app/PushToggle";
import { env, hasSupabase } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").comm.center.title, robots: { index: false } };
}

const ICON: Partial<Record<NotificationKind, typeof Bell>> = {
  message: MessageSquare, homework_new: ClipboardList, homework_graded: ClipboardList, homework_returned: ClipboardList, homework_due: ClipboardList,
  material_new: BookOpen, exam_published: GraduationCap, exam_closing: GraduationCap, exam_graded: GraduationCap, certificate: Award,
  announcement: Megaphone, communique: Megaphone, session_cancelled: CalendarX, session_day: CalendarClock, session_hour: CalendarClock,
  enrolment_active: UserCheck, enrolment_rejected: UserCheck, minbar_reminder: Mic,
};

export default async function Notifications({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ demo?: string; saved?: string; err?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const c = t.comm;
  const user = await getSessionUser();
  if (hasSupabase() && !user) redirect(`/${locale}/connexion?next=/${locale}/notifications`);
  const tz = user?.timezone ?? "Europe/Paris";
  const [list, settings] = await Promise.all([getNotifications(150), getSettings(user?.id ?? null)]);
  const today = dayOf(new Date(), tz), yesterday = dayOf(new Date(Date.now() - 864e5), tz);
  const groups = [
    [c.center.today, list.filter((n) => dayOf(new Date(n.created_at), tz) === today)],
    [c.center.yesterday, list.filter((n) => dayOf(new Date(n.created_at), tz) === yesterday)],
    [c.center.earlier, list.filter((n) => ![today, yesterday].includes(dayOf(new Date(n.created_at), tz)))],
  ] as const;
  const unread = list.filter((n) => !n.read_at).length;

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={c.bell} title={c.center.title} lead={c.center.lead}>
        {!hasSupabase() && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto grid max-w-[1100px] items-start gap-8 px-5 pb-24 lg:grid-cols-[1.35fr_.65fr]">
        <div>
          {sp.demo && <p className="mb-5 flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.9rem] text-gold-600"><Info className="h-4 w-4" />{t.sched.demo}</p>}
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-[.9rem] text-ink-600"><span className="font-semibold text-emerald" dir="ltr">{unread}</span> {c.center.unread}</p>
            {unread > 0 && (
              <form action={markAllRead}><input type="hidden" name="locale" value={locale} />
                <button className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.86rem] text-emerald hairline hover:bg-emerald/5"><CheckCheck className="h-4 w-4" />{c.center.markAll}</button></form>
            )}
          </div>
          {groups.map(([label, items]) => items.length > 0 && (
            <div key={label} className="mb-8">
              <h2 className="mb-3 text-[.78rem] font-semibold uppercase tracking-[.14em] text-gold-600">{label}</h2>
              <ul className="space-y-2">
                {items.map((n) => {
                  const r = renderNotification(n, t, locale, tz);
                  const I = ICON[n.kind] ?? Bell;
                  return (
                    <li key={n.id}>
                      <a href={`/api/notifications/${n.id}/open?locale=${locale}`}
                        className={`group flex items-start gap-4 rounded-[18px] p-4 transition-colors hairline ${n.read_at ? "bg-parchment hover:bg-parchment-100/70" : "bg-emerald/[.05] hover:bg-emerald/[.08]"}`}>
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${n.read_at ? "bg-parchment-100 text-ink-400" : "bg-emerald text-gold-300"}`}><I className="h-[18px] w-[18px]" /></span>
                        <span className="min-w-0 flex-1">
                          <span dir="auto" className={`block text-[.96rem] ${n.read_at ? "text-ink" : "font-semibold text-ink"}`}>{r.title}</span>
                          {r.body && <span dir="auto" className="mt-0.5 line-clamp-2 block text-[.86rem] leading-relaxed text-ink-600">{r.body}</span>}
                          <span className="mt-1 block text-[.74rem] text-ink-400">{formatDate(n.created_at, locale, { day: "numeric", month: "long", timeZone: tz })} · <span dir="ltr">{formatTime(n.created_at, locale, tz)}</span></span>
                        </span>
                        {!n.read_at && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-gold" aria-label={c.center.unread} />}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {!list.length && <p className="rounded-[22px] bg-parchment-100 p-10 text-center text-ink-600">{c.center.empty}</p>}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <PushToggle locale={locale} publicKey={env.push.publicKey} demo={!hasSupabase()} labels={t.app.push} />
        <form id="preferences" action={saveSettings} className="scroll-mt-28 space-y-4 rounded-[24px] bg-parchment p-6 hairline">
          <input type="hidden" name="locale" value={locale} />
          <h2 className="font-display text-[1.3rem] text-ink">{c.prefs.title}</h2>
          <p className="text-[.86rem] leading-relaxed text-ink-600">{c.prefs.lead}</p>
          {sp.saved && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald/[.08] px-3 py-2 text-[.86rem] text-emerald"><Check className="h-4 w-4" />{c.prefs.saved}</p>}
          <div role="table" aria-label={c.prefs.title} className="space-y-1">
            <div role="row" className="grid grid-cols-[1fr_60px_60px] items-end gap-1 px-2 text-[.68rem] font-medium uppercase tracking-[.04em] text-gold-600">
              <span role="columnheader" /><span role="columnheader" className="text-center">{t.app.push.colEmail}</span><span role="columnheader" className="text-center">{t.app.push.colPhone}</span>
            </div>
            {(["messages", "courses", "reminders", "news"] as const).map((k) => (
              <div role="row" key={k} className="grid grid-cols-[1fr_60px_60px] items-center gap-1 rounded-xl p-2 hover:bg-parchment-100/60">
                <span role="rowheader" className="text-[.88rem] leading-snug text-ink">{c.prefs[k]}</span>
                {(["email", "push"] as const).map((ch) => (
                  <label role="cell" key={ch} className="grid cursor-pointer place-items-center">
                    <input type="checkbox" name={`${ch}_${k}`} defaultChecked={settings[`${ch}_${k}`]} aria-label={`${c.prefs[k]} — ${ch === "email" ? t.app.push.colEmail : t.app.push.colPhone}`} className="peer sr-only" />
                    <span className="relative h-6 w-11 rounded-full bg-ink/15 transition-colors peer-checked:bg-emerald peer-focus-visible:ring-2 peer-focus-visible:ring-gold after:absolute after:start-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-parchment after:shadow after:transition-all peer-checked:after:start-[22px]" aria-hidden="true" />
                  </label>
                ))}
              </div>
            ))}
          </div>
          <p className="text-[.78rem] text-ink-400">{c.prefs.account}</p>
          <button className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment">{c.prefs.save}</button>
        </form>
        </aside>
      </section>
    </PublicShell>
  );
}
