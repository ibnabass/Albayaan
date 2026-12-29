import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { PublicShell } from "@/components/site/PublicShell";
import { Kicker } from "@/components/site/Ornaments";
import { HeritageCalculator, KawkabVerses } from "@/components/mawarith/HeritageCalculator";
import { KAWKAB } from "@/lib/mawarith/kawkab";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr").mawarith;
  return { title: t.metaTitle, description: t.metaDescription, alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}/heritage`])) } };
}

/** Calculateur d'héritage islamique (farāʾiḍ) — quatre écoles sunnites, calcul entièrement dans le navigateur */
export default async function HeritagePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale).mawarith;
  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden print:hidden">
        <div className="zellige-light pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-[1240px] px-5 pb-10 pt-12 lg:pb-12">
          <Kicker>{t.kicker}</Kicker>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ink">{t.title}</h1>
          <p className="mt-4 max-w-2xl text-[1.05rem] leading-relaxed text-ink-600">{t.lead}</p>
          <p className="mt-5 inline-flex max-w-2xl items-center gap-3 rounded-full bg-parchment py-2 pe-5 ps-2 text-[.9rem] text-ink shadow-leaf hairline">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald font-amiri text-[1rem] text-gold-300">م</span>
            <a href="#reference" className="underline-offset-4 hover:underline">{t.reference.hero}</a>
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-[1240px] px-5 pb-24">
        <h1 className="mb-4 hidden font-display text-2xl print:block">{t.title}</h1>
        <HeritageCalculator locale={locale} t={t} programHref={`/${locale}/formations`} />

        {/* Référence malikite : Seydi El Hadji Malick Sy */}
        <section id="reference" aria-labelledby="reference-title" className="mt-16 scroll-mt-28 overflow-hidden rounded-[28px] bg-emerald-900 text-parchment">
          <div className="relative grid gap-8 p-7 sm:p-10 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
            <div className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
            <div className="relative">
              <Kicker light>{t.reference.badge}</Kicker>
              <h2 id="reference-title" className="font-display text-[clamp(1.7rem,3.5vw,2.5rem)] leading-tight">{t.reference.title}</h2>
              <p className="mt-2 font-display text-[1.15rem] italic text-gold-300">{t.reference.author}</p>
              <p className="mt-4 max-w-xl leading-relaxed text-parchment/85">{t.reference.body}</p>
            </div>
            <div className="relative rounded-[22px] bg-parchment p-6 text-ink">
              <p lang="ar" dir="rtl" className="text-center font-amiri text-[1.7rem] text-emerald">{KAWKAB.title}</p>
              <p lang="ar" dir="rtl" className="mb-4 text-center font-amiri text-[1.05rem] text-gold-600">{KAWKAB.author}</p>
              <KawkabVerses verses={KAWKAB.opening} label={t.reference.opening} />
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
