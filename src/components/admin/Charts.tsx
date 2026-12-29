/** Graphiques sobres en SVG, rendus côté serveur (une seule teinte, étiquettes en encre de texte, info-bulle native). */
type Pt = { label: string; value: number; display: string };

/** Colonnes verticales (évolution mensuelle) */
export function Columns({ data, height = 180, title }: { data: Pt[]; height?: number; title: string }) {
  const W = 640, H = height, pad = { t: 18, b: 26, l: 8, r: 8 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = (W - pad.l - pad.r) / Math.max(1, data.length);
  const peak = data.reduce((m, d, i) => (d.value > data[m].value ? i : m), 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="h-auto w-full" style={{ direction: "ltr" }}>
      <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="currentColor" className="text-ink/15" strokeWidth={1} />
      {data.map((d, i) => {
        const h = ((H - pad.t - pad.b) * d.value) / max;
        const x = pad.l + i * bw + bw * 0.18, w = bw * 0.64, y = H - pad.b - h;
        const last = i === data.length - 1;
        return (
          <g key={d.label} className="group">
            <rect x={pad.l + i * bw} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent"><title>{`${d.label} : ${d.display}`}</title></rect>
            <path d={h > 0 ? `M${x},${H - pad.b} V${y + Math.min(4, h)} Q${x},${y} ${x + Math.min(4, w / 2)},${y} H${x + w - Math.min(4, w / 2)} Q${x + w},${y} ${x + w},${y + Math.min(4, h)} V${H - pad.b} Z` : ""}
              className={`${last ? "fill-emerald" : "fill-emerald/55"} transition-opacity group-hover:opacity-80`} pointerEvents="none" />
            {(i === peak || last) && <text x={x + w / 2} y={y - 5} textAnchor="middle" className="fill-ink text-[11px] font-medium" pointerEvents="none">{d.display}</text>}
            <text x={x + w / 2} y={H - 8} textAnchor="middle" className="fill-ink-400 text-[10.5px]" pointerEvents="none">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Barres horizontales (répartition) */
export function HBars({ data, title }: { data: Pt[]; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3" aria-label={title}>
      {data.map((d) => (
        <li key={d.label} title={`${d.label} : ${d.display}`}>
          <div className="flex items-baseline justify-between gap-3 text-[.86rem]"><span className="text-ink">{d.label}</span><span className="tabular-nums text-ink-600" dir="ltr">{d.display}</span></div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-gold/15"><div className="h-full rounded-full bg-emerald" style={{ width: `${(d.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** Jauge de taux (0–100 %) */
export function Meter({ value, label, sub }: { value: number | null; label: string; sub?: string }) {
  const v = value === null ? null : Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3"><span className="text-[.86rem] text-ink-600">{label}</span>
        <span className="font-display text-[1.6rem] leading-none text-emerald" dir="ltr">{v === null ? "—" : `${Math.round(v)} %`}</span></div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-gold/15"><div className="h-full rounded-full bg-emerald" style={{ width: `${v ?? 0}%` }} /></div>
      {sub && <p className="mt-1.5 text-[.76rem] text-ink-400">{sub}</p>}
    </div>
  );
}
