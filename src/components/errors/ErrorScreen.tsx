import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { ERRORS } from "@/i18n/errors";
import { ArchLine, Flip, Khatam } from "@/components/site/Ornaments";

/** Écran d'erreur dans la charte : arche émeraude, khatam doré, filigrane. Utilisable côté serveur et navigateur. */
export function ErrorScreen({ locale, kind, digest, onRetry }: { locale: Locale; kind: "404" | "500"; digest?: string; onRetry?: () => void }) {
  const t = ERRORS[locale];
  const nf = kind === "404";
  return (
    <main id="contenu" className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-page px-5 py-16">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
      <div className="relative max-w-xl text-center">
        <Link href={`/${locale}`} className="inline-flex items-center gap-2 font-display text-[1.05rem] text-emerald">{t.brand}</Link>
        <div className="relative mx-auto mt-10 grid h-[168px] w-[136px] place-items-center arch bg-emerald">
          <ArchLine className="text-gold/60" inset={8} />
          {nf
            ? <span className="font-display text-[2.6rem] leading-none text-gold tabular-nums" dir="ltr">404</span>
            : <Khatam className="h-14 w-14 text-gold" sw={1.2} />}
        </div>
        <p className="mt-8 text-[.78rem] font-semibold uppercase tracking-[.22em] text-gold-600">{nf ? t.nfKicker : t.errKicker}</p>
        <h1 className="mt-3 font-display text-[clamp(2rem,5vw,2.8rem)] leading-tight text-ink">{nf ? t.nfTitle : t.errTitle}</h1>
        <p className="mx-auto mt-4 max-w-md text-[1.02rem] leading-relaxed text-ink-600">{nf ? t.nfLead : t.errLead}</p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700">
              <RotateCcw className="h-4 w-4" />{t.retry}
            </button>
          )}
          <Link href={`/${locale}`} className={`inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-medium ${onRetry ? "text-emerald hairline hover:bg-emerald/5" : "bg-emerald text-parchment shadow-leaf hover:bg-emerald-700"}`}>
            {t.home}<ArrowRight className={`h-4 w-4 ${Flip}`} />
          </Link>
          {nf && <Link href={`/${locale}/formations`} className="rounded-full px-6 py-3.5 font-medium text-emerald hairline hover:bg-emerald/5">{t.programs}</Link>}
          <Link href={`/${locale}/contact`} className="ink-link px-3 py-3.5 text-[.92rem] text-ink-600">{t.contact}</Link>
        </div>
        {digest && <p className="mt-10 text-[.78rem] text-ink-400">{t.ref} <span dir="ltr" className="font-mono">{digest}</span></p>}
      </div>
      <p aria-hidden="true" className="pointer-events-none absolute -bottom-[.3em] left-0 right-0 select-none text-center font-amiri text-[clamp(6rem,22vw,16rem)] leading-none text-emerald/[.05]">البيان</p>
    </main>
  );
}
