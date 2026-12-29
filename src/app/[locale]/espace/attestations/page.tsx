import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Award, Download, ShieldCheck } from "lucide-react";
import { isLocale, locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate } from "@/lib/l10n";
import { learnerScope } from "@/lib/teaching/guard";
import { getCertificates } from "@/lib/exams/queries";
import { certificateSubject, verifyUrl } from "@/lib/certificates/content";
import { PublicShell } from "@/components/site/PublicShell";
import { Khatam } from "@/components/site/Ornaments";
import { PageHero, SampleNote } from "@/components/ui";
import { SpaceTabs } from "@/components/scheduling/ui";
import { CopyLink } from "@/components/exams/CopyLink";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").certs.title, robots: { index: false } };
}

const LANG_LABEL = { fr: "FR", ar: "ع", en: "EN" } as const;

export default async function MyCertificates({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const k = t.certs;
  const { demo, me } = await learnerScope(locale, `/${locale}/espace/attestations`);
  const certs = await getCertificates({ learnerId: me });

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={t.learnerSchedule.kicker} title={k.title} lead={k.lead}>
        <SpaceTabs locale={locale} t={t} current="certificates" />
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto max-w-[1100px] space-y-6 px-5 pb-24">
        {certs.map((c) => (
          <article key={c.id} className={`relative grid overflow-hidden rounded-[26px] bg-parchment hairline md:grid-cols-[220px_1fr] ${c.revoked ? "opacity-60" : ""}`}>
            <div className="relative flex flex-col items-center justify-center gap-3 bg-emerald px-6 py-8 text-center text-parchment">
              <span className="zellige pointer-events-none absolute inset-0 opacity-[.08]" />
              <span className="arch relative grid h-24 w-20 place-items-center bg-parchment/10 text-gold-300"><Award className="h-9 w-9" /></span>
              {c.mention && <span className="relative rounded-full bg-gold px-3 py-0.5 text-[.8rem] font-semibold text-ink">{k.mention[c.mention]}</span>}
              {c.percent !== null && <span className="relative font-display text-[1.6rem] text-gold-300" dir="ltr">{c.percent} %</span>}
            </div>
            <div className="relative p-7">
              <span className="pointer-events-none absolute end-6 top-6 text-gold/30"><Khatam className="h-12 w-12" /></span>
              <p className="text-[.8rem] font-medium text-gold-600">{k.kind[c.kind]}</p>
              <h2 className="mt-1 font-display text-[1.6rem] leading-snug text-ink">{certificateSubject(c, locale, t)}</h2>
              <p className="mt-2 text-[.92rem] text-ink-600">{c.learner_name}</p>
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[.84rem] text-ink-600">
                <div><dt className="inline text-ink-400">{k.issued} </dt><dd className="inline">{formatDate(c.issued_at, locale)}</dd></div>
                <div><dt className="inline text-ink-400">{k.serial} </dt><dd className="inline" dir="ltr">{c.serial}</dd></div>
                <div className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-emerald" /><dd className="inline tabular-nums" dir="ltr">{c.verify_code}</dd></div>
                {c.revoked && <div className="font-medium text-[#9B3B2E]">{k.revoked}</div>}
              </dl>
              {!c.revoked && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <a href={`/api/certificates/${c.id}/pdf?locale=${locale}&download=1`} className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.88rem] font-medium text-parchment"><Download className="h-4 w-4" />{k.download}</a>
                  <span className="inline-flex rounded-full p-1 hairline">
                    {locales.map((l) => <a key={l} href={`/api/certificates/${c.id}/pdf?locale=${l}`} target="_blank" rel="noopener" lang={l} className="rounded-full px-2.5 py-1 text-[.78rem] text-ink-600 hover:bg-parchment-100 hover:text-emerald">PDF {LANG_LABEL[l]}</a>)}
                  </span>
                  <CopyLink url={verifyUrl(c, locale)} label={k.copy} done={k.copied} />
                </div>
              )}
            </div>
          </article>
        ))}
        {!certs.length && <p className="rounded-[22px] bg-parchment-100 p-10 text-center text-ink-600">{k.none}</p>}
      </section>
    </PublicShell>
  );
}
