"use client";

import { Fragment, useId, useMemo, useState } from "react";
import { AlertTriangle, BookOpen, Briefcase, Coins, Info, Printer, Sprout, Users, Wheat } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { calculate, CROP_KINDS, emptyInput, KARATS, NISAB_CROPS_KG, ZAKAT_SCHOOLS, type Animal, type CropKind, type Input, type Karat, type Madhhab } from "@/lib/zakat/engine";
import { KIFAYA } from "@/lib/zakat/kifaya";

type T = Messages["zakat"];
type Tab = "wealth" | "income" | "crops" | "livestock" | "fitr";

const CURRENCIES = ["EUR", "XOF", "USD", "GBP", "MAD", "DZD", "TND", "SAR", "AED"] as const;
const NUM_LOCALE: Record<Locale, string> = { fr: "fr-FR", ar: "ar-u-nu-latn", en: "en-GB" };
const TABS: { key: Tab; icon: typeof Coins }[] = [{ key: "wealth", icon: Coins }, { key: "income", icon: Briefcase }, { key: "crops", icon: Wheat }, { key: "livestock", icon: Sprout }, { key: "fitr", icon: Users }];
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const parse = (s: string) => Math.max(0, Number(s.replace(/\s/g, "").replace(",", ".")) || 0);

/** Citation de Seydi El Hadji Malick Sy (Kifāyat al-Rāghibīn), en arabe, avec son explication */
function KifayaQuote({ label, ar, children }: { label: string; ar: string; children?: React.ReactNode }) {
  return (
    <figure className="rounded-xl border-s-2 border-gold bg-emerald/[.045] px-4 py-3">
      <figcaption className="mb-1 text-[.76rem] font-medium text-gold-600">{label}</figcaption>
      <blockquote dir="rtl" lang="ar" className="font-amiri text-[1.05rem] leading-[1.9] text-emerald">« {ar} »</blockquote>
      {children && <p className="mt-1.5 text-[.8rem] leading-relaxed text-ink-600">{children}</p>}
    </figure>
  );
}

