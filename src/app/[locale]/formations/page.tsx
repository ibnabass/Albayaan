import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getDisciplines, getPrograms } from "@/lib/content/queries";
import type { DisciplineId } from "@/lib/content/types";
import { pick } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { FilterLink, PageHero, SampleNote } from "@/components/ui";
import { Reveal } from "@/components/ui/client";
import { DISCIPLINE_ICON, ProgramCard } from "@/components/programs/ProgramCard";
import { FormatsBlock } from "@/components/programs/FormatsBlock";
import { Flip } from "@/components/site/Ornaments";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr");
  return { title: t.site.nav.programs, description: t.programsPage.lead };
}

export default async function ProgramsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ discipline?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { discipline } = await searchParams;
  const t = getMessages(locale);
  const p = t.programsPage;
  const [disciplines, programs] = await Promise.all([getDisciplines(), getPrograms()]);
  const active = disciplines.find((d) => d.id === discipline)?.id as DisciplineId | undefined;
  const shown = active ? disciplines.filter((d) => d.id === active) : disciplines;

  return (
    <PublicShell locale={locale} current="programs">
      <PageHero kicker={p.kicker} title={p.title} lead={p.lead} watermark="البرامج">
        <div className="mt-8 flex flex-wrap gap-2">
          <FilterLink href={`/${locale}/formations`} active={!active}>{t.common.all}</FilterLink>
          {disciplines.map((d) => {
            const Icon = DISCIPLINE_ICON[d.id];
            return <FilterLink key={d.id} href={`/${locale}/formations?discipline=${d.id}`} active={active === d.id}><Icon className="h-4 w-4" />{pick(d.name, locale)}</FilterLink>;
          })}
        </div>
      </PageHero>

      {/* Parcours type */}
      <section className="mx-auto max-w-[1240px] px-5">
        <ol className="grid gap-px overflow-hidden rounded-[22px] bg-gold/25 sm:grid-cols-2 lg:grid-cols-4">
          {p.path.map((step, i) => (
            <li key={step} className="flex items-center gap-4 bg-parchment p-5">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display ${i === 0 ? "bg-gold text-ink" : "text-gold-600 ring-1 ring-gold/40"}`} dir="ltr">{i + 1}</span>
              <span className="text-[.94rem] text-ink">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {shown.map((d) => {
        const list = programs.filter((pr) => pr.discipline_id === d.id);
        return (
          <section key={d.id} className="mx-auto max-w-[1240px] px-5 pt-20">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-amiri text-[1.4rem] text-gold-600">{d.name.ar}</p>
                <h2 className="font-display text-[clamp(1.8rem,3vw,2.6rem)] text-ink">{pick(d.name, locale)}</h2>
              </div>
              {list.some((x) => x.is_sample) && <SampleNote>{t.site.sample}</SampleNote>}
            </Reveal>
            <div className={`mt-8 grid gap-6 md:grid-cols-2 ${list.length > 2 ? "lg:grid-cols-3" : ""}`}>
              {list.map((pr, i) => <Reveal key={pr.slug} delay={i * 90}><ProgramCard program={pr} locale={locale} t={t} featured={i === 0} /></Reveal>)}
            </div>
          </section>
        );
      })}

      <section className="mx-auto max-w-[1240px] px-5 py-20"><FormatsBlock locale={locale} t={t} /></section>

      <section className="mx-auto max-w-[1240px] px-5 pb-24">
        <div className="relative grid items-center gap-6 overflow-hidden rounded-[28px] bg-ink p-8 text-parchment md:grid-cols-[auto_1fr_auto] md:p-10">
          <div className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
          <span className="frame-gold" />
          <span className="relative grid h-16 w-16 place-items-center rounded-full bg-gold/15 text-gold"><BadgeCheck className="h-7 w-7" /></span>
          <div className="relative">
            <h2 className="font-display text-[1.7rem]">{p.testTitle}</h2>
            <p className="mt-1 text-parchment/70">{p.testLead}</p>
          </div>
          <div className="relative flex flex-wrap gap-3">
            <Link href={`/${locale}/inscription`} className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink hover:bg-gold-300">{p.ctaTest}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
            <Link href={`/${locale}/tarifs`} className="inline-flex items-center rounded-full px-5 py-3 font-medium ring-1 ring-gold/40 hover:bg-parchment/5">{p.ctaPricing}</Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
