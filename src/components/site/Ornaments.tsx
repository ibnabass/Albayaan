/** Ornements de la charte « Manuscrit Contemporain » */
export const Flip = "rtl:-scale-x-100";

export function Khatam({ className = "", sw = 1 }: { className?: string; sw?: number }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth={sw} aria-hidden="true">
      <rect x="11" y="11" width="26" height="26" />
      <rect x="11" y="11" width="26" height="26" transform="rotate(45 24 24)" />
      <circle cx="24" cy="24" r="6.5" />
      <circle cx="24" cy="24" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ArchLine({ className = "", inset = 12 }: { className?: string; inset?: number }) {
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true" className={`pointer-events-none absolute ${className}`}
      style={{ inset, width: `calc(100% - ${inset * 2}px)`, height: `calc(100% - ${inset * 2}px)` }}>
      <path d="M1 399V152C1 74 68 24 150 2C232 24 299 74 299 152V399" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Kicker({ children, light }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`mb-4 flex items-center gap-2.5 text-[.9rem] font-medium ${light ? "text-gold-300" : "text-gold-600"}`}>
      <Khatam className="h-4 w-4" sw={1.5} />{children}
    </p>
  );
}

export function Logo({ brand, sub, showLatin = true, light = false }: { brand: string; sub?: string; showLatin?: boolean; light?: boolean }) {
  return (
    <span className="group flex items-center gap-3">
      <span className={`arch-sm grid h-11 w-10 place-items-center ${light ? "bg-parchment/10" : "bg-emerald"} transition-transform duration-500 group-hover:-translate-y-0.5`}>
        <Khatam className="h-6 w-6 text-gold transition-transform duration-[1.2s] group-hover:rotate-45" sw={1.4} />
      </span>
      <span className="leading-none">
        <span className={`block whitespace-nowrap font-amiri text-[1.15rem] sm:text-[1.35rem] ${light ? "text-gold-300" : "text-emerald"}`}>أكاديمية القلم</span>
        {showLatin && <span className={`mt-1 hidden font-display text-[.82rem] italic sm:block ${light ? "text-parchment/70" : "text-ink-600"}`}>{brand}</span>}
        {!showLatin && sub && <span className={`mt-1 hidden whitespace-nowrap font-amiri text-[.82rem] sm:block ${light ? "text-parchment/70" : "text-ink-600"}`}>{sub}</span>}
      </span>
    </span>
  );
}

/** Pastilles « places » : enseignant (or) + apprenants (émeraude) */
export function Seats({ format }: { format: "individual" | "pair" | "group" }) {
  const n = format === "individual" ? 1 : format === "pair" ? 2 : 10;
  return (
    <span className="flex items-center gap-1" aria-hidden="true">
      <i className="h-5 w-5 shrink-0 rounded-full bg-gold ring-4 ring-gold/15" />
      <i className="mx-0.5 h-px w-3 bg-gold/50" />
      {Array.from({ length: n }).map((_, i) => <i key={i} className="h-3.5 w-3.5 rounded-full bg-current" style={{ opacity: n > 2 && i >= 5 ? 0.35 : 1 }} />)}
    </span>
  );
}