/** Champ numérique conservant la saisie brute (virgule autorisée) ; l'unité reste hors du libellé */
function NumField({ label, help, value, onChange, suffix }: { label: string; help?: string; value: string; onChange: (v: string) => void; suffix?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[.84rem] text-ink-600">{label}</label>
      {help && <span id={`${id}-h`} className="-mt-1 mb-1 block text-[.74rem] text-ink-400">{help}</span>}
      <span className="relative block">
        <input id={id} aria-describedby={help ? `${id}-h` : undefined} type="text" inputMode="decimal" dir="ltr" value={value} placeholder="0" onChange={(e) => onChange(e.target.value.replace(/[^\d.,\s]/g, ""))}
          className={`h-11 w-full rounded-xl bg-white/70 pl-3.5 tabular-nums hairline focus:bg-white ${suffix ? "pr-14" : "pr-3.5"}`} />
        {suffix && <span aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[.8rem] text-ink-400">{suffix}</span>}
      </span>
    </div>
  );
}

export function ZakatCalculator({ locale, t, programHref }: { locale: Locale; t: T; programHref: string }) {
  const [madhhab, setMadhhab] = useState<Madhhab>("maliki");
  const [tab, setTab] = useState<Tab>("wealth");
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>("EUR");
  const [raw, setRaw] = useState<Record<string, string>>({});
  const [goldKarat, setGoldKarat] = useState<Karat>(18);
  const [jewelryKarat, setJewelryKarat] = useState<Karat>(18);
  const [nisabBasis, setNisabBasis] = useState<"gold" | "silver">("gold");
  const [hawl, setHawl] = useState(true);
  const [watering, setWatering] = useState<Input["crops"]["watering"]>("rain");
  const [cropKind, setCropKind] = useState<CropKind>("cereals");
  const [fed, setFed] = useState(false);

  const v = (k: string) => raw[k] ?? "";
  const set = (k: string) => (x: string) => setRaw((r) => ({ ...r, [k]: x }));
  const n = (k: string) => parse(v(k));
  const chooseSchool = (m: Madhhab) => { setMadhhab(m); setNisabBasis(m === "hanafi" ? "silver" : "gold"); };

  const input: Input = useMemo(() => ({
    ...emptyInput(madhhab),
    wealth: { cash: n("cash"), goldGrams: n("goldGrams"), goldKarat, jewelryGrams: n("jewelryGrams"), jewelryKarat, silverGrams: n("silverGrams"), tradeGoods: n("tradeGoods"), receivables: n("receivables"), shares: n("shares"), debts: n("debts"), goldPrice: n("goldPrice"), silverPrice: n("silverPrice"), nisabBasis, hawlComplete: hawl },
    crops: { kg: n("cropsKg"), watering, pricePerKg: n("cropsPrice"), kind: cropKind },
    livestock: { camels: n("camels"), cattle: n("cattle"), sheep: n("sheep"), fed },
    fitr: { persons: n("persons"), pricePerKg: n("fitrPrice") },
    income: { salary: n("salary"), rentNet: n("rentNet"), rentGross: n("rentGross") },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [raw, madhhab, goldKarat, jewelryKarat, nisabBasis, hawl, watering, fed, cropKind]);
  const kl = (page: number | string) => fill(t.kifaya.label, { page });
  const r = useMemo(() => calculate(input), [input]);

  const fmt = (x: number) => new Intl.NumberFormat(NUM_LOCALE[locale], { style: "currency", currency, maximumFractionDigits: currency === "XOF" ? 0 : 2 }).format(x);
  const kg = (x: number) => new Intl.NumberFormat(NUM_LOCALE[locale], { maximumFractionDigits: 2 }).format(x);
  const animals = (list: Animal[]) => list.map((a) => `${a.count} × ${t.animals[a.kind]}`).join(" + ");
  const w = r.wealth;
  const hasWealth = w.gross > 0 || n("jewelryGrams") > 0;
  const total = w.due + r.income.due + r.crops.dueValue + (r.fitr.moneyAllowed ? r.fitr.value : 0);
  const hasIncome = r.income.applies && n("salary") + n("rentNet") + n("rentGross") > 0;
  const anything = w.due > 0 || hasIncome || r.crops.dueKg > 0 || r.livestock.any || r.fitr.kg > 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)] lg:items-start">
      <form className="space-y-6 print:hidden" onSubmit={(e) => e.preventDefault()} aria-label={t.title}>
        <fieldset className="rounded-[22px] bg-parchment p-5 hairline sm:p-6">
          <legend className="sr-only">{t.madhhab}</legend>
          <p id="zk-madhhab" className="mb-2 text-[.86rem] font-medium text-ink-600">{t.madhhab}</p>
          <div role="radiogroup" aria-labelledby="zk-madhhab" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {ZAKAT_SCHOOLS.map((m) => (
              <button key={m} type="button" role="radio" aria-checked={madhhab === m} onClick={() => chooseSchool(m)}
                className={`rounded-xl px-3 py-2.5 text-[.92rem] font-medium leading-tight transition-colors ${m === "qaradawi" ? "col-span-2 sm:col-span-1" : ""} ${madhhab === m ? "bg-emerald text-parchment shadow-leaf" : "bg-parchment-100 text-ink-600 hover:text-emerald"}`}>
                {t.schools[m]}
                {m === "qaradawi" && <span className={`mt-0.5 block text-[.68rem] font-normal ${madhhab === m ? "text-parchment/80" : "text-ink-400"}`}>{t.qaradawi.sub}</span>}
                {m === "maliki" && <span className={`mt-0.5 block text-[.68rem] font-normal ${madhhab === m ? "text-parchment/80" : "text-ink-400"}`}>El Hadji Malick Sy</span>}
              </button>
            ))}
          </div>
          {madhhab === "maliki" && (
            <div className="mt-3 flex items-start gap-3 rounded-2xl bg-emerald/[.06] p-3 hairline">
              <span className="arch-sm grid h-11 w-10 shrink-0 place-items-center bg-emerald"><BookOpen className="h-4 w-4 text-gold-300" /></span>
              <span className="min-w-0 leading-snug">
                <span className="block text-[.7rem] font-semibold uppercase tracking-[.08em] text-gold-600">{t.kifaya.badge}</span>
                <span className="block font-display text-[1.02rem] text-ink">{t.kifaya.author}</span>
                <span className="block text-[.8rem] italic text-ink-600">{t.kifaya.work} · <span lang="ar" dir="rtl" className="font-amiri not-italic">كفاية الراغبين</span></span>
                <span className="mt-1 block text-[.8rem] text-ink-600">{t.kifaya.summary}</span>
              </span>
            </div>
          )}
          {madhhab === "qaradawi" && (
            <div className="mt-3 flex items-start gap-3 rounded-2xl bg-emerald/[.06] p-3 hairline">
              <span className="arch-sm grid h-11 w-10 shrink-0 place-items-center bg-emerald"><BookOpen className="h-4 w-4 text-gold-300" /></span>
              <span className="min-w-0 leading-snug">
                <span className="block text-[.7rem] font-semibold uppercase tracking-[.08em] text-gold-600">{t.qaradawi.badge}</span>
                <span className="block font-display text-[1.02rem] text-ink">{t.qaradawi.author} · <span className="italic">{t.qaradawi.work}</span></span>
                <span className="mt-1 block text-[.8rem] text-ink-600">{t.qaradawi.summary}</span>
              </span>
            </div>
          )}
          <label className="mt-4 block max-w-[220px]">
            <span className="mb-1 block text-[.84rem] text-ink-600">{t.currency}</span>
            <select value={currency} onChange={(e) => setCurrency(e.target.value as typeof currency)} className="h-11 w-full rounded-xl bg-white/70 px-3 hairline">
              {CURRENCIES.map((c) => <option key={c} value={c}>{c === "XOF" ? "FCFA (XOF)" : c}</option>)}
            </select>
          </label>
        </fieldset>

        <div className="rounded-[22px] bg-parchment p-5 hairline sm:p-6">
          <div role="tablist" aria-label={t.title} className="mb-5 flex flex-wrap gap-1.5">
            {TABS.map(({ key, icon: Icon }) => (
              <button key={key} type="button" role="tab" id={`zk-tab-${key}`} aria-selected={tab === key} aria-controls={`zk-panel-${key}`} onClick={() => setTab(key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[.88rem] font-medium transition-colors ${tab === key ? "bg-emerald text-parchment" : "bg-parchment-100 text-ink-600 hover:text-emerald"}`}>
                <Icon className="h-4 w-4" />{t.tabs[key]}
              </button>
            ))}
          </div>

          {tab === "wealth" && (
            <div role="tabpanel" id="zk-panel-wealth" aria-labelledby="zk-tab-wealth" className="space-y-6">
              <section>
                <h3 className="mb-1 text-[.78rem] font-semibold uppercase tracking-[.08em] text-gold-600">{t.prices}</h3>
                <p className="mb-3 text-[.8rem] text-ink-400">{t.pricesHint}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <NumField label={t.goldPrice} value={v("goldPrice")} onChange={set("goldPrice")} suffix={currency} />
                  <NumField label={t.silverPrice} value={v("silverPrice")} onChange={set("silverPrice")} suffix={currency} />
                </div>
                <p id="zk-nisab" className="mb-2 mt-4 text-[.84rem] text-ink-600">{t.nisabBasis}</p>
                <div role="radiogroup" aria-labelledby="zk-nisab" className="inline-flex rounded-full bg-parchment-100 p-1">
                  {(["gold", "silver"] as const).map((b) => (
                    <button key={b} type="button" role="radio" aria-checked={nisabBasis === b} onClick={() => setNisabBasis(b)}
                      className={`rounded-full px-4 py-1.5 text-[.86rem] font-medium ${nisabBasis === b ? "bg-emerald text-parchment" : "text-ink-600 hover:text-emerald"}`}>{b === "gold" ? t.nisabGold : t.nisabSilver}</button>
                  ))}
                </div>
                <p className="mt-2 flex gap-2 text-[.8rem] leading-relaxed text-ink-600"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />{madhhab === "hanafi" ? t.nisabHint.hanafi : madhhab === "qaradawi" ? t.nisabHint.qaradawi : t.nisabHint.other}</p>
              </section>
              <section>
                <h3 className="mb-3 text-[.78rem] font-semibold uppercase tracking-[.08em] text-gold-600">{t.assets}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <NumField label={t.cash} value={v("cash")} onChange={set("cash")} suffix={currency} />
                  <NumField label={t.tradeGoods} value={v("tradeGoods")} onChange={set("tradeGoods")} suffix={currency} />
                  <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                    <NumField label={t.goldGrams} help={t.goldHelp} value={v("goldGrams")} onChange={set("goldGrams")} suffix="g" />
                    <KaratSelect label={t.karat} value={goldKarat} onChange={setGoldKarat} />
                  </div>
                  <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                    <NumField label={t.jewelryGrams} value={v("jewelryGrams")} onChange={set("jewelryGrams")} suffix="g" />
                    <KaratSelect label={t.karat} value={jewelryKarat} onChange={setJewelryKarat} />
                  </div>
                  <NumField label={t.silverGrams} value={v("silverGrams")} onChange={set("silverGrams")} suffix="g" />
                  <NumField label={t.shares} value={v("shares")} onChange={set("shares")} suffix={currency} />
                  <NumField label={t.receivables} value={v("receivables")} onChange={set("receivables")} suffix={currency} />
                  <NumField label={t.debts} value={v("debts")} onChange={set("debts")} suffix={currency} />
                </div>
                {madhhab === "maliki" && <div className="mt-4"><KifayaQuote label={kl(KIFAYA.pages.banknotes)} ar={KIFAYA.banknotes}>{t.kifaya.banknotes}</KifayaQuote></div>}
                <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-[.86rem] text-ink-600">
                  <input type="checkbox" checked={hawl} onChange={(e) => setHawl(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#0D4A3E]" />{t.hawl}
                </label>
              </section>
            </div>
          )}

          {tab === "income" && (
            <div role="tabpanel" id="zk-panel-income" aria-labelledby="zk-tab-income" className="space-y-4">
              {madhhab === "qaradawi" ? (
                <>
                  <p className="flex gap-2 text-[.84rem] leading-relaxed text-ink-600"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />{t.incomeIntro}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <NumField label={t.salary} help={t.salaryHelp} value={v("salary")} onChange={set("salary")} suffix={currency} />
                    <NumField label={t.rentNet} help={t.rentNetHelp} value={v("rentNet")} onChange={set("rentNet")} suffix={currency} />
                    <NumField label={t.rentGross} value={v("rentGross")} onChange={set("rentGross")} suffix={currency} />
                  </div>
                </>
              ) : (
                <p className="rounded-xl bg-parchment-100 px-4 py-3 text-[.86rem] leading-relaxed text-ink-600">{t.incomeOther}</p>
              )}
            </div>
          )}

          {tab === "crops" && (
            <div role="tabpanel" id="zk-panel-crops" aria-labelledby="zk-tab-crops" className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-[.84rem] text-ink-600">{t.cropKind}</span>
                <select value={cropKind} onChange={(e) => setCropKind(e.target.value as CropKind)} className="h-11 w-full rounded-xl bg-white/70 px-3 hairline">
                  {CROP_KINDS.map((k) => <option key={k} value={k}>{t.cropKinds[k]}</option>)}
                </select>
              </label>
              <p className="flex gap-2 text-[.8rem] leading-relaxed text-ink-600"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />{t.cropScope[madhhab]}</p>
              {madhhab === "maliki" && cropKind === "groundnut" && <KifayaQuote label={kl(KIFAYA.pages.groundnut)} ar={KIFAYA.groundnut}>{t.kifaya.groundnut}</KifayaQuote>}
              {madhhab === "maliki" && (cropKind === "groundnut" || cropKind === "oilseeds") && <KifayaQuote label={kl(KIFAYA.pages.fromGrain)} ar={KIFAYA.fromGrain}>{t.kifaya.fromGrain}</KifayaQuote>}
              {madhhab === "maliki" && cropKind === "fruitsVeg" && <KifayaQuote label={kl(KIFAYA.pages.abuHanifa)} ar={KIFAYA.abuHanifa}>{t.kifaya.abuHanifa}</KifayaQuote>}
              <div className="grid gap-3 sm:grid-cols-2">
                <NumField label={t.cropsKg} value={v("cropsKg")} onChange={set("cropsKg")} suffix="kg" />
                <NumField label={t.pricePerKg} value={v("cropsPrice")} onChange={set("cropsPrice")} suffix={currency} />
              </div>
              <fieldset>
                <legend className="mb-2 text-[.84rem] text-ink-600">{t.watering}</legend>
                <div className="space-y-2">
                  {(["rain", "irrigated", "mixed"] as const).map((o) => (
                    <label key={o} className={`flex cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 text-[.9rem] hairline ${watering === o ? "bg-emerald/[.07] text-ink" : "text-ink-600"}`}>
                      <input type="radio" name="watering" checked={watering === o} onChange={() => setWatering(o)} className="accent-[#0D4A3E]" />{t.wateringOptions[o]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          )}

          {tab === "livestock" && (
            <div role="tabpanel" id="zk-panel-livestock" aria-labelledby="zk-tab-livestock" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <NumField label={t.camels} value={v("camels")} onChange={set("camels")} />
                <NumField label={t.cattle} value={v("cattle")} onChange={set("cattle")} />
                <NumField label={t.sheep} value={v("sheep")} onChange={set("sheep")} />
              </div>
              <label className="flex cursor-pointer items-start gap-2.5 text-[.86rem] text-ink-600">
                <input type="checkbox" checked={fed} onChange={(e) => setFed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#0D4A3E]" />{t.fed}
              </label>
            </div>
          )}

          {tab === "fitr" && (
            <div role="tabpanel" id="zk-panel-fitr" aria-labelledby="zk-tab-fitr" className="grid gap-3 sm:grid-cols-2">
              <NumField label={t.persons} value={v("persons")} onChange={set("persons")} />
              <NumField label={t.fitrPrice} value={v("fitrPrice")} onChange={set("fitrPrice")} suffix={currency} />
            </div>
          )}
        </div>
      </form>

      <section aria-live="polite" aria-labelledby="zk-result" className="space-y-6 lg:sticky lg:top-24">
        <div className="rounded-[22px] bg-parchment p-5 shadow-leaf hairline sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="zk-result" className="flex items-center gap-2.5 font-display text-[1.6rem] text-ink"><Coins className="h-5 w-5 text-gold-600" />{t.resultTitle}</h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald/10 px-3 py-1 text-[.8rem] font-medium text-emerald">{t.schools[madhhab]}</span>
              <button type="button" onClick={() => window.print()} aria-label={t.print} title={t.print} className="grid h-9 w-9 place-items-center rounded-full text-ink-600 hairline hover:text-emerald print:hidden"><Printer className="h-4 w-4" /></button>
            </div>
          </div>

          {!anything && !hasWealth && !r.livestock.exemptFed && !(n("cropsKg") > 0) ? (
            <p className="rounded-2xl bg-parchment-100 px-5 py-10 text-center text-ink-600">{t.nothing}</p>
          ) : (
            <div className="space-y-5">
              {hasWealth && (
                <Block title={t.dueWealth} amount={w.due > 0 ? fmt(w.due) : null}>
                  {w.missingPrice ? <p className="text-[.86rem] text-[#8A4B1F]">{t.missingPrice}</p> : (
                    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-[.86rem]">
                      <dt className="text-ink-600">{t.gross}</dt><dd className="text-end tabular-nums">{fmt(w.gross)}</dd>
                      {w.deducted > 0 && <><dt className="text-ink-600">{t.deducted}</dt><dd className="text-end tabular-nums">− {fmt(w.deducted)}</dd></>}
                      <dt className="text-ink-600">{t.net}</dt><dd className="text-end font-medium tabular-nums">{fmt(w.net)}</dd>
                      {w.nisabValue !== null && <><dt className="text-ink-600">{t.nisab}</dt><dd className="text-end tabular-nums">{fmt(w.nisabValue)}</dd></>}
                      {w.separate && (["gold", "silver", "cash"] as const).map((k) => {
                        const x = w.separate![`${k}Due` as const];
                        return x > 0 ? <Fragment key={k}><dt className="text-ink-600">{t.dueWealth.split(" (")[0]} {t.separate[k]}</dt><dd className="text-end tabular-nums">{fmt(x)}</dd></Fragment> : null;
                      })}
                    </dl>
                  )}
                  {!w.missingPrice && <Status ok={w.reached} t={t} />}
                  {w.notes.length > 0 && <ul className="mt-3 space-y-1.5">{w.notes.map((x) => <li key={x} className="rounded-lg bg-gold/[.12] px-3 py-2 text-[.8rem] leading-relaxed text-ink">{t.notes[x]}</li>)}</ul>}
                </Block>
              )}
              {hasIncome && (
                <Block title={t.dueIncome} amount={r.income.due > 0 ? fmt(r.income.due) : null}>
                  {!(n("goldPrice") > 0) ? <p className="text-[.86rem] text-[#8A4B1F]">{t.needGold}</p> : (
                    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-[.86rem]">
                      {n("salary") > 0 && <><dt className="text-ink-600">{t.salaryLine}</dt><dd className="text-end tabular-nums">{r.income.salaryReached ? fmt(r.income.salaryDue) : t.notReached}</dd></>}
                      {n("rentNet") + n("rentGross") > 0 && <><dt className="text-ink-600">{n("rentNet") > 0 ? t.rentLineNet : t.rentLineGross}</dt><dd className="text-end tabular-nums">{r.income.rentReached ? fmt(r.income.rentDue) : t.notReached}</dd></>}
                    </dl>
                  )}
                </Block>
              )}
              {n("cropsKg") > 0 && (
                <Block title={t.dueCrops} amount={r.crops.dueKg > 0 ? `${kg(r.crops.dueKg)} kg` : null} sub={r.crops.dueValue > 0 ? fmt(r.crops.dueValue) : undefined}>
                  <p className="mb-1 text-[.8rem] text-ink-400">{t.cropKinds[cropKind]}</p>
                  {!r.crops.zakatable ? <p className="text-[.84rem] text-ink-600">{t.cropNotZakatable}</p> : <>
                    <p className="text-[.84rem] text-ink-600">{fill(t.cropsRate, { rate: kg(r.crops.rate * 100) })} · {r.crops.nisabApplies ? fill(t.cropsNisab, { kg: NISAB_CROPS_KG }) : t.cropsNoNisab}</p>
                    {r.crops.nisabApplies && <Status ok={r.crops.reached} t={t} />}
                  </>}
                </Block>
              )}
              {(r.livestock.any || r.livestock.exemptFed || n("camels") + n("cattle") + n("sheep") > 0) && (
                <Block title={t.dueLivestock} amount={null}>
                  {r.livestock.exemptFed ? <p className="text-[.84rem] text-ink-600">{t.fedExempt}</p> : (
                    <ul className="space-y-1 text-[.9rem]">
                      {([["camels", r.livestock.camels], ["cattle", r.livestock.cattle], ["sheep", r.livestock.sheep]] as const).filter(([k]) => n(k) > 0).map(([k, list]) => (
                        <li key={k} className="flex justify-between gap-3"><span className="text-ink-600">{t[k]} ({n(k)})</span><span className="text-end font-medium text-emerald">{list.length ? animals(list) : t.notReached}</span></li>
                      ))}
                    </ul>
                  )}
                </Block>
              )}
              {r.fitr.kg > 0 && (
                <Block title={t.dueFitr} amount={`${kg(r.fitr.kg)} kg`} sub={r.fitr.value > 0 ? fmt(r.fitr.value) : undefined}>
                  <p className="text-[.84rem] text-ink-600">{fill(t.fitrLine, { kg: kg(r.fitr.kg), per: kg(r.fitr.perPersonKg) })}</p>
                  <p className="mt-1 text-[.8rem] text-ink-400">{madhhab === "hanafi" ? t.fitrHanafi : madhhab === "qaradawi" ? t.fitrQaradawi : t.fitrOthers}</p>
                </Block>
              )}
              {total > 0 && (
                <p className="flex items-baseline justify-between gap-3 rounded-2xl bg-emerald px-5 py-4 text-parchment">
                  <span className="text-[.92rem]">{t.total}</span><span className="font-display text-[1.6rem] tabular-nums">{fmt(total)}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="rounded-[22px] bg-parchment p-5 hairline sm:p-6">
          <h2 className="mb-3 font-display text-[1.3rem] text-ink">{t.evidenceTitle}</h2>
          <ul className="space-y-2.5 text-[.86rem] leading-relaxed text-ink-600">
            {(["nisab", "trade", "crops", "livestock", "fitr", "recipients", "qaradawi"] as const).map((k) => <li key={k} className="flex gap-2.5"><BookOpen className="mt-1 h-3.5 w-3.5 shrink-0 text-gold-600" />{t.evidence[k]}</li>)}
          </ul>
          {madhhab === "maliki" && <p className="mt-3 flex gap-2.5 text-[.86rem] leading-relaxed text-ink-600"><BookOpen className="mt-1 h-3.5 w-3.5 shrink-0 text-gold-600" />{t.kifaya.recipients} ({t.kifaya.work}, p. {KIFAYA.pages.recipients})</p>}
          <p className="mt-4 text-[.78rem] text-ink-400">{t.estimates}</p>
        </div>

        <aside className="rounded-[22px] border border-[rgba(155,59,46,.2)] bg-[#FBF3EF] p-5 text-[.86rem] leading-relaxed text-ink-600">
          <p className="mb-1.5 flex items-center gap-2 font-semibold text-[#8A3428]"><AlertTriangle className="h-4 w-4" />{t.disclaimerTitle}</p>
          <p>{t.disclaimer}</p>
          <a href={programHref} className="mt-3 inline-flex items-center gap-2 font-medium text-emerald underline-offset-4 hover:underline print:hidden"><BookOpen className="h-4 w-4" />{t.learnMore}</a>
        </aside>
      </section>
    </div>
  );
}

function KaratSelect({ label, value, onChange }: { label: string; value: Karat; onChange: (k: Karat) => void }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value) as Karat)} aria-label={label} className="h-11 rounded-xl bg-white/70 px-2 tabular-nums hairline">
        {KARATS.map((k) => <option key={k} value={k}>{k} k</option>)}
      </select>
    </label>
  );
}

function Block({ title, amount, sub, children }: { title: string; amount: string | null; sub?: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-[rgba(120,138,132,.25)] pt-4 first:border-0 first:pt-0">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="font-medium text-ink">{title}</h3>
        {amount && <span className="text-end"><span className="font-display text-[1.25rem] tabular-nums text-emerald">{amount}</span>{sub && <span className="block text-[.8rem] tabular-nums text-ink-400">≈ {sub}</span>}</span>}
      </div>
      {children}
    </div>
  );
}

function Status({ ok, t }: { ok: boolean; t: T }) {
  return <p className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[.76rem] font-medium ${ok ? "bg-emerald/10 text-emerald" : "bg-parchment-200 text-ink-600"}`}><Sprout className="h-3 w-3" />{ok ? t.reached : t.notReached}</p>;
}
