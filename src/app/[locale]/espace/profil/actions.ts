"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const validTz = (tz: string) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } };

/** L'utilisateur met à jour son profil (RLS profiles_update_self ; le rôle reste protégé par trigger) */
export async function updateProfile(form: FormData) {
  const get = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  const l = get("locale", 2);
  const locale = isLocale(l) ? l : "fr";
  if (!hasSupabase()) redirect(`/${locale}/espace/profil?demo=1`);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/espace/profil`);
  const name = get("full_name", 120), phone = get("phone", 30), lang = get("language", 2), tz = get("timezone", 60);
  if (name.length < 2 || !isLocale(lang) || !validTz(tz) || (phone && !/^[+0-9 ().-]{6,30}$/.test(phone))) redirect(`/${locale}/espace/profil?err=1`);
  const { error } = await (await createClient())!.from("profiles").update({ full_name: name, phone: phone || null, locale: lang, timezone: tz }).eq("id", user!.id);
  if (error) redirect(`/${locale}/espace/profil?err=1`);
  revalidatePath(`/${lang}/espace`, "layout");
  redirect(`/${lang}/espace/profil?ok=1`);
}

/** RGPD : demande de suppression du compte (traitée par l'administration sous 30 jours) */
export async function requestDeletion(form: FormData) {
  const l = String(form.get("locale") ?? "");
  const locale = isLocale(l) ? l : "fr";
  const page = `/${locale}/espace/profil`;
  if (!hasSupabase()) redirect(`${page}?demo=1#donnees`);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/connexion?next=${page}`);
  const reason = String(form.get("reason") ?? "").trim().slice(0, 1000) || null;
  await (await createClient())!.from("account_requests").insert({ user_id: user!.id, reason });
  redirect(`${page}?req=sent#donnees`);
}

export async function cancelDeletion(form: FormData) {
  const l = String(form.get("locale") ?? "");
  const locale = isLocale(l) ? l : "fr";
  const page = `/${locale}/espace/profil`;
  if (!hasSupabase()) redirect(`${page}?demo=1#donnees`);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/connexion?next=${page}`);
  await (await createClient())!.from("account_requests").update({ status: "cancelled" }).eq("user_id", user!.id).eq("status", "pending");
  redirect(`${page}?req=cancelled#donnees`);
}
