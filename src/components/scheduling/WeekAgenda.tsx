/**
 * Agenda hebdomadaire (serveur) — partagé par l'administration, l'espace enseignant et l'emploi du temps apprenant.
 * Ordinateur : 7 colonnes. Mobile : liste par jour.
 */
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { formatDate, formatTime } from "@/lib/l10n";
import { addDays, dayOf } from "@/lib/scheduling/time";
import type { Session } from "@/lib/scheduling/types";

const TONE: Record<string, string> = {
  arabic: "border-s-emerald bg-emerald/[.05]", quran: "border-s-gold bg-gold/[.08]", islamic_sciences: "border-s-ink bg-ink/[.04]",
};

export function WeekNav({ base, monday, locale, t, tz }: { base: string; monday: string; locale: Locale; t: Messages; tz: string }) {
  const sep = base.includes("?") ? "&" : "?";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="font-display text-[1.3rem] text-ink">{t.sched.week} {formatDate(`${monday}T12:00:00Z`, locale, { day: "numeric", month: "long", year: "numeric" })}</p>
      <div className="flex items-center gap-2">
        <span className="hidden text-[.78rem] text-ink-400 sm:inline">{t.sched.timezone} <span dir="ltr">{tz}</span></span>
        <Link scroll={false} href={`${base}${sep}semaine=${addDays(monday, -7)}`} aria-label={t.sched.prev} className="grid h-10 w-10 place-items-center rounded-full hairline hover:bg-parchment-100"><ChevronLeft className="h-4 w-4 rtl:-scale-x-100" /></Link>
        <Link scroll={false} href={base} className="rounded-full px-4 py-2 text-[.85rem] font-medium text-emerald hairline hover:bg-parchment-100">{t.sched.today}</Link>
        <Link scroll={false} href={`${base}${sep}semaine=${addDays(monday, 7)}`} aria-label={t.sched.next} className="grid h-10 w-10 place-items-center rounded-full hairline hover:bg-parchment-100"><ChevronRight className="h-4 w-4 rtl:-scale-x-100" /></Link>
      </div>
    </div>
  );
}

export function SessionCard({ s, locale, t, tz, href, action, showGroup = true }: {
  s: Session; locale: Locale; t: Messages; tz: string; href?: string; action?: React.ReactNode; showGroup?: boolean;
}) {
  const cancelled = s.status === "cancelled";
  const body = (
    <>
      <p className="flex items-center gap-1.5 text-[.78rem] font-semibold text-ink" dir="ltr" style={{ justifyContent: "flex-start" }}>
        <Clock className="h-3 w-3 text-gold-600" />{formatTime(s.starts_at, locale, tz)}–{formatTime(s.ends_at, locale, tz)}
      </p>
      {showGroup && <p className="mt-1 text-[.8rem] font-medium leading-snug text-ink">{s.group_name}</p>}
      {s.topic && <p className="mt-0.5 text-[.76rem] leading-snug text-ink-600">{s.topic}</p>}
      <p className="mt-1 flex flex-wrap gap-1">
        {cancelled && <span className="rounded bg-[#9B3B2E]/10 px-1.5 text-[.66rem] font-semibold text-[#9B3B2E]">{t.sched.cancelled}</span>}
        {s.is_makeup && <span className="rounded bg-gold/[.12] px-1.5 text-[.66rem] font-semibold text-gold-600">{t.sched.makeup}</span>}
      </p>
    </>
  );
  return (
    <div className={`rounded-xl border-s-[3px] p-2.5 ${TONE[s.discipline_id] ?? TONE.arabic} ${cancelled ? "opacity-60 [&_p]:line-through" : ""}`}>
      {href ? <Link href={href} className="block hover:opacity-80">{body}</Link> : body}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function WeekAgenda({ monday, sessions, locale, t, tz, hrefFor, actionFor, showGroup = true }: {
  monday: string; sessions: Session[]; locale: Locale; t: Messages; tz: string;
  hrefFor?: (s: Session) => string | undefined; actionFor?: (s: Session) => React.ReactNode; showGroup?: boolean;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const today = dayOf(new Date(), tz);
  const byDay = (d: string) => sessions.filter((s) => dayOf(new Date(s.starts_at), tz) === d);
  if (!sessions.length) return <p className="mt-6 rounded-[22px] bg-parchment-100 p-10 text-center text-ink-400">{t.sched.noSession}</p>;
  return (
    <div className="mt-6 grid gap-3 lg:grid-cols-7">
      {days.map((d, i) => {
        const list = byDay(d);
        const isToday = d === today;
        return (
          <section key={d} className={`rounded-2xl p-3 lg:min-h-[220px] ${isToday ? "bg-emerald/[.06] ring-1 ring-emerald/40" : "bg-parchment hairline"} ${list.length ? "" : "hidden lg:block"}`}>
            <h3 className="mb-2 flex items-baseline justify-between gap-2">
              <span className={`text-[.8rem] font-semibold ${isToday ? "text-emerald" : "text-ink-600"}`}>
                <span className="lg:hidden">{t.sched.weekdays[i]}</span><span className="hidden lg:inline">{t.sched.weekdaysShort[i]}</span>
              </span>
              <span className={`font-display text-[1.15rem] ${isToday ? "text-emerald" : "text-ink"}`} dir="ltr">{Number(d.slice(8))}</span>
            </h3>
            <div className="space-y-2">
              {list.map((s) => <SessionCard key={s.id} s={s} locale={locale} t={t} tz={tz} href={hrefFor?.(s)} action={actionFor?.(s)} showGroup={showGroup} />)}
            </div>
          </section>
        );
      })}
    </div>
  );
}
