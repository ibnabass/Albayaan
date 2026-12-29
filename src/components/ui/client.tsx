"use client";
/** Îlots interactifs partagés : apparition au défilement, compte à rebours. */
import { useEffect, useRef, useState } from "react";

export function Reveal({ as: Tag = "div", className = "", delay = 0, children }: { as?: any; className?: string; delay?: number; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>;
}

/** Compte à rebours : rendu « — » côté serveur, puis valeurs réelles une fois monté (pas d'écart d'hydratation) */
export function useCountdown(targetIso: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  if (now === null) return null;
  const ms = Math.max(0, new Date(targetIso).getTime() - now);
  return [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60];
}

export function Countdown({ target, units, dark = false, compact = false }: { target: string; units: string[]; dark?: boolean; compact?: boolean }) {
  const parts = useCountdown(target);
  return (
    <div className="grid grid-cols-4 gap-2" dir="ltr" role="timer" aria-live="off">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`rounded-xl text-center ${compact ? "py-2" : "py-3"} ${dark ? "bg-parchment/[.06] hairline" : "bg-parchment hairline"}`}>
          <span className={`block font-display tabular-nums ${compact ? "text-[1.3rem]" : "text-[1.7rem]"} ${dark ? "text-parchment" : "text-ink"}`}>{parts ? String(parts[i]).padStart(2, "0") : "—"}</span>
          <span className={`text-[.7rem] ${dark ? "text-parchment/55" : "text-ink-400"}`}>{units[i]}</span>
        </div>
      ))}
    </div>
  );
}

export function DaysLeft({ target }: { target: string }) {
  const parts = useCountdown(target);
  return <span className="tabular-nums">{parts ? parts[0] : "—"}</span>;
}
