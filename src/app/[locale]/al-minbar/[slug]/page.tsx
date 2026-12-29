import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, PlayCircle, User } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getConference, getPublicQuestions, getSpeakers } from "@/lib/content/queries";
import { isUpcoming } from "@/lib/content/types";
import { formatDate, formatDuration, formatTime, pick } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { Countdown } from "@/components/ui/client";
import { SpeakerCard, speakerName } from "@/components/minbar/ConferenceItems";
import { Questionnaire, RegisterForm } from "@/components/minbar/MinbarForms";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const l = isLocale(locale) ? locale : "fr";
  const c = await getConference(slug);
  return c ? { title: `${pick(c.title, l)} · Al-Minbar`, description: pick(c.summary, l) } : {};
}

/** Lecteur intégré pour YouTube (domaine sans cookies) ; sinon lien externe */
function replayEmbed(url: string) {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/|embed\/))([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

export default async function ConferencePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const c = await getConference(slug);
  if (!c) notFound();
  const t = getMessages(locale);
  const m = t.minbarPage;
  const speakers = await getSpeakers();
  const speaker = speakers.find((s) => s.slug === c.speaker_slug);
  const upcoming = isUpcoming(c);
  const questions = upcoming ? [] : await getPublicQuestions(c);
  const embed = c.replay_url ? replayEmbed(c.replay_url) : null;

  return (
    <PublicShell locale={locale} current="minbar">
      <section className="relative overflow-hidden bg-emerald text-parchment">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.12]" />
        <div className="relative mx-auto max-w-[1000px] px-5 pb-14 pt-12">
          <Link href={`/${locale}/al-minbar`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-parchment/75"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{m.back}</Link>
          <div className="mt-8"><Kicker light>{m.themes[c.theme]}</Kicker></div>
          <h1 className="font-display text-[clamp(2.2rem,4.6vw,3.6rem)] font-medium leading-[1.06]">{pick(c.title, locale)}</h1>
          <p className="mt-4 max-w-2xl text-[1.06rem] text-parchment/75">{pick(c.summary, locale)}</p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[.9rem] text-parchment/80">
            {speaker && <span className="flex items-center gap-2"><User className="h-4 w-4 text-gold-300" />{speakerName(speaker, locale)}</span>}
            <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-gold-300" />{formatDate(c.starts_at, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · <span dir="ltr">{formatTime(c.starts_at, locale)}</span></span>
            <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-gold-300" />{formatDuration(c.duration_min, locale)}</span>
          </div>
          {c.is_sample && <p className="mt-4"><SampleNote light>{t.site.sample}</SampleNote></p>}
        </div>
      </section>

      <div className="mx-auto grid max-w-[1000px] gap-10 px-5 py-14">
        {upcoming ? (
          <section className="relative overflow-hidden rounded-[26px] bg-emerald-900 p-7 text-parchment md:p-9">
            <span className="frame-gold" />
            <div className="relative grid gap-8 md:grid-cols-2">
              <div><p className="mb-4 text-gold-300">{m.next}</p><Countdown target={c.starts_at} units={t.common.units} dark /></div>
              <div><p className="mb-4 font-display text-[1.2rem]">{m.register}</p><RegisterForm slug={c.slug} locale={locale} t={m} /></div>
            </div>
          </section>
        ) : (
          <>
            <section>
              {embed ? (
                <div className="arch-card relative overflow-hidden bg-ink p-3 pt-10"><span className="arch-frame" />
                  <iframe src={embed} title={pick(c.title, locale)} className="relative aspect-video w-full rounded-xl" allow="encrypted-media; picture-in-picture; fullscreen" loading="lazy" />
                </div>
              ) : c.replay_url ? (
                <a href={c.replay_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment"><PlayCircle className="h-5 w-5" />{m.watchReplay}</a>
              ) : (
                <div className="flex items-center gap-4 rounded-[22px] bg-parchment-100 p-6 text-ink-600 hairline"><PlayCircle className="h-8 w-8 shrink-0 text-gold-600" />{m.replaySoon}</div>
              )}
            </section>
            {questions.length > 0 && <Questionnaire slug={c.slug} questions={questions} locale={locale} t={m.quiz} />}
          </>
        )}
        {speaker && (
          <section className="grid items-start gap-6 md:grid-cols-[280px_1fr]">
            <SpeakerCard s={speaker} locale={locale} t={t} />
            <div className="pt-2">
              <h2 className="font-display text-[1.6rem] text-ink">{speakerName(speaker, locale)}</h2>
              <p className="mt-3 leading-relaxed text-ink-600">{pick(speaker.bio, locale)}</p>
            </div>
          </section>
        )}
      </div>
    </PublicShell>
  );
}
