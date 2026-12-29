import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getNews, getNewsPost } from "@/lib/content/queries";
import { formatDate, pick, pickList } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Khatam } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { NewsList } from "@/components/news/NewsList";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const l = isLocale(locale) ? locale : "fr";
  const post = await getNewsPost(slug);
  return post ? { title: pick(post.title, l), description: pick(post.excerpt, l) } : {};
}

export default async function NewsPostPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const post = await getNewsPost(slug);
  if (!post) notFound();
  const t = getMessages(locale);
  const related = (await getNews()).filter((p) => p.slug !== post.slug).slice(0, 3);
  const body = pickList(post.body, locale);

  return (
    <PublicShell locale={locale} current="news">
      <article className="relative overflow-hidden px-5 pb-16 pt-12">
        <div className="zellige pointer-events-none absolute inset-x-0 top-0 h-80 opacity-[.06] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative mx-auto max-w-[760px]">
          <Link href={`/${locale}/actualites`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{t.newsPage.back}</Link>
          <p className="mt-10 flex flex-wrap items-center gap-3 text-[.85rem]">
            <span className="rounded-full bg-gold/15 px-3 py-1 font-medium text-gold-600">{t.newsPage.categories[post.category]}</span>
            <span className="text-ink-400">{t.newsPage.published} {formatDate(post.published_at, locale)}</span>
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.1rem,4.4vw,3.3rem)] font-medium leading-[1.08] text-ink">{pick(post.title, locale)}</h1>
          <p className="mt-5 text-[1.15rem] leading-relaxed text-ink-600">{pick(post.excerpt, locale)}</p>
          <div className="my-10 flex items-center gap-4 text-gold/70" aria-hidden="true"><span className="h-px flex-1 bg-gold/30" /><Khatam className="h-5 w-5" sw={1.3} /><span className="h-px flex-1 bg-gold/30" /></div>
          <div className="space-y-6 text-[1.08rem] leading-[1.85] text-ink">
            {body.map((para, i) => (
              <p key={i} className={i === 0 && locale !== "ar" ? "first-letter:float-start first-letter:me-3 first-letter:font-display first-letter:text-[3.6rem] first-letter:leading-[.85] first-letter:text-gold-600" : ""}>{para}</p>
            ))}
          </div>
          {post.is_sample && <p className="mt-8"><SampleNote>{t.site.sample}</SampleNote></p>}
        </div>
      </article>
      {related.length > 0 && (
        <section className="bg-parchment-100/60 py-16 hairline-t">
          <div className="mx-auto max-w-[1240px] px-5">
            <h2 className="font-display text-[1.8rem] text-ink">{t.newsPage.related}</h2>
            <div className="mt-8"><NewsList posts={related} locale={locale} t={t} /></div>
          </div>
        </section>
      )}
    </PublicShell>
  );
}
