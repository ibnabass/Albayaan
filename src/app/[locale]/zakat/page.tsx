import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { PublicShell } from "@/components/site/PublicShell";
import { Kicker } from "@/components/site/Ornaments";
import { ZakatCalculator } from "@/components/zakat/ZakatCalculator";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr").zakat;
  return { title: t.metaTitle, description: t.metaDescription, alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}/zakat`])) } };
}

/** Calculateur de zakat — quatre écoles sunnites, calcul entièrement dans le navigateur */
export default async function ZakatPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale).zakat;
  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden print:hidden">
        <div className="zellige-light pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-[1240px] px-5 pb-10 pt-12 lg:pb-12">
          <Kicker>{t.kicker}</Kicker>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ink">{t.title}</h1>
          <p className="mt-4 max-w-2xl text-[1.05rem] leading-relaxed text-ink-600">{t.lead}</p>
          <p className="mt-4 max-w-2xl border-s-2 border-gold ps-4 font-display text-[1.02rem] italic text-emerald">{t.verse}</p>
        </div>
      </section>
      <div className="mx-auto max-w-[1240px] px-5 pb-24">
        <h1 className="mb-4 hidden font-display text-2xl print:block">{t.title}</h1>
        <ZakatCalculator locale={locale} t={t} programHref={`/${locale}/formations`} />
      </div>
    </PublicShell>
  );
}
