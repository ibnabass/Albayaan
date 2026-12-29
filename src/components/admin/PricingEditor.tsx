"use client";
/**
 * Administration › Tarifs — édition de la grille en base.
 * `onSave` est une Server Action (route Next) ou une fonction locale (aperçu).
 */
import { useMemo, useState, useTransition } from "react";
import { Check, Eye, EyeOff, Landmark, Pencil, Plus, Star, X } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { CURRENCIES, formatPrice, fromMinor, pick, toMinor, validatePlan, type SaveResult, type Billing, type CourseFormat, type L10n, type PricePlan, type Product } from "@/lib/pricing";
import { Khatam, Seats } from "@/components/site/Ornaments";

type T = Messages["admin"]["pricing"];

const BILLINGS: Billing[] = ["monthly", "per_session", "one_time", "free"];
const PRODUCTS: Product[] = ["course", "minbar", "placement_test"];
const FORMATS: CourseFormat[] = ["group", "pair", "individual"];
const LANGS: Locale[] = ["fr", "ar", "en"];

type Draft = Omit<PricePlan, "amount_cents" | "features"> & { amount: string; featuresText: L10n };

const toDraft = (p: PricePlan): Draft => ({
  ...p,
  amount: String(fromMinor(p.amount_cents, p.currency)),
  featuresText: { fr: p.features.map((f) => f.fr).join("\n"), ar: p.features.map((f) => f.ar).join("\n"), en: p.features.map((f) => f.en).join("\n") },
});

function fromDraft(d: Draft): PricePlan {
  const lines = (l: Locale) => d.featuresText[l].split("\n").map((s) => s.trim()).filter(Boolean);
  const fr = lines("fr");
  const { amount: _a, featuresText: _f, ...rest } = d;
  return {
    ...rest,
    amount_cents: d.billing === "free" ? 0 : toMinor(Number(d.amount.replace(",", ".")) || 0, d.currency),
    features: fr.map((f, i) => ({ fr: f, ar: lines("ar")[i] ?? "", en: lines("en")[i] ?? "" })),
  };
}

const blank = (): PricePlan => ({
  id: "", code: "", product: "course", course_format: "group", billing: "monthly", amount_cents: 0, currency: "EUR",
  label: { fr: "", ar: "", en: "" }, description: { fr: "", ar: "", en: "" }, features: [],
  allow_bank_transfer: true, is_active: false, is_featured: false, sort_order: 100,
});

const field = "w-full rounded-xl bg-parchment px-3.5 py-2.5 text-[16px] outline-none transition-colors hairline focus:border-emerald sm:text-[.92rem]";
const lbl = "mb-1.5 block text-[.78rem] text-ink-400";

