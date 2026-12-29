"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, BookOpen, Info, Minus, Plus, Printer, RotateCcw, Scale } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { amounts, calculate, HEIR_DEFS, MADHHABS, netEstate, type HeirKey, type Input, type Madhhab, type Result } from "@/lib/mawarith/engine";
import { str, type Frac } from "@/lib/mawarith/fraction";
import { versesFor, versesForExclusion, versesForRemainder, type Verse } from "@/lib/mawarith/kawkab";

type T = Messages["mawarith"];
type Heirs = Partial<Record<HeirKey, number>>;

const CURRENCIES = ["EUR", "XOF", "USD", "GBP", "MAD", "DZD", "TND", "SAR", "AED"] as const;
const NUM_LOCALE: Record<Locale, string> = { fr: "fr-FR", ar: "ar-u-nu-latn", en: "en-GB" };
const GROUPS = ["spouse", "descendants", "ascendants", "siblings", "distant"] as const;

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
const pct = (f: Frac) => (f.n / f.d) * 100;

/** Vers d'al-Kawkab al-Munīr (Seydi El Hadji Malick Sy), en arabe, hémistiches côte à côte */
export function KawkabVerses({ verses, label, className = "" }: { verses: Verse[]; label?: string; className?: string }) {
  if (!verses.length) return null;
  return (
    <figure className={`rounded-xl border-s-2 border-gold bg-emerald/[.045] px-4 py-2.5 ${className}`}>
      {label && <figcaption className="mb-1 text-[.76rem] font-medium text-gold-600">{label}</figcaption>}
      <blockquote dir="rtl" lang="ar" className="font-amiri text-[1.06rem] leading-[1.95] text-emerald">
        {verses.map((v) => (
          <p key={v.join("|")} className="grid gap-x-8 sm:grid-cols-2">
            <span>{v[0]}</span>{v[1] && <span className="ps-6 sm:ps-0">{v[1]}</span>}
          </p>
        ))}
      </blockquote>
    </figure>
  );
}

/** Affichage d'une fraction : 1/6 → ¹⁄₆ lisible, en chiffres latins dans les trois langues */
function Fraction({ f, className = "" }: { f: Frac; className?: string }) {
  if (f.d === 1) return <span className={className}>{f.n}</span>;
  return (
    <span dir="ltr" className={`inline-flex items-baseline font-display tabular-nums ${className}`}>
      <sup className="text-[.78em]">{f.n}</sup><span className="mx-[1px] text-ink-400">⁄</span><sub className="text-[.78em]">{f.d}</sub>
    </span>
  );
}

