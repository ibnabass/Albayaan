"use server";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Validation / refus d'un virement par l'administration (RLS « payments_admin_update » en base). */
export async function decidePayment(form: FormData) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") throw new Error("Forbidden");
  const id = String(form.get("id"));
  const decision = String(form.get("decision"));
  const locale = String(form.get("locale") ?? "fr");
  const supabase = await createClient();
  if (!supabase) return;
  await supabase.from("payments")
    .update({ status: decision === "validate" ? "succeeded" : "rejected", validated_by: user.id, validated_at: new Date().toISOString() })
    .eq("id", id).eq("status", "awaiting_validation");
  revalidatePath(`/${locale}/admin/paiements`);
}
