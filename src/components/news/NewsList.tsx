import Link from "next/link";
import { ArrowUpRight, Bell, Pin } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { NewsPost, Notice } from "@/lib/content/types";
import { formatDate, pick } from "@/lib/l10n";
import { Flip } from "@/components/site/Ornaments";

/** Ligne d'actualité : grande date, catégorie, titre, chapeau */
export function NewsRow({ post, locale, t }: { post: NewsPost; locale: Locale; t: Messages }) {
  return (
    <Link href={`/${locale}/actualites/${post.slug}`} className="group grid gap-4 bg-parchment p-6 transition-colors hover:bg-parchment-100 sm:grid-cols-[110px_1fr_auto] sm:items-center">
      <div>
        <span className="block font-display text-[2rem] leading-none text-emerald" dir="ltr" style={{ textAlign: "start" }}>{formatDate(post.published_at, locale, { day: "numeric" })}</span>
        <span className="text-[.8rem] text-ink-400">{formatDate(post.published_at, locale, { month: "long", year: "numeric" })}</span>
      </div>
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-0.5 text-[.74rem] font-medium text-gold-600">
          {post.is_pinned && <Pin className="h-3 w-3" />}{t.newsPage.categories[post.category]}
        </span>
        <h3 className="mt-2 font-display text-[1.2rem] leading-snug text-ink transition-colors group-hover:text-emerald">{pick(post.title, locale)}</h3>
        <p className="mt-1 text-[.9rem] text-ink-600">{pick(post.excerpt, locale)}</p>
      </div>
      <ArrowUpRight className={`hidden h-5 w-5 text-gold-600 transition-transform group-hover:-translate-y-0.5 sm:block ${Flip}`} />
    </Link>
  );
}

export function NewsList({ posts, locale, t }: { posts: NewsPost[]; locale: Locale; t: Messages }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-[24px] bg-gold/25 hairline">
      {posts.map((p) => <NewsRow key={p.slug} post={p} locale={locale} t={t} />)}
    </div>
  );
}

/** Tableau d'affichage (encre + filigrane) */
export function NoticeBoard({ notices, locale, t }: { notices: Notice[]; locale: Locale; t: Messages }) {
  if (!notices.length) return null;
  return (
    <aside className="relative overflow-hidden rounded-[24px] bg-ink p-7 text-parchment">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
      <span className="frame-gold" />
      <h3 className="relative flex items-center gap-2.5 font-display text-[1.35rem]"><Bell className="h-5 w-5 text-gold" />{t.newsPage.board}</h3>
      <ul className="relative mt-6 space-y-3">
        {notices.map((n, i) => (
          <li key={n.id} className="flex gap-3 rounded-xl bg-parchment/[.05] p-4 hairline">
            <span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gold" style={{ opacity: 1 - i * 0.22 }} />
            <span className="text-[.92rem] leading-relaxed text-parchment/85">{pick(n.text, locale)}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
