/**
 * Tarifs — la base de données est la seule source de vérité.
 * DEMO_PLANS n'est utilisé que si Supabase n'est pas encore configuré (développement / aperçu).
 */
import type { Locale } from "@/i18n/config";
import { pick, type L10n } from "@/lib/l10n";
export { pick, type L10n };

export type Billing = "monthly" | "per_session" | "one_time" | "free";
export type CourseFormat = "individual" | "pair" | "group";
export type Product = "course" | "minbar" | "placement_test";

export type PricePlan = {
  id: string;
  code: string;
  product: Product;
  course_format: CourseFormat | null;
  billing: Billing;
  amount_cents: number;
  currency: string;
  label: L10n;
  description: L10n | null;
  features: L10n[];
  allow_bank_transfer: boolean;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  updated_at?: string;
};

export const PLAN_COLUMNS =
  "id, code, product, course_format, billing, amount_cents, currency, label, description, features, allow_bank_transfer, is_active, is_featured, sort_order, updated_at";

export const CURRENCIES = ["EUR", "XOF", "USD", "GBP", "CAD", "MAD"] as const;
/** Devises sans centimes chez Stripe (le montant est stocké tel quel en unités) */
export const ZERO_DECIMAL = new Set(["XOF", "XAF", "JPY", "KRW"]);

export const toMinor = (amount: number, currency: string) => Math.round(ZERO_DECIMAL.has(currency) ? amount : amount * 100);
export const fromMinor = (minor: number, currency: string) => (ZERO_DECIMAL.has(currency) ? minor : minor / 100);

const LOCALE_TAG: Record<Locale, string> = { fr: "fr-FR", ar: "ar-u-nu-latn", en: "en-GB" };

export function formatPrice(plan: Pick<PricePlan, "amount_cents" | "currency">, locale: Locale) {
  const v = fromMinor(plan.amount_cents, plan.currency);
  return new Intl.NumberFormat(LOCALE_TAG[locale], {
    style: "currency", currency: plan.currency,
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2,
  }).format(v);
}


/** Regroupe les formules de cours par format : une formule principale (mensuelle) + alternatives */
export function groupCoursePlans(plans: PricePlan[]) {
  const order: CourseFormat[] = ["group", "pair", "individual"];
  return order
    .map((f) => {
      const list = plans.filter((p) => p.product === "course" && p.course_format === f && p.is_active).sort((a, b) => a.sort_order - b.sort_order);
      const main = list.find((p) => p.billing === "monthly") ?? list[0];
      return main ? { format: f, main, alternatives: list.filter((p) => p !== main) } : null;
    })
    .filter(Boolean) as { format: CourseFormat; main: PricePlan; alternatives: PricePlan[] }[];
}

export type SaveResult = { ok: true; plan: PricePlan } | { ok: false; error: string };

/** Validation partagée client + serveur */
export function validatePlan(p: PricePlan, t: { errCode: string; errLabel: string; errAmount: string }): string | null {
  if (!/^[a-z0-9_]{2,40}$/.test(p.code)) return t.errCode;
  if (!p.label.fr.trim()) return t.errLabel;
  if (p.billing !== "free" && p.amount_cents <= 0) return t.errAmount;
  return null;
}


const features = (...k: [string, string, string][]) => k.map(([fr, ar, en]) => ({ fr, ar, en }));
const LIVE = ["Classe virtuelle en direct", "قسم افتراضي مباشر", "Live virtual classroom"] as [string, string, string];
const REPLAY = ["Supports et replays", "وسائل وتسجيلات", "Materials and replays"] as [string, string, string];
const TRACK = ["Suivi de progression", "متابعة التقدّم", "Progress tracking"] as [string, string, string];

/** Miroir exact de supabase/seed.sql — uniquement pour le mode démo */
export const DEMO_PLANS: PricePlan[] = [
  { id: "demo-1", code: "group_monthly", product: "course", course_format: "group", billing: "monthly", amount_cents: 4900, currency: "EUR",
    label: { fr: "Cours collectifs", ar: "الدروس الجماعية", en: "Group lessons" },
    description: { fr: "Une petite classe de 5 à 10 apprenants, vivante et suivie.", ar: "قسم صغير من 5 إلى 10 متعلّمين، حيوي ومتابَع.", en: "A small, lively class of 5 to 10 learners, closely followed." },
    features: features(LIVE, REPLAY, TRACK), allow_bank_transfer: true, is_active: true, is_featured: false, sort_order: 10 },
  { id: "demo-2", code: "pair_monthly", product: "course", course_format: "pair", billing: "monthly", amount_cents: 7900, currency: "EUR",
    label: { fr: "Cours en binôme", ar: "الدروس الثنائية", en: "Pair lessons" },
    description: { fr: "À deux, pour progresser ensemble et s'entraîner mutuellement.", ar: "اثنان معًا، للتقدّم المشترك والتدرّب المتبادل.", en: "Two learners progressing together and practising with each other." },
    features: features(LIVE, REPLAY, TRACK), allow_bank_transfer: true, is_active: true, is_featured: false, sort_order: 20 },
  { id: "demo-3", code: "individual_monthly", product: "course", course_format: "individual", billing: "monthly", amount_cents: 12000, currency: "EUR",
    label: { fr: "Cours individuels", ar: "الدروس الفردية", en: "One-to-one lessons" },
    description: { fr: "Un enseignant, un apprenant : programme et rythme sur mesure.", ar: "أستاذ ومتعلّم: برنامج وإيقاع على المقاس.", en: "One teacher, one learner: a programme and pace made to measure." },
    features: features(["Programme personnalisé", "برنامج مخصّص", "Personalised programme"], ["Horaires adaptés", "مواعيد مرنة", "Flexible schedule"], TRACK),
    allow_bank_transfer: true, is_active: true, is_featured: true, sort_order: 30 },
  { id: "demo-4", code: "individual_session", product: "course", course_format: "individual", billing: "per_session", amount_cents: 2500, currency: "EUR",
    label: { fr: "Séance individuelle", ar: "حصّة فردية", en: "Single one-to-one session" },
    description: { fr: "À l'unité, sans engagement.", ar: "بالحصّة، دون التزام.", en: "Pay as you go, no commitment." },
    features: [], allow_bank_transfer: true, is_active: true, is_featured: false, sort_order: 31 },
  { id: "demo-5", code: "minbar_free", product: "minbar", course_format: null, billing: "free", amount_cents: 0, currency: "EUR",
    label: { fr: "Conférences Al-Minbar", ar: "محاضرات المنبر", en: "Al-Minbar lectures" },
    description: { fr: "Accès libre sur inscription, chaque mois.", ar: "دخول حرّ بالتسجيل، كل شهر.", en: "Free access on registration, every month." },
    features: [], allow_bank_transfer: false, is_active: true, is_featured: false, sort_order: 40 },
  { id: "demo-6", code: "placement_free", product: "placement_test", course_format: null, billing: "free", amount_cents: 0, currency: "EUR",
    label: { fr: "Test de positionnement", ar: "اختبار تحديد المستوى", en: "Placement test" },
    description: { fr: "Pour commencer au bon niveau.", ar: "للبدء من المستوى المناسب.", en: "To start at the right level." },
    features: [], allow_bank_transfer: false, is_active: true, is_featured: false, sort_order: 50 },
];
