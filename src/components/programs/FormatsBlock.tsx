import Link from "next/link";
import { ArrowRight, ShieldCheck, Video } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { Flip } from "@/components/site/Ornaments";
import { Reveal } from "@/components/ui/client";

function Seats({ n }: { n: number }) {
  return (
    <div className="flex h-14 flex-wrap content-center items-center gap-1.5" aria-hidden="true">
      <i className="h-6 w-6 rounded-full bg-gold ring-4 ring-gold/15" />
      <i className="mx-1 h-px w-4 bg-gold/50" />
      {Array.from({ length: n }).map((_, i) => <i key={i} className="h-4 w-4 rounded-full bg-emerald" style={{ opacity: n > 2 && i >= 5 ? 0.35 : 1 }} />)}
    </div>
  );
}

/** Les formats de cours 1/1, 1/2, 5–10 et la classe virtuelle */
export function FormatsBlock({ locale, t }: { locale: Locale; t: Messages }) {
  const f = t.home.formats;
  const items = [
    { key: "individual", name: t.common.formats.individual, ratio: t.common.ratio.individual, d: f.items.individual, n: 1 },
    { key: "pair", name: t.common.formats.pair, ratio: t.common.ratio.pair, d: f.items.pair, n: 2 },
    { key: "group", name: t.common.formats.group, ratio: t.common.ratio.group, d: f.items.group, n: 10 },
    { key: "virtual", name: f.virtual, ratio: "Live", d: f.items.virtual, n: 0 },
  ];
  return (
    <div className="grid gap-10 rounded-[28px] bg-parchment-100 p-7 hairline md:p-10 lg:grid-cols-[.8fr_1.2fr]">
      <Reveal>
        <h3 className="font-display text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight">{f.title}</h3>
        <p className="mt-4 text-ink-600">{f.lead}</p>
        <Link href={`/${locale}/tarifs`} className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment shadow-leaf hover:bg-emerald-700">
          {f.plans}<ArrowRight className={`h-4 w-4 ${Flip}`} />
        </Link>
        <p className="mt-4 flex items-center gap-2.5 text-[.85rem] text-ink-600"><ShieldCheck className="h-4 w-4 shrink-0 text-gold-600" />{f.pay}</p>
      </Reveal>
      <div className="grid gap-px overflow-hidden rounded-2xl bg-gold/25 sm:grid-cols-2">
        {items.map((it, i) => (
          <Reveal key={it.key} delay={i * 90} className="bg-parchment p-6 transition-colors hover:bg-parchment-100">
            {it.n ? <Seats n={it.n} /> : (
              <div className="flex h-14 items-center gap-2" aria-hidden="true">
                <span className="grid h-11 w-14 place-items-center rounded-lg bg-emerald text-gold-300"><Video className="h-5 w-5" /></span>
                <span className="grid grid-cols-3 gap-1">{Array.from({ length: 6 }).map((_, j) => <i key={j} className="h-3 w-4 rounded-[3px] bg-emerald/20" />)}</span>
              </div>
            )}
            <div className="mt-4 flex items-baseline justify-between gap-3">
              <h4 className="font-display text-[1.3rem]">{it.name}</h4>
              <span className="whitespace-nowrap font-display text-[1.05rem] italic text-gold-600" dir="ltr">{it.ratio}</span>
            </div>
            <p className="mt-2 text-[.9rem] leading-relaxed text-ink-600">{it.d}</p>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
