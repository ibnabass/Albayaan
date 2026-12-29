"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function ctx(form: FormData) {
  const l = String(form.get("locale") ?? "");
  const locale = isLocale(l) ? l : "fr";
  const page = `/${locale}/admin/systeme`;
  if (!hasSupabase()) redirect(`${page}?demo=1`);
  await requireRole(["admin"], locale, page);
  return { locale, page, db: (await createClient())! };
}

/** Supprime le contenu d'exemple (fonction SQL purge_sample_content, réservée aux administrateurs) */
export async function purgeSample(form: FormData) {
  const { page, db } = await ctx(form);
  const { error } = await db.rpc("purge_sample_content", { p_include_placement: form.get("placement") === "on" });
  if (error) redirect(`${page}?err=1`);
  revalidatePath("/", "layout");
  redirect(`${page}?ok=purged`);
}

export async function clearErrors(form: FormData) {
  const { page, db } = await ctx(form);
  const { error } = await db.from("error_log").delete().lt("id", Number.MAX_SAFE_INTEGER);
  if (error) redirect(`${page}?err=1`);
  redirect(`${page}?ok=cleared#erreurs`);
}
