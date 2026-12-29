import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { isLocale, type Locale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { env } from "@/lib/env";
import { formatDate } from "@/lib/l10n";
import { LEGAL, LEGAL_SLUGS, LEGAL_UPDATED, type LegalPage } from "@/content/legal";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/ui";

const TODO: Record<Locale, string> = { fr: "à compléter", ar: "يُستكمل", en: "to be completed" };

/** Remplace les marqueurs {entity}, {address}… par les informations légales configurées */
function fill(text: string, locale: Locale) {
  const host = env.siteUrl.replace(/^https?:\/\//, "");
  const values: Record<string, string> = {
    site: host, entity: env.legal.entity, status: env.legal.status, registration: env.legal.registration,
    address: env.legal.address, director: env.legal.director, email: env.contact.email, privacyEmail: env.legal.privacyEmail,
    phone: env.contact.phone ? ` · ${env.contact.phone}` : "", vat: env.legal.vat, mediator: env.legal.mediator,
  };
  const optional = new Set(["phone", "vat"]);
  return text.split(/(\{\w+\})/).map((part, i) => {
    const m = part.match(/^\{(\w+)\}$/);
    if (!m) return part;
    const v = values[m[1]];
    if (v) return <bdi key={i}>{v}</bdi>;
    if (optional.has(m[1])) return null;
    return <mark key={i} className="rounded bg-gold/[.12] px-1 text-gold-600">[{TODO[locale]}]</mark>;
  });
}

export async function legalMetadata(params: Promise<{ locale: string }>, page: LegalPage): Promise<Metadata> {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "fr";
  return { title: LEGAL[l][page].title, alternates: { languages: { fr: `/fr/${LEGAL_SLUGS[page]}`, ar: `/ar/${LEGAL_SLUGS[page]}`, en: `/en/${LEGAL_SLUGS[page]}` } } };
}

export async function LegalView({ params, page }: { params: Promise<{ locale: string }>; page: LegalPage }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const doc = LEGAL[locale][page];
  const t = getMessages(locale);
  const others = (Object.keys(LEGAL_SLUGS) as LegalPage[]).filter((p) => p !== page);
  return (
    <PublicShell locale={locale}>
      <PageHero kicker={t.site.legal.kicker} title={doc.title} lead={doc.lead.replace("{site}", env.siteUrl.replace(/^https?:\/\//, ""))} />
      <section className="mx-auto grid max-w-[1240px] gap-10 px-5 pb-24 lg:grid-cols-[230px_minmax(0,840px)] lg:gap-14">
        <nav aria-label={doc.title} className="lg:sticky lg:top-28 lg:self-start">
          <ol className="hidden space-y-2 text-[.86rem] lg:block">
            {doc.sections.map((s, i) => <li key={s.h}><a href={`#s${i + 1}`} className="ink-link text-ink-600 hover:text-emerald">{s.h}</a></li>)}
          </ol>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[.82rem] lg:mt-6 lg:block lg:space-y-1.5 lg:border-t lg:border-gold/25 lg:pt-4">
            {others.map((p) => <Link key={p} href={`/${locale}/${LEGAL_SLUGS[p]}`} className="block text-emerald hover:underline">{LEGAL[locale][p].title}</Link>)}
          </div>
        </nav>
        <article className="relative rounded-[26px] bg-parchment p-7 hairline sm:p-10">
          <span className="frame-gold" />
          {doc.sections.map((s, i) => (
            <section key={s.h} id={`s${i + 1}`} className="relative scroll-mt-28 [&+&]:mt-9">
              <h2 className="flex items-baseline gap-3 font-display text-[1.4rem] text-ink">
                <span className="font-display text-[.95rem] text-gold-600 tabular-nums">{String(i + 1).padStart(2, "0")}</span>{s.h}</h2>
              <div className="mt-3 space-y-2.5 text-[.98rem] leading-relaxed text-ink-600">
                {s.p.map((para, j) => (para.trim() === "{vat}" && !env.legal.vat ? null : <p key={j}>{fill(para, locale)}</p>))}
              </div>
            </section>
          ))}
          <p className="relative mt-10 border-t border-gold/25 pt-4 text-[.8rem] text-ink-400">{t.site.legal.updated} {formatDate(LEGAL_UPDATED, locale)}</p>
        </article>
      </section>
    </PublicShell>
  );
}
