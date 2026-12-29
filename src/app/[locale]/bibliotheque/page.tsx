import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getDisciplines, getLibrary } from "@/lib/content/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero, SampleNote } from "@/components/ui";
import { LibraryExplorer } from "@/components/library/LibraryExplorer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr");
  return { title: t.site.nav.library, description: t.libraryPage.lead };
}

export default async function LibraryPage({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ type?: string; discipline?: string; niveau?: string; langue?: string; q?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const initial = await searchParams;
  const t = getMessages(locale);
  const [items, disciplines] = await Promise.all([getLibrary(), getDisciplines()]);
  return (
    <PublicShell locale={locale} current="library">
      <PageHero kicker={t.libraryPage.kicker} title={t.libraryPage.title} lead={t.libraryPage.lead} watermark="المكتبة">
        {items.some((i) => i.is_sample) && <p className="mt-4"><SampleNote>{t.site.sample}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto max-w-[1240px] px-5 pb-24">
        <LibraryExplorer items={items} disciplines={disciplines} locale={locale} t={t.libraryPage} common={t.common} initial={initial} />
      </section>
    </PublicShell>
  );
}
