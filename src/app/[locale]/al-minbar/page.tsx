import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, Mic, Radio, User } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getConferences, getSpeakers } from "@/lib/content/queries";
import { isLive, isUpcoming, type MinbarTheme } from "@/lib/content/types";
import { formatDate, formatDuration, formatTime, pick } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { Kicker } from "@/components/site/Ornaments";
import { FilterLink, SampleNote, SectionHead } from "@/components/ui";
import { Countdown, Reveal } from "@/components/ui/client";
import { ArchiveRow, SpeakerCard, UpcomingCard, speakerName } from "@/components/minbar/ConferenceItems";
import { RegisterForm } from "@/components/minbar/MinbarForms";

export const dynamic = "force-dynamic";
const THEMES: MinbarTheme[] = ["language", "quran", "sciences", "society"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr");
  return { title: t.site.nav.minbar, description: t.minbarPage.lead };
}

export default async function MinbarPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ theme?: string; annee?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { theme, annee } = await searchParams;
  const t = getMessages(locale);
  const m = t.minbarPage;
  const [conferences, speakers] = await Promise.all([getConferences(), getSpeakers()]);
  const now = Date.now();
  const upcoming = conferences.filter((c) => isUpcoming(c, now)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const next = upcoming[0];
  const past = conferences.filter((c) => !isUpcoming(c, now));
  const years = [...new Set(past.map((c) => c.starts_at.slice(0, 4)))];
  const th = THEMES.find((x) => x === theme);
  const yr = years.find((y) => y === annee);
  const archives = past.filter((c) => (!th || c.theme === th) && (!yr || c.starts_at.startsWith(yr)));
  const sp = (slug: string | null) => speakers.find((s) => s.slug === slug);
  const url = (q: { theme?: string; annee?: string }) => {
    const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
    return `/${locale}/al-minbar${s ? `?${s}` : ""}#archives`;
  };
  const liveNow = next && isLive(next, now);

  return (
    <PublicShell locale={locale} current="minbar">
      {/* ── Prochaine conférence ── */}
      <section className="relative overflow-hidden bg-emerald text-parchment">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.12]" />
        <div className="pointer-events-none absolute -bottom-32 start-1/2 h-[460px] w-[900px] -translate-x-1/2 rounded-full bg-gold/10 blur-3xl rtl:translate-x-1/2" />
        <span aria-hidden="true" className="pointer-events-none absolute -top-8 end-4 select-none font-amiri text-[clamp(9rem,22vw,18rem)] leading-none text-parchment/[.05]">المنبر</span>
        <div className="relative mx-auto max-w-[1240px] px-5 pb-20 pt-14 lg:pt-20">
          <Kicker light>{m.kicker}</Kicker>
          <h1 className="max-w-3xl font-display text-[clamp(2.4rem,5vw,4rem)] font-medium leading-[1.04]">{m.title}</h1>
          <p className="mt-5 max-w-2xl text-[1.06rem] leading-relaxed text-parchment/75">{m.lead}</p>

          {next && (
            <div className="mt-12 grid gap-8 lg:grid-cols-[.75fr_1.25fr]">
              <div className="arch relative mx-auto aspect-[3/4] w-full max-w-[230px] overflow-hidden sm:max-w-[280px] lg:max-w-[320px] bg-gradient-to-b from-gold/25 via-emerald-800 to-emerald-900">
                <div className="zellige-light absolute inset-0 opacity-[.1]" />
                <span className="absolute inset-0 grid place-items-center">
                  <span className="relative grid h-24 w-24 place-items-center rounded-full bg-gold text-ink shadow-leaf">
                    {liveNow ? <Radio className="h-9 w-9" /> : <Mic className="h-9 w-9" />}
                    {liveNow && <span className="absolute inset-0 animate-ping rounded-full bg-gold/40" />}
                  </span>
                </span>
                <span className="absolute inset-x-0 bottom-8 text-center">
                  <span className="block font-display text-[3rem] leading-none" dir="ltr">{formatDate(next.starts_at, locale, { day: "numeric" })}</span>
                  <span className="mt-1 block text-gold-300">{formatDate(next.starts_at, locale, { month: "long", year: "numeric" })}</span>
                </span>
              </div>
              <div id="inscription" className="relative overflow-hidden rounded-[28px] bg-emerald-800/70 p-7 hairline md:p-9">
                <span className="frame-gold" />
                <div className="relative">
                  <p className="flex items-center gap-2 text-[.88rem] text-gold-300">{liveNow ? <><Radio className="h-4 w-4" />{m.live}</> : m.next}</p>
                  <h2 className="mt-3 font-display text-[clamp(1.7rem,3vw,2.5rem)] leading-tight">{pick(next.title, locale)}</h2>
                  <p className="mt-3 text-parchment/75">{pick(next.summary, locale)}</p>
                  <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[.9rem] text-parchment/80">
                    <span className="flex items-center gap-2"><User className="h-4 w-4 text-gold-300" />{speakerName(sp(next.speaker_slug), locale)}</span>
                    <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-gold-300" />{formatDate(next.starts_at, locale, { weekday: "long", day: "numeric", month: "long" })} · <span dir="ltr">{formatTime(next.starts_at, locale)}</span></span>
                    <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-gold-300" />{formatDuration(next.duration_min, locale)}</span>
                  </div>
                  <div className="mt-7 max-w-md"><Countdown target={next.starts_at} units={t.common.units} dark /></div>
                  <div className="mt-8 pt-7 hairline-t">
                    {liveNow && next.stream_url ? (
                      <a href={next.stream_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 font-medium text-ink hover:bg-gold-300"><Radio className="h-4 w-4" />{m.watch}</a>
                    ) : (
                      <>
                        <p className="mb-4 font-display text-[1.2rem]">{m.register}</p>
                        <RegisterForm slug={next.slug} locale={locale} t={m} />
                        <p className="mt-4 text-[.82rem] text-parchment/55">{m.streamSoon}</p>
                      </>
                    )}
                  </div>
                  {next.is_sample && <p className="mt-4"><SampleNote light>{t.site.sample}</SampleNote></p>}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Programme ── */}
      {upcoming.length > 1 && (
        <section className="mx-auto max-w-[1240px] px-5 pt-20">
          <Reveal><SectionHead title={m.programme} /></Reveal>
          <div className="mt-8 grid gap-5 md:grid-cols-2">{upcoming.slice(1).map((c) => <UpcomingCard key={c.slug} c={c} speaker={sp(c.speaker_slug)} locale={locale} t={t} />)}</div>
        </section>
      )}

      {/* ── Conférenciers ── */}
      <section className="mx-auto max-w-[1240px] px-5 pt-20">
        <Reveal><SectionHead title={m.speakers} sample={speakers.some((s) => s.is_sample) ? t.site.sample : undefined} /></Reveal>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {speakers.map((s, i) => <Reveal key={s.slug} delay={i * 90}><SpeakerCard s={s} count={conferences.filter((c) => c.speaker_slug === s.slug).length} locale={locale} t={t} /></Reveal>)}
        </div>
      </section>

      {/* ── Archives ── */}
      <section id="archives" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20">
        <Reveal><SectionHead title={m.archives} lead={m.replay} /></Reveal>
        <div className="mt-8 flex flex-col gap-3 rounded-[22px] bg-parchment-100/70 p-5 hairline lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <FilterLink href={url({ annee: yr })} active={!th}>{m.allThemes}</FilterLink>
            {THEMES.map((x) => <FilterLink key={x} href={url({ theme: x, annee: yr })} active={th === x}>{m.themes[x]}</FilterLink>)}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 text-[.8rem] text-ink-400">{m.year}</span>
            <FilterLink href={url({ theme: th })} active={!yr}>{t.common.all}</FilterLink>
            {years.map((y) => <FilterLink key={y} href={url({ theme: th, annee: y })} active={yr === y}><span dir="ltr">{y}</span></FilterLink>)}
          </div>
        </div>
        <div className="mt-6 rounded-[22px] bg-parchment px-6 hairline">
          {archives.length ? archives.map((c) => <ArchiveRow key={c.slug} c={c} speaker={sp(c.speaker_slug)} locale={locale} t={t} light />) : <p className="py-10 text-center text-ink-400">{m.empty}</p>}
        </div>
      </section>
    </PublicShell>
  );
}