export function HeritageCalculator({ locale, t, programHref }: { locale: Locale; t: T; programHref: string }) {
  const [madhhab, setMadhhab] = useState<Madhhab>("maliki");
  const [deceased, setDeceased] = useState<Input["deceased"]>("male");
  const [heirs, setHeirs] = useState<Heirs>({});
  const [lateRadd, setLateRadd] = useState(false);
  const [justTreasury, setJustTreasury] = useState(false);
  const [money, setMoney] = useState({ estate: "", funeral: "", debts: "", bequest: "" });
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>("EUR");

  const visible = HEIR_DEFS.filter((d) => !(deceased === "male" && d.key === "husband") && !(deceased === "female" && d.key === "wife"));
  const total = Object.values(heirs).reduce((s, v) => s + (v ?? 0), 0);
  const result = useMemo(() => (total ? calculate({ deceased, heirs, madhhab, lateRadd, justTreasury }) : null), [deceased, heirs, madhhab, lateRadd, justTreasury, total]);
  const compare = useMemo(() => (total ? MADHHABS.map((m) => calculate({ deceased, heirs, madhhab: m, lateRadd, justTreasury })) : null), [deceased, heirs, lateRadd, justTreasury, total]);

  const num = (s: string) => Math.max(0, Number(s.replace(",", ".")) || 0);
  const estate = netEstate(num(money.estate), num(money.funeral), num(money.debts), num(money.bequest));
  const hasMoney = num(money.estate) > 0;
  const fmt = (x: number) => new Intl.NumberFormat(NUM_LOCALE[locale], { style: "currency", currency, maximumFractionDigits: currency === "XOF" ? 0 : 2 }).format(x);
  const heirName = (k: HeirKey) => t.heirs[k];

  const setCount = (k: HeirKey, v: number) => {
    const max = HEIR_DEFS.find((d) => d.key === k)!.max;
    setHeirs((h) => ({ ...h, [k]: Math.max(0, Math.min(max, v)) }));
  };
  const changeSex = (s: Input["deceased"]) => {
    setDeceased(s);
    setHeirs((h) => ({ ...h, husband: 0, wife: 0 }));
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)] lg:items-start">
      {/* ── Saisie ── */}
      <form className="space-y-6 print:hidden" onSubmit={(e) => e.preventDefault()} aria-label={t.title}>
        <fieldset className="rounded-[22px] bg-parchment p-5 hairline sm:p-6">
          <legend className="sr-only">{t.step1}</legend>
          <StepTitle n={1}>{t.step1}</StepTitle>
          <p id="madhhab-label" className="mb-2 text-[.86rem] font-medium text-ink-600">{t.madhhab}</p>
          <div role="radiogroup" aria-labelledby="madhhab-label" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MADHHABS.map((m) => (
              <button key={m} type="button" role="radio" aria-checked={madhhab === m} onClick={() => setMadhhab(m)}
                className={`rounded-xl px-3 py-2.5 text-[.92rem] font-medium leading-tight transition-colors ${madhhab === m ? "bg-emerald text-parchment shadow-leaf" : "bg-parchment-100 text-ink-600 hover:text-emerald"}`}>
                {t.schools[m]}
                {m === "maliki" && <span className={`mt-0.5 block text-[.68rem] font-normal ${madhhab === m ? "text-parchment/80" : "text-ink-400"}`}>Seydi El Hadji Malick Sy</span>}
              </button>
            ))}
          </div>
          {madhhab === "maliki" && (
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-emerald/[.06] p-3 hairline">
              <span className="arch-sm grid h-11 w-10 shrink-0 place-items-center bg-emerald"><BookOpen className="h-4 w-4 text-gold-300" /></span>
              <span className="min-w-0 leading-snug">
                <span className="block text-[.7rem] font-semibold uppercase tracking-[.08em] text-gold-600">{t.reference.badge}</span>
                <span className="block font-display text-[1.02rem] text-ink">{t.reference.author}</span>
                <span className="block text-[.8rem] italic text-ink-600">{t.reference.work} · <span lang="ar" dir="rtl" className="font-amiri not-italic">الكوكب المنير</span></span>
              </span>
            </div>
          )}
          <p className="mt-2.5 flex gap-2 text-[.82rem] leading-relaxed text-ink-600"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />{t.schoolsNote[madhhab]}</p>
          {madhhab === "maliki" && (
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[.84rem] text-ink-600">
              <input type="checkbox" checked={justTreasury} onChange={(e) => setJustTreasury(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#0D4A3E]" />
              {t.justTreasury}
            </label>
          )}
          {madhhab === "shafii" && (
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[.84rem] text-ink-600">
              <input type="checkbox" checked={lateRadd} onChange={(e) => setLateRadd(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#0D4A3E]" />
              {t.lateRadd}
            </label>
          )}

          <p id="sex-label" className="mb-2 mt-5 text-[.86rem] font-medium text-ink-600">{t.deceased}</p>
          <div role="radiogroup" aria-labelledby="sex-label" className="inline-flex rounded-full bg-parchment-100 p-1">
            {(["male", "female"] as const).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={deceased === s} onClick={() => changeSex(s)}
                className={`rounded-full px-5 py-2 text-[.9rem] font-medium transition-colors ${deceased === s ? "bg-emerald text-parchment" : "text-ink-600 hover:text-emerald"}`}>
                {t[s]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="rounded-[22px] bg-parchment p-5 hairline sm:p-6">
          <legend className="sr-only">{t.step2}</legend>
          <div className="flex items-start justify-between gap-3">
            <StepTitle n={2}>{t.step2}</StepTitle>
            {total > 0 && (
              <button type="button" onClick={() => setHeirs({})} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[.8rem] text-ink-600 hairline hover:text-emerald">
                <RotateCcw className="h-3.5 w-3.5" />{t.reset}
              </button>
            )}
          </div>
          <p className="-mt-2 mb-4 text-[.84rem] text-ink-400">{t.heirsHint}</p>
          <div className="space-y-5">
            {GROUPS.map((g) => (
              <div key={g}>
                <h3 className="mb-1.5 text-[.78rem] font-semibold uppercase tracking-[.08em] text-gold-600">{t.groups[g]}</h3>
                <ul className="divide-y divide-[rgba(120,138,132,.18)]">
                  {visible.filter((d) => d.group === g).map((d) => {
                    const v = heirs[d.key] ?? 0;
                    const help = (t.heirsHelp as Partial<Record<HeirKey, string>>)[d.key];
                    return (
                      <li key={d.key} className="flex items-center justify-between gap-3 py-2">
                        <span className="min-w-0">
                          <span className={`block text-[.94rem] ${v ? "font-medium text-ink" : "text-ink-600"}`}>{heirName(d.key)}</span>
                          {help && <span className="block text-[.76rem] text-ink-400">{help}</span>}
                        </span>
                        {d.max === 1 ? (
                          <button type="button" role="switch" aria-checked={v === 1} aria-label={heirName(d.key)} onClick={() => setCount(d.key, v ? 0 : 1)}
                            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${v ? "bg-emerald" : "bg-parchment-200"}`}>
                            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${v ? "start-6" : "start-1"}`} />
                          </button>
                        ) : (
                          <span className="flex shrink-0 items-center gap-1">
                            <button type="button" onClick={() => setCount(d.key, v - 1)} disabled={!v} aria-label={fill(t.decrease, { heir: heirName(d.key) })}
                              className="grid h-8 w-8 place-items-center rounded-full text-ink-600 hairline hover:text-emerald disabled:opacity-35"><Minus className="h-3.5 w-3.5" /></button>
                            <input type="number" inputMode="numeric" min={0} max={d.max} value={v} aria-label={heirName(d.key)}
                              onChange={(e) => setCount(d.key, Math.floor(Number(e.target.value) || 0))}
                              className={`h-8 w-11 rounded-lg bg-transparent text-center tabular-nums [appearance:textfield] focus:bg-white [&::-webkit-inner-spin-button]:appearance-none ${v ? "font-semibold text-emerald" : "text-ink-400"}`} />
                            <button type="button" onClick={() => setCount(d.key, v + 1)} disabled={v >= d.max} aria-label={fill(t.increase, { heir: heirName(d.key) })}
                              className="grid h-8 w-8 place-items-center rounded-full text-ink-600 hairline hover:text-emerald disabled:opacity-35"><Plus className="h-3.5 w-3.5" /></button>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset className="rounded-[22px] bg-parchment p-5 hairline sm:p-6">
          <legend className="sr-only">{t.step3}</legend>
          <StepTitle n={3}>{t.step3}</StepTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["estate", "funeral", "debts", "bequest"] as const).map((k) => (
              <label key={k} className="block">
                <span className="mb-1 block text-[.84rem] text-ink-600">{t[k]}</span>
                <input type="text" inputMode="decimal" value={money[k]} onChange={(e) => setMoney((m) => ({ ...m, [k]: e.target.value.replace(/[^\d.,]/g, "") }))}
                  dir="ltr" className="h-11 w-full rounded-xl bg-white/70 px-3.5 tabular-nums hairline focus:bg-white" placeholder="0" />
              </label>
            ))}
            <label className="block">
              <span className="mb-1 block text-[.84rem] text-ink-600">{t.currency}</span>
              <select value={currency} onChange={(e) => setCurrency(e.target.value as typeof currency)} className="h-11 w-full rounded-xl bg-white/70 px-3 hairline">
                {CURRENCIES.map((c) => <option key={c} value={c}>{c === "XOF" ? "FCFA (XOF)" : c}</option>)}
              </select>
            </label>
          </div>
          {hasMoney && estate.capped && <p className="mt-3 text-[.82rem] text-[#8A4B1F]">{fill(t.bequestCapped, { amount: fmt(estate.bequest) })}</p>}
        </fieldset>
      </form>

      {/* ── Résultat ── */}
      <section aria-live="polite" aria-labelledby="result-title" className="space-y-6 lg:sticky lg:top-24">
        <div className="rounded-[22px] bg-parchment p-5 shadow-leaf hairline sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="result-title" className="flex items-center gap-2.5 font-display text-[1.6rem] text-ink"><Scale className="h-5 w-5 text-gold-600" />{t.resultTitle}</h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald/10 px-3 py-1 text-[.8rem] font-medium text-emerald">{t.schools[madhhab]}</span>
              {result?.awl && <span className="rounded-full bg-gold/[.12] px-3 py-1 text-[.8rem] font-medium text-gold-600">{t.badgeAwl}</span>}
              {result?.radd && <span className="rounded-full bg-gold/[.12] px-3 py-1 text-[.8rem] font-medium text-gold-600">{t.badgeRadd}</span>}
              {result && <button type="button" onClick={() => window.print()} className="grid h-9 w-9 place-items-center rounded-full text-ink-600 hairline hover:text-emerald print:hidden" aria-label={t.print} title={t.print}><Printer className="h-4 w-4" /></button>}
            </div>
          </div>

          {madhhab === "maliki" && <p className="-mt-2 mb-4 text-[.82rem] italic text-ink-600">{t.reference.short}</p>}
          {!result ? (
            <p className="rounded-2xl bg-parchment-100 px-5 py-10 text-center text-ink-600">{t.empty}</p>
          ) : result.errors.length ? (
            <p role="alert" className="text-[#9B3B2E]">{result.errors.map((e) => (t.errors as Record<string, string>)[e.split(":")[0]] ?? e).join(" ")}</p>
          ) : (
            <ResultTable t={t} r={result} fmt={hasMoney ? fmt : null} net={estate.net} heirName={heirName} />
          )}
          {result && hasMoney && <p className="mt-4 flex justify-between border-t border-[rgba(120,138,132,.28)] pt-3 text-[.86rem] text-ink-600"><span>{t.netLine}</span><span className="font-medium tabular-nums text-ink">{fmt(estate.net)}</span></p>}
        </div>

        {result && !result.errors.length && <Explanations t={t} r={result} heirName={heirName} />}
        {compare && !compare[0].errors.length && <Comparison t={t} rs={compare} current={madhhab} heirName={heirName} />}

        <aside className="rounded-[22px] border border-[rgba(155,59,46,.2)] bg-[#FBF3EF] p-5 text-[.86rem] leading-relaxed text-ink-600">
          <p className="mb-1.5 flex items-center gap-2 font-semibold text-[#8A3428]"><AlertTriangle className="h-4 w-4" />{t.disclaimerTitle}</p>
          <p>{t.disclaimer}</p>
          <p className="mt-2 text-[.8rem] text-ink-400">{t.notCovered}</p>
          <a href={programHref} className="mt-3 inline-flex items-center gap-2 font-medium text-emerald underline-offset-4 hover:underline print:hidden"><BookOpen className="h-4 w-4" />{t.learnMore}</a>
        </aside>
      </section>
    </div>
  );
}

function StepTitle({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 font-display text-[1.25rem] text-ink">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald font-sans text-[.8rem] font-semibold text-parchment">{n}</span>{children}
    </h2>
  );
}

function ResultTable({ t, r, fmt, net, heirName }: { t: T; r: Result; fmt: ((x: number) => string) | null; net: number; heirName: (k: HeirKey) => string }) {
  const money = fmt ? amounts(r, net) : [];
  return (
    <>
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full text-[.88rem] sm:text-[.92rem]">
          <thead>
            <tr className="text-start text-[.76rem] uppercase tracking-[.06em] text-ink-400">
              <th scope="col" className="px-1 pb-2 text-start font-medium">{t.colHeir}</th>
              <th scope="col" className="px-1 pb-2 text-center font-medium">{t.colShare}</th>
              <th scope="col" className="hidden px-1 pb-2 text-end font-medium sm:table-cell">{t.colPercent}</th>
              {fmt && <th scope="col" className="px-1 pb-2 text-end font-medium">{t.colAmount}</th>}
            </tr>
          </thead>
          <tbody>
            {r.lines.map((l, i) => (
              <tr key={l.heir} className="border-t border-[rgba(120,138,132,.2)] align-top">
                <th scope="row" className="px-1 py-2.5 text-start font-normal">
                  <span className="font-medium text-ink">{heirName(l.heir)}</span>{l.count > 1 && <span className="text-ink-400"> × {l.count}</span>}
                  <span aria-hidden="true" className="mt-1.5 block h-[5px] rounded-full bg-parchment-200">
                    <span className="block h-full rounded-full bg-emerald" style={{ width: `${Math.max(2, pct(l.share))}%` }} />
                  </span>
                  {l.count > 1 && <span className="mt-1 block text-[.78rem] text-ink-400">{fill(t.perHead, { share: str(l.perHead) })}</span>}
                  <span className="mt-0.5 block text-[.76rem] tabular-nums text-ink-400 sm:hidden">{pct(l.share).toFixed(2)} %</span>
                </th>
                <td className="px-1 py-2.5 text-center text-[1.08rem] text-emerald"><Fraction f={l.share} /></td>
                <td className="hidden px-1 py-2.5 text-end tabular-nums text-ink-600 sm:table-cell">{pct(l.share).toFixed(2)}</td>
                {fmt && (
                  <td className="px-1 py-2.5 text-end tabular-nums">
                    <span className="font-medium text-ink">{fmt(money[i].total)}</span>
                    {l.count > 1 && <span className="block text-[.78rem] text-ink-400">{t.colEach} {fmt(money[i].each)}</span>}
                  </td>
                )}
              </tr>
            ))}
            {r.treasury.n > 0 && (
              <tr className="border-t border-[rgba(120,138,132,.2)] text-ink-600">
                <th scope="row" className="px-1 py-2.5 text-start font-normal italic">{t.treasury}</th>
                <td className="px-1 py-2.5 text-center"><Fraction f={r.treasury} /></td>
                <td className="hidden px-1 py-2.5 text-end tabular-nums sm:table-cell">{pct(r.treasury).toFixed(2)}</td>
                {fmt && <td className="px-1 py-2.5 text-end tabular-nums">{fmt(Math.round(net * r.treasury.n / r.treasury.d * 100) / 100)}</td>}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[.8rem] text-ink-400">
        <span>{r.awl && r.baseOriginal !== r.base ? fill(t.baseAwl, { from: r.baseOriginal, to: r.special.includes("akdariyya") ? 9 : r.base }) : fill(t.base, { base: r.base })}</span>
        {r.baseCorrected !== r.base && <span>{fill(t.baseCorrected, { base: r.baseCorrected })}</span>}
      </p>
      {r.treasury.n > 0 && <p className="mt-2 text-[.82rem] text-ink-600">{r.treasuryReason === "bayt_al_mal" ? (r.madhhab === "maliki" ? t.treasuryBaytMaliki : t.treasuryBayt) : t.treasuryDistant}</p>}
      {r.excluded.length > 0 && (
        <div className="mt-4 rounded-2xl bg-parchment-100 p-4">
          <h3 className="mb-2 text-[.82rem] font-semibold text-ink-600">{t.excludedTitle}</h3>
          <ul className="space-y-1 text-[.86rem] text-ink-600">
            {r.excluded.map((e) => (
              <li key={e.heir}><span className="font-medium text-ink">{heirName(e.heir)}</span>{e.count > 1 && ` × ${e.count}`} — {e.reason === "blocked" ? fill(t.excluded.blocked, { by: e.by.map(heirName).join(", ") }) : t.excluded[e.reason]}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function Explanations({ t, r, heirName }: { t: T; r: Result; heirName: (k: HeirKey) => string }) {
  const kawkab = r.madhhab === "maliki";
  const notes = [...r.special.map((s) => t.special[s]), r.awl && !r.special.includes("akdariyya") ? t.awlNote : null, r.radd ? (kawkab ? t.raddNoteMaliki : t.raddNote) : null].filter(Boolean) as string[];
  return (
    <div className="rounded-[22px] bg-parchment p-5 hairline sm:p-6">
      <h2 className="mb-4 font-display text-[1.3rem] text-ink">{t.explainTitle}</h2>
      {notes.length > 0 && (
        <ul className="mb-4 space-y-2">
          {notes.map((n) => <li key={n} className="rounded-xl bg-gold/[.12] px-4 py-2.5 text-[.86rem] leading-relaxed text-ink">{n}</li>)}
        </ul>
      )}
      <dl className="space-y-3.5">
        {r.lines.map((l) => (
          <div key={l.heir}>
            <dt className="flex items-baseline gap-2 font-medium text-ink">{heirName(l.heir)} <span className="text-emerald"><Fraction f={l.share} /></span></dt>
            <dd className="mt-0.5 text-[.88rem] leading-relaxed text-ink-600">
              {l.reasons.map((x) => t.reasons[x]).join(" ")}
              {l.fixed && (r.awl || r.radd) && str(l.fixed) !== str(l.share) && <span className="block text-[.78rem] text-ink-400">{fill(t.fixedWas, { share: str(l.fixed) })}</span>}
              {kawkab && <KawkabVerses verses={versesFor(l.reasons)} label={t.reference.verseLabel} className="mt-2" />}
            </dd>
          </div>
        ))}
        {kawkab && r.excluded.map((e) => {
          const v = versesForExclusion(e);
          return v.length ? (
            <div key={e.heir}>
              <dt className="font-medium text-ink-600">{heirName(e.heir)} <span className="text-[.82rem] font-normal text-ink-400">— {e.reason === "blocked" ? fill(t.excluded.blocked, { by: e.by.map(heirName).join(", ") }) : t.excluded[e.reason]}</span></dt>
              <dd><KawkabVerses verses={v} label={t.reference.verseLabel} className="mt-1.5" /></dd>
            </div>
          ) : null;
        })}
        {kawkab && versesForRemainder(r).length > 0 && (
          <div>
            <dt className="font-medium text-ink-600">{r.radd ? t.badgeRadd : t.treasury}</dt>
            <dd><KawkabVerses verses={versesForRemainder(r)} label={t.reference.verseLabel} className="mt-1.5" /></dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function Comparison({ t, rs, current, heirName }: { t: T; rs: Result[]; current: Madhhab; heirName: (k: HeirKey) => string }) {
  const keys = HEIR_DEFS.map((d) => d.key).filter((k) => rs.some((r) => r.lines.some((l) => l.heir === k) || r.excluded.some((e) => e.heir === k)));
  const cell = (r: Result, k: HeirKey) => { const l = r.lines.find((x) => x.heir === k); return l ? str(l.share) : "0"; };
  const rows: { label: string; values: string[] }[] = keys.map((k) => ({ label: heirName(k), values: rs.map((r) => cell(r, k)) }));
  if (rs.some((r) => r.treasury.n > 0)) rows.push({ label: t.compareTreasury, values: rs.map((r) => (r.treasury.n ? str(r.treasury) : "0")) });
  const allSame = rows.every((row) => new Set(row.values).size === 1);
  return (
    <div className="rounded-[22px] bg-parchment p-5 hairline sm:p-6">
      <h2 className="mb-1 font-display text-[1.3rem] text-ink">{t.compareTitle}</h2>
      <p className="mb-4 text-[.84rem] text-ink-600">{allSame ? t.compareSame : t.compareLead}</p>
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full text-[.8rem] sm:text-[.88rem]">
          <thead>
            <tr>
              <th scope="col" className="px-1 pb-2 text-start text-[.76rem] font-medium uppercase tracking-[.06em] text-ink-400">{t.colHeir}</th>
              {MADHHABS.map((m) => (
                <th key={m} scope="col" className={`px-1 pb-2 text-center align-bottom text-[.8rem] font-semibold ${m === current ? "text-emerald" : "text-ink-600"}`}>
                  {t.schools[m]}{m === "maliki" && <span className="block text-[.64rem] font-normal leading-tight text-ink-400">Seydi El Hadji Malick Sy</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const differs = new Set(row.values).size > 1;
              return (
                <tr key={row.label} className="border-t border-[rgba(120,138,132,.2)]">
                  <th scope="row" className="px-1 py-2 text-start font-normal text-ink">{row.label}</th>
                  {row.values.map((v, i) => (
                    <td key={MADHHABS[i]} className={`px-1 py-2 text-center tabular-nums ${differs ? "bg-gold/[.14] font-semibold text-ink" : "text-ink-600"} ${MADHHABS[i] === current ? "outline outline-1 -outline-offset-1 outline-emerald/30" : ""}`} dir="ltr">
                      {v === "0" ? <span className="text-ink-400">{t.compareExcluded}</span> : v}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
