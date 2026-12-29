import "server-only";
import { createClient } from "@/lib/supabase/server";
import { DEMO_PLANS, PLAN_COLUMNS, type PricePlan } from "@/lib/pricing";

/** Formules publiques (actives). Mode démo si Supabase n'est pas configuré. */
export async function getActivePlans(): Promise<{ plans: PricePlan[]; demo: boolean }> {
  const supabase = await createClient();
  if (!supabase) return { plans: DEMO_PLANS, demo: true };
  const { data, error } = await supabase.from("price_plans").select(PLAN_COLUMNS).eq("is_active", true).order("sort_order");
  if (error) throw error;
  return { plans: (data ?? []) as PricePlan[], demo: false };
}

/** Toutes les formules, y compris inactives (administration). */
export async function getAllPlans(): Promise<{ plans: PricePlan[]; demo: boolean }> {
  const supabase = await createClient();
  if (!supabase) return { plans: DEMO_PLANS, demo: true };
  const { data, error } = await supabase.from("price_plans").select(PLAN_COLUMNS).order("sort_order");
  if (error) throw error;
  return { plans: (data ?? []) as PricePlan[], demo: false };
}
