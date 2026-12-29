import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle, BookOpen } from "lucide-react";
import { isLocale, locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { PublicShell } from "@/components/site/PublicShell";
import { Kicker } from "@/components/site/Ornaments";
import { FiqhAssistant } from "@/components/fiqh/FiqhAssistant";
import { BOOKS, BOOK_KEYS, shortTitle } from "@/lib/fiqh/books";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr").fiqh;
  return { title: t.metaTitle, description: t.metaDescription, alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}/fiqh`])) } };
}

/** Questions de fiqh malikite : assistant appuyé sur les grands livres de l'école (Mudawwana, Tahdhīb, Nawādir, Bayān…) */
export default async function FiqhPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale).fiqh;
  const keys = BOOK_KEYS;
  const bookNames = Object.fromEntries(keys.map((k) => [k, shortTitle(k)])) as Record<keyof typeof BOOKS, string>;
  const notes = t.bookNotes as Partial<Record<keyof typeof BOOKS, string>>;
  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden">
        <div className="zellige-light pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-[1000px] px-5 pb-8 pt-12">
          <Kicker>{t.kicker}</Kicker>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ink">{t.title}</h1>
          <p className="mt-4 max-w-2xl text-[1.05rem] leading-relaxed text-ink-600">{t.lead}</p>
        </div>
      </section>
      <div className="mx-auto max-w-[1000px] px-5 pb-24">
        <FiqhAssistant locale={locale} t={t} bookNames={bookNames} contactHref={`/${locale}/contact`} />

        <section aria-labelledby="fq-books" className="mt-16">
          <h2 id="fq-books" className="font-display text-[1.7rem] text-ink">{t.booksTitle}</h2>
          <p className="mt-2 max-w-2xl text-[.92rem] leading-relaxed text-ink-600">{t.booksLead}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {keys.map((k) => (
              <li key={k} className="flex gap-4 rounded-[20px] bg-parchment p-5 hairline">
                <span className="arch-sm grid h-14 w-12 shrink-0 place-items-center bg-emerald"><BookOpen className="h-5 w-5 text-gold-300" /></span>
                <span className="min-w-0">
                  <span lang="ar" dir="rtl" className="block font-amiri text-[1.3rem] leading-snug text-emerald">{BOOKS[k].ar}</span>
                  <span className="mt-0.5 block text-[.88rem] text-ink">{BOOKS[k].author[locale]}</span>
                  <span className="block text-[.78rem] text-ink-400">{t.bookDied.replace("{year}", String(BOOKS[k].died))}{notes[k] ? ` · ${notes[k]}` : ""}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="mt-8 rounded-[22px] border border-[rgba(155,59,46,.2)] bg-[#FBF3EF] p-5 text-[.88rem] leading-relaxed text-ink-600">
          <p className="mb-1.5 flex items-center gap-2 font-semibold text-[#8A3428]"><AlertTriangle className="h-4 w-4" />{t.disclaimerTitle}</p>
          <p>{t.disclaimer}</p>
          <p className="mt-2 text-[.8rem] text-ink-400">{t.ocrNote}</p>
        </aside>
      </div>
    </PublicShell>
  );
}
