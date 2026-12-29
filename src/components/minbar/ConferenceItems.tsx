import Link from "next/link";
import { CalendarDays, ClipboardCheck, Clock, Play } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { Conference, Speaker } from "@/lib/content/types";
import { formatDate, formatDuration, formatTime, pick } from "@/lib/l10n";
import { Flip } from "@/components/site/Ornaments";
import { ArchMonogram } from "@/components/ui";

export const speakerName = (s: Speaker | undefined, locale: Locale) =>
  s ? `${pick(s.honorific, locale)} ${locale === "ar" && s.name_ar ? s.name_ar : s.name}`.trim() : "";

/** Conférence archivée (fond émeraude) */
export function ArchiveRow({ c, speaker, locale, t, light = false }: { c: Conference; speaker?: Speaker; locale: Locale; t: Messages; light?: boolean }) {
  return (
    <Link href={`/${locale}/al-minbar/${c.slug}`} className={`group flex items-center gap-4 py-4 hairline-b last:border-0 ${light ? "" : ""}`}>
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ring-1 ring-gold/40 transition-colors group-hover:bg-gold group-hover:text-ink ${light ? "text-emerald" : ""}`}><Play className={`h-4 w-4 ${Flip}`} /></span>
      <span className="min-w-0 flex-1">
        <span className={`block font-display text-[1.06rem] leading-snug ${light ? "text-ink group-hover:text-emerald" : ""}`}>{pick(c.title, locale)}</span>
        <span className={`mt-1 flex flex-wrap gap-x-3 text-[.78rem] ${light ? "text-ink-400" : "text-parchment/55"}`}>
          <span>{formatDate(c.starts_at, locale, { month: "long", year: "numeric" })}</span>
          <span>{formatDuration(c.duration_min, locale)}</span>
          {speaker && <span>{speakerName(speaker, locale)}</span>}
          <span className={`inline-flex items-center gap-1 ${light ? "text-gold-600" : "text-gold-300"}`}><ClipboardCheck className="h-3 w-3" />{t.minbarPage.quizShort}</span>
        </span>
      </span>
    </Link>
  );
}

/** Conférence à venir (programme) */
export function UpcomingCard({ c, speaker, locale, t }: { c: Conference; speaker?: Speaker; locale: Locale; t: Messages }) {
  return (
    <article className="group relative flex gap-5 overflow-hidden rounded-[22px] bg-parchment p-5 transition-all hairline hover:-translate-y-0.5 hover:shadow-leaf">
      <div className="arch-sm grid h-[84px] w-[70px] shrink-0 place-items-center bg-emerald text-center text-parchment">
        <span className="leading-none">
          <span className="block font-display text-[1.7rem]" dir="ltr">{formatDate(c.starts_at, locale, { day: "numeric" })}</span>
          <span className="mt-1 block text-[.7rem] text-gold-300">{formatDate(c.starts_at, locale, { month: "short" })}</span>
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-[.78rem] text-gold-600">{t.minbarPage.themes[c.theme]}</p>
        <h3 className="mt-1 font-display text-[1.15rem] leading-snug text-ink">
          <Link href={`/${locale}/al-minbar/${c.slug}`} className="after:absolute after:inset-0">{pick(c.title, locale)}</Link>
        </h3>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[.8rem] text-ink-400">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-gold-600" />{formatDate(c.starts_at, locale, { weekday: "long" })} · <span dir="ltr">{formatTime(c.starts_at, locale)}</span></span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-gold-600" />{formatDuration(c.duration_min, locale)}</span>
        </p>
        {speaker && <p className="mt-1 text-[.84rem] text-ink-600">{speakerName(speaker, locale)}</p>}
      </div>
    </article>
  );
}

/** Carte conférencier en arche, avec biographie dépliable */
export function SpeakerCard({ s, count, locale, t }: { s: Speaker; count?: number; locale: Locale; t: Messages }) {
  return (
    <article className="group relative overflow-hidden rounded-[24px] bg-parchment-100/70 p-6 text-center hairline">
      <ArchMonogram letter={s.monogram} size="md" className="mx-auto" />
      <h3 className="mt-5 font-display text-[1.2rem] text-ink">{speakerName(s, locale)}</h3>
      {count !== undefined && <p className="mt-1 text-[.8rem] text-gold-600"><span dir="ltr">{count}</span> {t.minbarPage.speakerOf}</p>}
      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
        {s.topics.map((tp, i) => <span key={i} className="rounded-full bg-parchment px-2.5 py-0.5 text-[.74rem] text-ink-600 hairline">{pick(tp, locale)}</span>)}
      </div>
      <details className="mt-4 text-start">
        <summary className="cursor-pointer list-none text-center text-[.84rem] font-medium text-emerald [&::-webkit-details-marker]:hidden">
          <span className="ink-link">{t.teachersPage.profile}</span>
        </summary>
        <p className="mt-3 text-[.88rem] leading-relaxed text-ink-600">{pick(s.bio, locale)}</p>
        {s.teacher_slug && <Link href={`/${locale}/enseignants/${s.teacher_slug}`} className="mt-2 inline-block text-[.84rem] text-gold-600 underline-offset-4 hover:underline">{t.site.nav.teachers} →</Link>}
      </details>
    </article>
  );
}
