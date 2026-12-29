import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Pin } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getNews, getNotices } from "@/lib/content/queries";
import type { NewsCategory } from "@/lib/content/types";
import { formatDate, pick } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { FilterLink, PageHero, SampleNote } from "@/components/ui";
import { NewsList, NoticeBoard } from "@/components/news/NewsList";
import { Flip } from "@/components/site/Ornaments";

export const dynamic = "force-dynamic";
const CATS: NewsCategory[] = ["announcement", "communique", "pedagogy", "minbar"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr");
  return { title: t.site.nav.news, description: t.newsPage.lead };
}

export default async function NewsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ categorie?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { categorie } = await searchParams;
  const t = getMessages(locale);
  const n = t.newsPage;
  const [all, notices] = await Promise.all([getNews(), getNotices()]);
  const cat = CATS.find((c) => c === categorie);
  const list = cat ? all.filter((p) => p.category === cat) : all;
  const pinned = !cat ? list.find((p) => p.is_pinned) : undefined;
  const rest = list.filter((p) => p !== pinned);

  return (
    <PublicShell locale={locale} current="news">
      <PageHero kicker={n.kicker} title={n.title} lead={n.lead} watermark="الأخبار">
        <div className="mt-8 flex flex-wrap gap-2">
          <FilterLink href={`/${locale}/actualites`} active={!cat}>{t.common.all}</FilterLink>
          {CATS.map((c) => <FilterLink key={c} href={`/${locale}/actualites?categorie=${c}`} active={cat === c}>{n.categories[c]}</FilterLink>)}
        </div>
      </PageHero>

      <section className="mx-auto max-w-[1240px] px-5 pb-24">
        {pinned && (
          <Link href={`/${locale}/actualites/${pinned.slug}`} className="group relative mb-8 grid overflow-hidden rounded-[28px] bg-emerald text-parchment shadow-leaf md:grid-cols-[1fr_auto]">
            <div className="zellige-light pointer-events-none absolute inset-0 opacity-[.08]" />
            <span className="frame-gold" />
            <div className="relative p-8 md:p-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-[.75rem] font-semibold text-ink"><Pin className="h-3 w-3" />{n.pinned}</span>
              <h2 className="mt-4 font-display text-[clamp(1.7rem,3vw,2.4rem)] leading-tight">{pick(pinned.title, locale)}</h2>
              <p className="mt-3 max-w-2xl text-parchment/75">{pick(pinned.excerpt, locale)}</p>
              <p className="mt-6 inline-flex items-center gap-2 font-medium text-gold-300">{t.common.readMore}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} /></p>
            </div>
            <div className="relative hidden w-56 place-items-center border-s border-gold/25 md:grid">
              <span className="text-center">
                <span className="block font-display text-[4rem] leading-none" dir="ltr">{formatDate(pinned.published_at, locale, { day: "numeric" })}</span>
                <span className="mt-2 block text-[.9rem] text-gold-300">{formatDate(pinned.published_at, locale, { month: "long", year: "numeric" })}</span>
              </span>
            </div>
          </Link>
        )}
        <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div>
            {rest.length ? <NewsList posts={rest} locale={locale} t={t} /> : <p className="rounded-2xl bg-parchment-100 p-10 text-center text-ink-400">{n.empty}</p>}
            {list.some((p) => p.is_sample) && <p className="mt-4"><SampleNote>{t.site.sample}</SampleNote></p>}
          </div>
          <div className="lg:sticky lg:top-24 lg:self-start"><NoticeBoard notices={notices} locale={locale} t={t} /></div>
        </div>
      </section>
    </PublicShell>
  );
}
