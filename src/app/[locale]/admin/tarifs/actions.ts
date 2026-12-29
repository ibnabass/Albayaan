"use server";
import { revalidatePath } from "next/cache";
import { locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CURRENCIES, PLAN_COLUMNS, validatePlan, type PricePlan, type SaveResult } from "@/lib/pricing";

const BILLINGS = ["monthly", "per_session", "one_time", "free"];
const PRODUCTS = ["course", "minbar", "placement_test"];
const FORMATS = ["individual", "pair", "group"];
const clean = (o: { fr?: string; ar?: string; en?: string } | null | undefined) => ({ fr: (o?.fr ?? "").trim(), ar: (o?.ar ?? "").trim(), en: (o?.en ?? "").trim() });

/** Crée ou met à jour une formule. Double contrôle : rôle admin ici + RLS « price_plans_admin » en base. */
export async function savePlan(input: PricePlan): Promise<SaveResult> {
  const user = await getSessionUser();
  const t = getMessages(user?.locale ?? "fr").admin.pricing;
  if (!user || user.role !== "admin") return { ok: false, error: "Forbidden" };

  // Validation serveur (ne jamais faire confiance au client)
  if (!PRODUCTS.includes(input.product) || !BILLINGS.includes(input.billing)) return { ok: false, error: "Invalid enum" };
  if (input.product === "course" && !FORMATS.includes(input.course_format ?? "")) return { ok: false, error: "Invalid format" };
  if (!(CURRENCIES as readonly string[]).includes(input.currency)) return { ok: false, error: "Invalid currency" };
  const amount = input.billing === "free" ? 0 : Math.round(Number(input.amount_cents));
  if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return { ok: false, error: t.errAmount };

  const row = {
    code: input.code.trim(),
    product: input.product,
    course_format: input.product === "course" ? input.course_format : null,
    billing: input.billing,
    amount_cents: amount,
    currency: input.currency,
    label: clean(input.label),
    description: clean(input.description),
    features: (input.features ?? []).map(clean).filter((f) => f.fr),
    allow_bank_transfer: Boolean(input.allow_bank_transfer),
    is_active: Boolean(input.is_active),
    is_featured: Boolean(input.is_featured),
    sort_order: Math.round(Number(input.sort_order) || 0),
    updated_by: user.id,
  };
  const invalid = validatePlan({ ...input, ...row } as PricePlan, t);
  if (invalid) return { ok: false, error: invalid };

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };
  const query = input.id
    ? supabase.from("price_plans").update(row).eq("id", input.id).select(PLAN_COLUMNS).single()
    : supabase.from("price_plans").insert(row).select(PLAN_COLUMNS).single();
  const { data, error } = await query;
  if (error) return { ok: false, error: error.code === "23505" ? t.errCode : error.message };

  for (const l of locales) { revalidatePath(`/${l}/tarifs`); revalidatePath(`/${l}/admin/tarifs`); }
  return { ok: true, plan: data as PricePlan };
}
