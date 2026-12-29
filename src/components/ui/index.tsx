/**
 * Briques éditoriales partagées (serveur) — charte « Manuscrit Contemporain ».
 */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ArchLine, Flip, Khatam, Kicker } from "@/components/site/Ornaments";

export function SampleNote({ children, light }: { children: React.ReactNode; light?: boolean }) {
  return <span className={`text-[.78rem] italic ${light ? "text-parchment/50" : "text-ink-400"}`}>{children}</span>;
}

/** En-tête de section : petit titre + titre éditorial + chapeau + lien éventuel */
export function SectionHead({ kicker, title, lead, href, action, sample, light, center }: {
  kicker?: string; title: string; lead?: string; href?: string; action?: string; sample?: string; light?: boolean; center?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-6 ${center ? "justify-center text-center" : ""}`}>
      <div className={`max-w-2xl ${center ? "mx-auto" : ""}`}>
        {kicker && <div className={center ? "flex justify-center" : ""}><Kicker light={light}>{kicker}</Kicker></div>}
        <h2 className={`font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] ${light ? "text-parchment" : "text-ink"}`}>{title}</h2>
        {lead && <p className={`mt-4 leading-relaxed ${light ? "text-parchment/70" : "text-ink-600"}`}>{lead}</p>}
      </div>
      {(sample || (href && action)) && (
        <div className="flex flex-wrap items-center gap-5">
          {sample && <SampleNote light={light}>{sample}</SampleNote>}
          {href && action && (
            <Link href={href} className={`ink-link inline-flex items-center gap-2 text-[.9rem] font-medium ${light ? "text-gold-300" : "text-emerald"}`}>
              {action}<ArrowRight className={`h-4 w-4 ${Flip}`} />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/** En-tête des pages intérieures, avec un mot arabe en filigrane */
export function PageHero({ kicker, title, lead, watermark, children }: { kicker: string; title: string; lead?: string; watermark?: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden pb-14 pt-14 lg:pb-16 lg:pt-20">
      <div className="zellige pointer-events-none absolute inset-y-0 end-0 w-[60%] opacity-[.08] [mask-image:linear-gradient(to_left,black,transparent)] rtl:[mask-image:linear-gradient(to_right,black,transparent)]" />
      <div className="pointer-events-none absolute -top-32 end-[8%] h-[420px] w-[420px] rounded-full bg-gold/10 blur-3xl" />
      {watermark && <span aria-hidden="true" className="pointer-events-none absolute -bottom-10 end-4 select-none font-amiri text-[clamp(6rem,16vw,12rem)] leading-none text-emerald/[.06]">{watermark}</span>}
      <div className="relative mx-auto max-w-[1240px] animate-fadeUp px-5">
        <Kicker>{kicker}</Kicker>
        <h1 className="max-w-3xl font-display text-[clamp(2.4rem,5vw,4rem)] font-medium leading-[1.04] tracking-[-.015em] text-ink">{title}</h1>
        {lead && <p className="mt-6 max-w-2xl text-[1.06rem] leading-relaxed text-ink-600">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

/** Arche brisée contenant une lettre (monogramme) — cartes enseignants, conférenciers */
export function ArchMonogram({ letter, className = "", size = "lg", tone = "emerald" }: { letter?: string | null; className?: string; size?: "sm" | "md" | "lg"; tone?: "emerald" | "gold" }) {
  const box = size === "sm" ? "h-[72px] w-[60px]" : size === "md" ? "h-[120px] w-[100px]" : "aspect-[3/4] w-full";
  const text = size === "sm" ? "text-[2rem]" : size === "md" ? "text-[3.6rem]" : "text-[clamp(5rem,9vw,7rem)]";
  return (
    <div className={`relative arch overflow-hidden ${tone === "gold" ? "bg-gold/15" : "bg-emerald"} ${box} ${className}`}>
      <div className="zellige-light absolute inset-0 opacity-[.1] transition-transform duration-[2s] group-hover:scale-110" />
      <ArchLine className={`${tone === "gold" ? "text-gold/60" : "text-gold/40"} transition-colors duration-500 group-hover:text-gold`} inset={size === "sm" ? 5 : 12} />
      {size === "lg" && <div className="absolute inset-0 bg-gradient-to-t from-emerald-900/80 via-transparent to-transparent" />}
      <span className={`absolute inset-0 grid place-items-center font-amiri ${text} ${tone === "gold" ? "text-gold-600" : "text-gold/90"} ${size === "lg" ? "pb-10" : ""} transition-transform duration-700 group-hover:scale-105`}>
        {letter ?? <Khatam className="h-1/3 w-1/3" sw={1.2} />}
      </span>
    </div>
  );
}

export function Pill({ children, tone = "light" }: { children: React.ReactNode; tone?: "light" | "dark" | "gold" }) {
  const c = tone === "dark" ? "bg-parchment/10 text-gold-300" : tone === "gold" ? "bg-gold/15 text-gold-600" : "bg-parchment-100 text-ink-600 hairline";
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[.78rem] ${c}`}>{children}</span>;
}

/** Lien de filtre (navigation par paramètres d'URL : partageable et indexable) */
export function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} scroll={false} aria-current={active ? "true" : undefined}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[.85rem] font-medium transition-all ${active ? "bg-emerald text-parchment shadow-leaf" : "text-ink-600 hairline hover:bg-parchment-100"}`}>
      {children}
    </Link>
  );
}
