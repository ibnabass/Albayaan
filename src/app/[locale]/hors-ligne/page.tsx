import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { CalendarDays, RotateCcw, WifiOff } from "lucide-react";
import { isLocale, locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { ArchLine } from "@/components/site/Ornaments";

export const dynamic = "force-static";
export function generateStaticParams() { return locales.map((locale) => ({ locale })); }
export const metadata: Metadata = { robots: { index: false } };

/** Page affichée par l'application quand il n'y a pas de connexion (mise en cache par le service worker) */
export default async function Offline({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const o = t.app.offline;
  return (
    <main id="contenu" className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-page px-6 py-16 text-center">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
      <div className="relative max-w-md">
        <p className="font-display text-[1.05rem] text-emerald">{t.site.brand}</p>
        <div className="relative mx-auto mt-8 grid h-[150px] w-[122px] place-items-center arch bg-emerald">
          <ArchLine className="text-gold/60" inset={7} />
          <WifiOff className="h-11 w-11 text-gold" strokeWidth={1.4} />
        </div>
        <h1 className="mt-8 font-display text-[2rem] leading-tight text-ink">{o.title}</h1>
        <p className="mt-3 leading-relaxed text-ink-600">{o.lead}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {/* Lien simple : le navigateur recharge la page demandée dès que le réseau revient */}
          <a href="" className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf"><RotateCcw className="h-4 w-4" />{o.retry}</a>
          <Link href={`/${locale}/espace/emploi-du-temps`} className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-medium text-emerald hairline"><CalendarDays className="h-4 w-4" />{o.schedule}</Link>
        </div>
        <p className="mt-6 text-[.84rem] text-ink-400">{o.hint}</p>
      </div>
    </main>
  );
}
