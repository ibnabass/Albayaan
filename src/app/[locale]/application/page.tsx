import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { BellRing, BookOpenText, CalendarClock, Download, GraduationCap, MonitorSmartphone, ShieldCheck, Video, WifiOff } from "lucide-react";
import { isLocale, locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { env } from "@/lib/env";
import { PublicShell } from "@/components/site/PublicShell";
import { ArchLine, Kicker } from "@/components/site/Ornaments";
import { InstallCard } from "@/components/app/InstallCard";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const a = getMessages(isLocale(locale) ? locale : "fr").app.page;
  return { title: a.metaTitle, description: a.lead, alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}/application`])) } };
}

const FEATURE_ICONS = [Video, CalendarClock, BellRing, GraduationCap, BookOpenText, WifiOff] as const;

export default async function AppPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const a = t.app.page;
  const qrSvg = await QRCode.toString(`${env.siteUrl}/${locale}/application`, { type: "svg", margin: 0, color: { dark: "#0D4A3E", light: "#FFFFFF" } });

  return (
    <PublicShell locale={locale}>
      {/* Présentation */}
      <section className="relative overflow-hidden">
        <div className="zellige-light pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-16 pt-14 lg:grid-cols-[1.1fr_.9fr] lg:pb-24">
          <div>
            <Kicker>{a.kicker}</Kicker>
            <h1 className="font-display text-[clamp(2.3rem,5.5vw,4rem)] leading-[1.05] text-ink">{a.title}</h1>
            <p className="mt-5 max-w-xl text-[1.08rem] leading-relaxed text-ink-600">{a.lead}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#installer" className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700"><Download className="h-4 w-4" />{a.cta}</a>
              <Link href={`/${locale}/espace`} className="rounded-full px-6 py-3.5 font-medium text-emerald hairline hover:bg-emerald/5">{a.open}</Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[.86rem] text-ink-600">
              {a.badges.map((b) => <li key={b} className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold-600" />{b}</li>)}
            </ul>
          </div>

          {/* Téléphone */}
          <div className="relative mx-auto w-[min(300px,78vw)]">
            <div aria-hidden="true" className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgba(120,138,132,.22),transparent)]" />
            <div className="relative rounded-[46px] bg-ink p-[10px] shadow-[0_40px_80px_-30px_rgba(8,48,42,.55)] ring-1 ring-gold/30">
              <div className="absolute left-1/2 top-[14px] z-10 h-[22px] w-[90px] -translate-x-1/2 rounded-full bg-ink" />
              <div className="overflow-hidden rounded-[37px] bg-parchment">
                <img src={`/app/apercu-${locale}.jpg`} alt={a.shotAlt} width={390} height={844} className="block h-auto w-full" />
              </div>
            </div>
            <div className="absolute -bottom-5 -start-8 hidden items-center gap-3 rounded-2xl bg-parchment p-3 pe-4 shadow-leaf hairline sm:flex">
              <img src="/icons/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 rounded-xl" />
              <div><p className="text-[.82rem] font-medium text-ink">{t.site.brand}</p><p className="text-[.72rem] text-ink-400">{a.homeScreen}</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* Ce que permet l'application */}
      <section className="mx-auto max-w-[1240px] px-5 py-16">
        <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.5rem)] text-ink">{a.featuresTitle}</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {a.features.map((f, i) => {
            const Icon = FEATURE_ICONS[i] ?? ShieldCheck;
            return (
              <li key={f.title} className="relative overflow-hidden rounded-[24px] bg-parchment p-6 hairline">
                <span className="grid h-12 w-10 place-items-center arch bg-emerald text-gold-300"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-4 font-display text-[1.25rem] text-ink">{f.title}</h3>
                <p className="mt-1.5 text-[.92rem] leading-relaxed text-ink-600">{f.text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Installer */}
      <section id="installer" className="scroll-mt-24 bg-parchment-100/70 py-16">
        <div className="mx-auto max-w-[1240px] px-5">
          <div className="flex items-center gap-3"><MonitorSmartphone className="h-6 w-6 text-gold-600" /><h2 className="font-display text-[clamp(1.8rem,3.5vw,2.5rem)] text-ink">{a.installTitle}</h2></div>
          <p className="mt-2 max-w-2xl text-ink-600">{a.installLead}</p>
          <div className="mt-8"><InstallCard labels={t.app.install} qrSvg={qrSvg} /></div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {(["ios", "android", "desktop"] as const).map((p) => (
              <div key={p} className="relative rounded-[22px] bg-parchment p-6 hairline">
                <h3 className="font-display text-[1.15rem] text-ink">{t.app.install[p].title}</h3>
                <ol className="mt-3 list-decimal space-y-1.5 ps-5 text-[.88rem] leading-relaxed text-ink-600 marker:text-gold-600">
                  {t.app.install[p].steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Questions */}
      <section className="mx-auto max-w-[900px] px-5 py-16">
        <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.5rem)] text-ink">{a.faqTitle}</h2>
        <div className="mt-6 divide-y divide-gold/20 rounded-[24px] bg-parchment hairline">
          {a.faq.map((q) => (
            <details key={q.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[1.1rem] text-ink [&::-webkit-details-marker]:hidden">
                {q.q}<span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-gold-600 hairline transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-[.94rem] leading-relaxed text-ink-600">{q.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="relative mx-5 mb-20 overflow-hidden rounded-[32px] bg-emerald px-6 py-14 text-center text-parchment lg:mx-auto lg:max-w-[1200px]">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.08]" />
        <div className="relative mx-auto grid h-[92px] w-[76px] place-items-center arch bg-emerald-900"><ArchLine className="text-gold/60" inset={6} /><img src="/icons/badge-96.png" alt="" width={36} height={36} className="h-9 w-9 opacity-90" /></div>
        <p className="relative mt-6 font-display text-[clamp(1.6rem,3vw,2.2rem)]">{a.closing}</p>
        <a href="#installer" className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 font-medium text-ink"><Download className="h-4 w-4" />{a.cta}</a>
      </section>
    </PublicShell>
  );
}