function Toggle({ on, onChange, label, icon: Icon }: { on: boolean; onChange: (v: boolean) => void; label: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-[.82rem] font-medium transition-all ${on ? "bg-emerald text-parchment" : "text-ink-400 hairline hover:text-ink"}`}>
      <Icon className="h-3.5 w-3.5" />{label}
    </button>
  );
}

function PlanForm({ initial, t, locale, onCancel, onSave }: { initial: PricePlan; t: T; locale: Locale; onCancel: () => void; onSave: (p: PricePlan) => Promise<SaveResult> }) {
  const [d, setD] = useState<Draft>(() => toDraft(initial));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [langTab, setLangTab] = useState<Locale>("fr");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const setL = (k: "label" | "description", l: Locale, v: string) => setD((x) => ({ ...x, [k]: { ...(x[k] ?? { fr: "", ar: "", en: "" }), [l]: v } }));
  const preview = useMemo(() => fromDraft(d), [d]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const plan = fromDraft(d);
    const v = validatePlan(plan, t);
    if (v) return setErr(v);
    setErr(null);
    start(async () => {
      const r = await onSave(plan);
      if (!r.ok) setErr(r.error);
    });
  };

  return (
    <form onSubmit={submit} className="animate-fadeUp border-t border-gold/25 bg-parchment-100/60 p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <label><span className={lbl}>{t.code}</span><input id={`code-${initial.id || "new"}`} className={field} value={d.code} onChange={(e) => set("code", e.target.value)} dir="ltr" /></label>
            <label><span className={lbl}>{t.product}</span>
              <select className={field} value={d.product} onChange={(e) => { const v = e.target.value as Product; setD((x) => ({ ...x, product: v, course_format: v === "course" ? x.course_format ?? "group" : null })); }}>
                {PRODUCTS.map((p) => <option key={p} value={p}>{t.products[p]}</option>)}
              </select>
            </label>
            {d.product === "course" && (
              <label><span className={lbl}>{t.format}</span>
                <select className={field} value={d.course_format ?? "group"} onChange={(e) => set("course_format", e.target.value as CourseFormat)}>
                  {FORMATS.map((f) => <option key={f} value={f}>{f === "group" ? "5–10" : f === "pair" ? "1/2" : "1/1"}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_.8fr_.6fr]">
            <label><span className={lbl}>{t.billing}</span>
              <select className={field} value={d.billing} onChange={(e) => set("billing", e.target.value as Billing)}>
                {BILLINGS.map((b) => <option key={b} value={b}>{t.billings[b]}</option>)}
              </select>
            </label>
            <label><span className={lbl}>{t.amount}</span>
              <input className={`${field} tabular-nums`} inputMode="decimal" disabled={d.billing === "free"} value={d.billing === "free" ? "0" : d.amount} onChange={(e) => set("amount", e.target.value)} dir="ltr" />
            </label>
            <label><span className={lbl}>{t.currency}</span>
              <select className={field} value={d.currency} onChange={(e) => set("currency", e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label><span className={lbl}>{t.order}</span><input className={field} type="number" value={d.sort_order} onChange={(e) => set("sort_order", Number(e.target.value))} dir="ltr" /></label>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[.85rem] font-medium text-ink">{t.labels}</span>
              <div className="flex rounded-full bg-parchment p-0.5 hairline">
                {LANGS.map((l) => (
                  <button type="button" key={l} onClick={() => setLangTab(l)} className={`rounded-full px-3 py-1 text-[.75rem] font-semibold ${langTab === l ? "bg-emerald text-parchment" : "text-ink-400"} ${l === "ar" ? "font-amiri text-[.95rem]" : ""}`}>
                    {l === "ar" ? "ع" : l.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3" dir={langTab === "ar" ? "rtl" : "ltr"}>
              <input className={field} placeholder={t.labels} value={d.label[langTab]} onChange={(e) => setL("label", langTab, e.target.value)} />
              <textarea className={`${field} resize-none`} rows={2} placeholder={t.description} value={d.description?.[langTab] ?? ""} onChange={(e) => setL("description", langTab, e.target.value)} />
              <textarea className={`${field} resize-none`} rows={3} placeholder={t.features} value={d.featuresText[langTab]} onChange={(e) => setD((x) => ({ ...x, featuresText: { ...x.featuresText, [langTab]: e.target.value } }))} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Toggle on={d.is_active} onChange={(v) => set("is_active", v)} label={t.active} icon={d.is_active ? Eye : EyeOff} />
            <Toggle on={d.is_featured} onChange={(v) => set("is_featured", v)} label={t.featured} icon={Star} />
            <Toggle on={d.allow_bank_transfer} onChange={(v) => set("allow_bank_transfer", v)} label={t.bankTransfer} icon={Landmark} />
          </div>
        </div>

        {/* Aperçu public en direct */}
        <div>
          <p className={lbl}>{t.preview}</p>
          <div className={`arch-card relative overflow-hidden px-6 pb-6 pt-14 ${preview.is_featured ? "bg-emerald text-parchment" : "bg-parchment text-ink hairline"}`}>
            <span className="arch-frame" />
            {preview.course_format && <div className={preview.is_featured ? "text-emerald-300" : "text-emerald"}><Seats format={preview.course_format} /></div>}
            <p className="mt-5 font-display text-[1.45rem] leading-tight">{pick(preview.label, locale) || "—"}</p>
            <p className="mt-2 text-[.86rem] opacity-75">{pick(preview.description, locale)}</p>
            <p className="mt-5 font-display text-[2.1rem] leading-none" dir="ltr">{preview.billing === "free" ? "0" : formatPrice(preview, locale)}<span className="ms-1.5 font-sans text-[.85rem] opacity-70">{t.billings[preview.billing]}</span></p>
            <ul className="mt-4 space-y-1.5">{preview.features.map((f, i) => <li key={i} className="flex items-center gap-2 text-[.84rem] opacity-85"><Check className="h-3.5 w-3.5 text-gold" />{pick(f, locale)}</li>)}</ul>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button disabled={pending} className="flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-medium text-parchment shadow-leaf hover:bg-emerald-700 disabled:opacity-60">
          <Check className="h-4 w-4" />{pending ? t.saving : t.save}
        </button>
        <button type="button" onClick={onCancel} className="rounded-full px-5 py-3 font-medium text-ink-600 hairline hover:bg-parchment">{t.cancel}</button>
        {err && <p role="alert" className="text-[.85rem] text-[#9B3B2E]">{err}</p>}
      </div>
    </form>
  );
}

export function PricingEditor({ plans: initial, t, locale, onSave, demoNote }: {
  plans: PricePlan[]; t: T; locale: Locale; demoNote?: string; onSave: (p: PricePlan) => Promise<SaveResult>;
}) {
  const [plans, setPlans] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [flash, setFlash] = useState("");
  const sorted = [...plans].sort((a, b) => a.sort_order - b.sort_order);

  const save = async (p: PricePlan) => {
    const r = await onSave(p);
    if (r.ok) {
      setPlans((list) => (list.some((x) => x.id === r.plan.id) ? list.map((x) => (x.id === r.plan.id ? r.plan : x)) : [...list, r.plan]));
      setEditing(null);
      setFlash(t.saved);
      setTimeout(() => setFlash(""), 2600);
    }
    return r;
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{t.title}</h1>
          <p className="mt-1 max-w-2xl text-ink-600">{t.lead}</p>
          {demoNote && <p className="mt-2 text-[.8rem] italic text-gold-600">{demoNote}</p>}
        </div>
        <button onClick={() => setEditing("new")} className="flex items-center gap-2 rounded-full bg-emerald px-5 py-3 font-medium text-parchment shadow-leaf hover:bg-emerald-700"><Plus className="h-4 w-4" />{t.new}</button>
      </div>

      <div className="mt-8 overflow-hidden rounded-[22px] bg-parchment hairline">
        {editing === "new" && <PlanForm initial={blank()} t={t} locale={locale} onCancel={() => setEditing(null)} onSave={save} />}
        <ul>
          {sorted.map((p) => {
            const open = editing === p.id;
            return (
              <li key={p.id} className="hairline-b last:border-0">
                <button onClick={() => setEditing(open ? null : p.id)} aria-expanded={open}
                  className={`group grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4 text-start transition-colors hover:bg-parchment-100 sm:grid-cols-[auto_1.4fr_1fr_1fr_auto] ${p.is_active ? "" : "opacity-60"}`}>
                  <span className={`grid h-11 w-10 place-items-center arch-sm ${p.is_featured ? "bg-gold text-ink" : "bg-emerald text-gold"}`}><Khatam className="h-5 w-5" sw={1.4} /></span>
                  <span className="min-w-0">
                    <span className="block truncate font-display text-[1.12rem] text-ink">{pick(p.label, locale)}</span>
                    <span className="mt-0.5 block truncate text-[.76rem] text-ink-400" dir="ltr" style={{ textAlign: "start" }}>{p.code}</span>
                  </span>
                  <span className="hidden text-[.84rem] text-ink-600 sm:block">{t.products[p.product]}{p.course_format ? ` · ${p.course_format === "group" ? "5–10" : p.course_format === "pair" ? "1/2" : "1/1"}` : ""}</span>
                  <span className="hidden sm:block">
                    <span className="font-display text-[1.15rem] text-emerald" dir="ltr">{p.billing === "free" ? t.billings.free : formatPrice(p, locale)}</span>
                    {p.billing !== "free" && <span className="ms-1 text-[.78rem] text-ink-400">{t.billings[p.billing]}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    {!p.is_active && <span className="rounded-full bg-ink/[.06] px-2 py-0.5 text-[.7rem] text-ink-400">{t.inactive}</span>}
                    {p.is_featured && <Star className="h-4 w-4 fill-gold text-gold" />}
                    {open ? <X className="h-4 w-4 text-ink-400" /> : <Pencil className="h-4 w-4 text-gold-600 opacity-60 group-hover:opacity-100" />}
                  </span>
                </button>
                {open && <PlanForm initial={p} t={t} locale={locale} onCancel={() => setEditing(null)} onSave={save} />}
              </li>
            );
          })}
        </ul>
      </div>

      <div aria-live="polite" className={`fixed bottom-6 start-1/2 z-50 -translate-x-1/2 transition-all duration-500 rtl:translate-x-1/2 ${flash ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
        <p className="flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-[.86rem] text-parchment shadow-2xl"><Check className="h-4 w-4 text-gold" />{flash}</p>
      </div>
    </section>
  );
}

