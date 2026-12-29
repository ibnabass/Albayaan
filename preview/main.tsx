/**
 * Aperçu autonome (sans serveur) des écrans de l'étape 0 :
 * page Tarifs publique + Administration › Tarifs, avec les composants réels du projet.
 * Les modifications faites dans l'admin se reflètent immédiatement sur la page Tarifs (état local).
 */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Landmark, LogIn, Settings, Tags } from "lucide-react";
import { dirOf, locales, localeNames, type Locale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { DEMO_PLANS, formatPrice, pick, type PricePlan, type SaveResult } from "@/lib/pricing";
import { PricingGrid } from "@/components/pricing/PricingGrid";
import { PricingEditor } from "@/components/admin/PricingEditor";
import { Khatam, Logo } from "@/components/site/Ornaments";

type View = "tarifs" | "admin";
const viewFromHash = (): View => (location.hash === "#admin" ? "admin" : "tarifs");

function App({ initial }: { initial: { lang?: Locale; plans?: PricePlan[] } }) {
  const [lang, setLang] = useState<Locale>(initial.lang ?? "fr");
  const [view, setView] = useState<View>(viewFromHash);
  const [plans, setPlans] = useState<PricePlan[]>(initial.plans ?? DEMO_PLANS);
  const [toast, setToast] = useState("");
  const t = getMessages(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dirOf(lang);
    (window as any).claude?.hot?.snapshot?.(() => ({ lang, plans }));
  }, [lang, plans]);
  useEffect(() => {
    const on = () => setView(viewFromHash());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(""), 3600); };
  const go = (v: View) => { location.hash = v; setView(v); scrollTo({ top: 0 }); };

  const notes = {
    fr: { stripe: "Prototype : redirection vers Stripe Checkout pour", bank: "Prototype : création d'un virement en attente de validation pour", saved: "Enregistré dans l'aperçu — en production : table price_plans + historique.", tag: "Aperçu interactif · données de départ" },
    ar: { stripe: "نموذج: تحويل إلى Stripe Checkout من أجل", bank: "نموذج: إنشاء تحويل بانتظار المصادقة من أجل", saved: "حُفظ في المعاينة — في الإنتاج: جدول price_plans مع السجلّ.", tag: "معاينة تفاعلية · بيانات البداية" },
    en: { stripe: "Prototype: redirect to Stripe Checkout for", bank: "Prototype: creating a pending bank transfer for", saved: "Saved in the preview — in production: price_plans table + history.", tag: "Interactive preview · starting data" },
  }[lang];

  const onSave = async (p: PricePlan): Promise<SaveResult> => {
    await new Promise((r) => setTimeout(r, 450));
    const plan = { ...p, id: p.id || `new-${Date.now()}` };
    setPlans((list) => (list.some((x) => x.id === plan.id) ? list.map((x) => (x.id === plan.id ? plan : x)) : [...list, plan]));
    return { ok: true, plan };
  };

  const idx = locales.indexOf(lang);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-parchment/90 backdrop-blur-md hairline-b">
        <nav className="mx-auto flex h-[76px] max-w-[1240px] items-center gap-4 px-4 sm:px-5 lg:gap-6">
          <button onClick={() => go("tarifs")} aria-label={t.site.brand}><Logo brand={t.site.brand} showLatin={lang !== "ar"} /></button>
          <ul className="ms-auto hidden items-center gap-6 md:flex">
            {([["tarifs", t.site.nav.pricing], ["admin", t.site.nav.admin]] as const).map(([v, label]) => (
              <li key={v}><button onClick={() => go(v)} aria-current={view === v ? "page" : undefined} className={`ink-link text-[.92rem] ${view === v ? "text-emerald" : "text-ink-600 hover:text-emerald"}`}>{label}</button></li>
            ))}
          </ul>
          <div className="ms-auto flex items-center gap-2 sm:gap-3 md:ms-0">
            <div role="radiogroup" aria-label="Langue" className="relative flex rounded-full bg-parchment-100 p-1 hairline">
              <span aria-hidden="true" className="absolute bottom-1 top-1 rounded-full bg-emerald shadow-leaf transition-[inset-inline-start] duration-500" style={{ width: "calc((100% - 8px) / 3)", insetInlineStart: `calc(4px + ${idx} * (100% - 8px) / 3)` }} />
              {locales.map((l) => (
                <button key={l} role="radio" aria-checked={l === lang} title={localeNames[l].name} onClick={() => setLang(l)}
                  className={`relative z-10 h-8 w-9 rounded-full text-[.78rem] font-semibold sm:w-10 ${l === "ar" ? "font-amiri text-[1.05rem]" : ""} ${l === lang ? "text-parchment" : "text-ink-600"}`}>{localeNames[l].label}</button>
              ))}
            </div>
            <button onClick={() => go(view === "admin" ? "tarifs" : "admin")} className="grid h-10 w-10 place-items-center rounded-full text-emerald hairline md:hidden" aria-label={t.site.nav.admin}><Settings className="h-4 w-4" /></button>
            <span className="hidden items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.9rem] font-medium text-parchment shadow-leaf lg:flex"><LogIn className="h-4 w-4 rtl:-scale-x-100" />{t.site.nav.login}</span>
          </div>
        </nav>
      </header>

      {view === "tarifs" ? (
        <main key={`t-${lang}`} className="animate-fadeUp">
          <PricingGrid plans={plans} locale={lang} t={t.pricing} demoNote={notes.tag}
            onChoose={(p, m) => say(`${m === "stripe" ? notes.stripe : notes.bank} « ${pick(p.label, lang)} » — ${p.billing === "free" ? t.pricing.free : formatPrice(p, lang)}`)} />
        </main>
      ) : (
        <>
          <div className="relative bg-emerald-900 text-parchment">
            <div className="zellige pointer-events-none absolute inset-0 opacity-[.08]" />
            <div className="relative mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4">
              <p className="flex items-center gap-2.5 font-display text-[1.2rem]"><Khatam className="h-5 w-5 text-gold" sw={1.4} />{t.admin.title}</p>
              <nav className="flex flex-wrap gap-2">
                <span className="flex items-center gap-2 rounded-full bg-parchment/10 px-4 py-2 text-[.88rem]"><Tags className="h-4 w-4 text-gold-300" />{t.admin.tabs.pricing}</span>
                <button onClick={() => say(t.admin.payments.lead)} className="flex items-center gap-2 rounded-full px-4 py-2 text-[.88rem] text-parchment/75 hover:bg-parchment/10"><Landmark className="h-4 w-4 text-gold-300" />{t.admin.tabs.payments}</button>
              </nav>
            </div>
          </div>
          <main key={`a-${lang}`} className="mx-auto max-w-[1240px] animate-fadeUp px-5 py-10">
            <PricingEditor plans={plans} t={t.admin.pricing} locale={lang} onSave={onSave} demoNote={notes.saved} />
          </main>
        </>
      )}

      <footer className="relative overflow-hidden bg-emerald-900 text-parchment">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
        <div className="relative mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-5 py-8 text-[.82rem] text-parchment/60">
          <Logo brand={t.site.brand} showLatin={lang !== "ar"} light />
          <span>{t.site.rights}</span>
        </div>
      </footer>

      <div aria-live="polite" className={`fixed bottom-6 start-1/2 z-50 -translate-x-1/2 transition-all duration-500 rtl:translate-x-1/2 ${toast ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
        <p className="flex w-max max-w-[calc(100vw-32px)] items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-[.86rem] text-parchment shadow-2xl"><Khatam className="h-4 w-4 shrink-0 text-gold" sw={1.5} />{toast}</p>
      </div>
    </div>
  );
}

const start = (d: any = {}) => {
  let lang: Locale | undefined = d.lang;
  try { lang ??= (localStorage.getItem("albayan-lang") as Locale) ?? undefined; } catch {}
  createRoot(document.getElementById("root")!).render(<App initial={{ lang: lang && locales.includes(lang) ? lang : "fr", plans: d.plans }} />);
};
const hot = (window as any).claude?.hot;
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
