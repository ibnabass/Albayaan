import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Languages, Layers, Users } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getConferences, getDisciplines, getPrograms, getSpeakers, getTeacher } from "@/lib/content/queries";
import { pick } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker, Seats } from "@/components/site/Ornaments";
import { ArchMonogram, Pill, SampleNote } from "@/components/ui";
import { ProgramCard } from "@/components/programs/ProgramCard";
import { ArchiveRow } from "@/components/minbar/ConferenceItems";
import { teacherName } from "@/components/teachers/TeacherCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const l = isLocale(locale) ? locale : "fr";
  const tc = await getTeacher(slug);
  return tc ? { title: teacherName(tc, l), description: pick(tc.bio, l) } : {};
}

export default async function TeacherPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const teacher = await getTeacher(slug);
  if (!teacher) notFound();
  const t = getMessages(locale);
  const tp = t.teachersPage;
  const [disciplines, programs, speakers, conferences] = await Promise.all([getDisciplines(), getPrograms(), getSpeakers(), getConferences()]);
  const myPrograms = programs.filter((p) => p.teacher_slugs.includes(teacher.slug));
  const speaker = speakers.find((s) => s.teacher_slug === teacher.slug);
  const talks = speaker ? conferences.filter((c) => c.speaker_slug === speaker.slug && new Date(c.starts_at).getTime() < Date.now()) : [];

  return (
    <PublicShell locale={locale} current="teachers">
      <section className="relative overflow-hidden pb-16 pt-12">
        <div className="zellige pointer-events-none absolute inset-y-0 end-0 w-1/2 opacity-[.07] [mask-image:linear-gradient(to_left,black,transparent)] rtl:[mask-image:linear-gradient(to_right,black,transparent)]" />
        <div className="relative mx-auto max-w-[1240px] px-5">
          <Link href={`/${locale}/enseignants`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{tp.back}</Link>
          <div className="mt-10 grid items-start gap-12 md:grid-cols-[300px_1fr] lg:grid-cols-[340px_1fr]">
            <div className="group mx-auto w-full max-w-[300px] animate-fadeUp lg:max-w-none">
              <ArchMonogram letter={teacher.monogram} />
            </div>
            <div className="animate-fadeUp [animation-delay:.1s]">
              <Kicker>{teacher.specialties.map((s) => pick(disciplines.find((d) => d.id === s)?.name, locale)).join(" · ")}</Kicker>
              <h1 className="font-display text-[clamp(2.3rem,4.4vw,3.4rem)] font-medium leading-[1.06] text-ink">{teacherName(teacher, locale)}</h1>
              {locale !== "ar" && teacher.name_ar && <p className="mt-2 font-amiri text-[1.6rem] text-gold-600">{pick(teacher.honorific, "ar")} {teacher.name_ar}</p>}
              <p className="mt-6 max-w-2xl text-[1.08rem] leading-relaxed text-ink-600">{pick(teacher.bio, locale)}</p>
              {teacher.is_sample && <p className="mt-3"><SampleNote>{t.site.sample}</SampleNote></p>}

              <dl className="mt-10 grid gap-px overflow-hidden rounded-[22px] bg-gold/25 sm:grid-cols-2">
                <div className="bg-parchment p-5 sm:col-span-2">
                  <dt className="text-[.8rem] text-ink-400">{tp.subjects}</dt>
                  <dd className="mt-2 flex flex-wrap gap-2">{teacher.subjects.map((s, i) => <Pill key={i} tone="gold">{pick(s, locale)}</Pill>)}</dd>
                </div>
                <div className="bg-parchment p-5">
                  <dt className="flex items-center gap-2 text-[.8rem] text-ink-400"><Languages className="h-4 w-4 text-gold-600" />{tp.teaches}</dt>
                  <dd className="mt-2 text-ink">{teacher.teaching_languages.map((l) => t.common.languages[l]).join(" · ")}</dd>
                </div>
                <div className="bg-parchment p-5">
                  <dt className="flex items-center gap-2 text-[.8rem] text-ink-400"><Layers className="h-4 w-4 text-gold-600" />{tp.levels}</dt>
                  <dd className="mt-2 text-ink">{teacher.levels.map((l) => t.common.levels[l - 1]).join(" · ")}</dd>
                </div>
                <div className="bg-parchment p-5 sm:col-span-2">
                  <dt className="flex items-center gap-2 text-[.8rem] text-ink-400"><Users className="h-4 w-4 text-gold-600" />{tp.formats}</dt>
                  <dd className="mt-3 flex flex-wrap gap-3">
                    {teacher.formats.map((f) => (
                      <span key={f} className="flex items-center gap-3 rounded-xl bg-parchment-100 px-4 py-2.5 text-emerald hairline">
                        <Seats format={f} /><span className="text-[.88rem] text-ink">{t.common.formats[f]} <span dir="ltr" className="text-gold-600">{t.common.ratio[f]}</span></span>
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
              <Link href={`/${locale}/tarifs`} className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700">{tp.book}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
            </div>
          </div>
        </div>
      </section>

      {myPrograms.length > 0 && (
        <section className="bg-parchment-100/60 py-16 hairline-t">
          <div className="mx-auto max-w-[1240px] px-5">
            <h2 className="font-display text-[1.8rem] text-ink">{tp.programs}</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{myPrograms.map((p) => <ProgramCard key={p.slug} program={p} locale={locale} t={t} />)}</div>
          </div>
        </section>
      )}

      {talks.length > 0 && (
        <section className="mx-auto max-w-[1240px] px-5 py-16">
          <h2 className="font-display text-[1.8rem] text-ink">{t.site.nav.minbar}</h2>
          <div className="mt-6 rounded-[22px] bg-parchment px-6 hairline">{talks.map((c) => <ArchiveRow key={c.slug} c={c} locale={locale} t={t} light />)}</div>
        </section>
      )}
    </PublicShell>
  );
}
