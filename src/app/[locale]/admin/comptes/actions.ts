"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { env, hasSupabase } from "@/lib/env";
import { requireRole } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";

const get = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const ROLES = ["learner", "parent", "teacher", "admin"];

async function ctx(form: FormData) {
  const l = get(form, "locale", 2);
  const locale = isLocale(l) ? l : "fr";
  const back = get(form, "back", 300) || `/${locale}/admin/comptes`;
  const go = (q: string): never => redirect(`${back}${back.includes("?") ? "&" : "?"}${q}`);
  if (!hasSupabase()) go("demo=1");
  const admin = await requireRole(["admin"], locale, back);
  return { locale, go, admin, db: (await createClient())! };
}
const errCode = (m?: string) => (/demote yourself/.test(m ?? "") ? "self" : /last admin/.test(m ?? "") ? "last" : "generic");

export async function setRole(form: FormData) {
  const { go, db, locale } = await ctx(form);
  const role = get(form, "role", 10);
  if (!ROLES.includes(role)) go("err=generic");
  const { error } = await db.rpc("set_user_role", { p_user: get(form, "user", 40), p_role: role });
  if (error) go(`err=${errCode(error.message)}`);
  revalidatePath(`/${locale}/admin`, "layout");
  go("ok=1");
}

/** Suspension : bloque la connexion (Supabase Auth, clé de service) — réversible */
export async function toggleSuspend(form: FormData) {
  const { go, admin } = await ctx(form);
  if (!env.supabaseServiceKey) go("err=service");
  const user = get(form, "user", 40), suspend = get(form, "suspend", 1) === "1";
  if (user === admin.id) go("err=self");
  const svc = createServiceClient();
  const { error } = await svc.auth.admin.updateUserById(user, { ban_duration: suspend ? "876000h" : "none" });
  if (error) go("err=generic");
  await svc.from("admin_audit").insert({ actor_id: admin.id, action: suspend ? "suspend" : "reactivate", target_type: "profile", target_id: user });
  go("ok=1");
}

export async function linkTeacherCard(form: FormData) {
  const { go, db } = await ctx(form);
  const teacher = get(form, "teacher", 40), user = get(form, "user", 40);
  const { error } = teacher
    ? await db.rpc("link_teacher", { p_teacher: teacher, p_user: user })
    : await db.from("teachers").update({ profile_id: null }).eq("profile_id", user);
  if (error) go("err=generic");
  go("ok=1");
}

export async function linkChild(form: FormData) {
  const { go, db } = await ctx(form);
  const email = get(form, "email", 200).toLowerCase();
  const { data } = await db.rpc("admin_users", { p_search: email, p_role: null, p_limit: 5 });
  const child = (data ?? []).find((u: { email: string | null }) => u.email?.toLowerCase() === email) as { id: string } | undefined;
  if (!child) go("err=notFound");
  const { error } = await db.rpc("link_parent", { p_parent: get(form, "user", 40), p_child: child!.id, p_link: get(form, "unlink", 1) !== "1" });
  if (error) go("err=generic");
  go("ok=1");
}

/** Invitation : e-mail Supabase Auth, puis rôle appliqué au profil créé */
export async function inviteUser(form: FormData) {
  const { go, admin, locale } = await ctx(form);
  if (!env.supabaseServiceKey) go("err=service");
  const email = get(form, "email", 200).toLowerCase(), name = get(form, "name", 120), role = get(form, "role", 10);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !ROLES.includes(role)) go("err=generic");
  const svc = createServiceClient();
  const { data, error } = await svc.auth.admin.inviteUserByEmail(email, { data: { full_name: name }, redirectTo: `${env.siteUrl}/auth/callback?next=/${locale}/espace/profil` });
  if (error || !data.user) go("err=generic");
  await svc.from("profiles").update({ full_name: name || null, role, locale }).eq("id", data!.user!.id);
  await svc.from("admin_audit").insert({ actor_id: admin.id, action: "invite", target_type: "profile", target_id: data!.user!.id, details: { email, role } });
  go("invited=1");
}

/**
 * Droit à l'effacement : anonymise le profil et ses traces (fonction SQL anonymize_account),
 * supprime les copies déposées, puis supprime le compte de connexion (suppression « douce » Supabase,
 * qui conserve la ligne pour les pièces comptables gardées 10 ans).
 */
export async function anonymizeAccount(form: FormData) {
  const { go, db, admin } = await ctx(form);
  if (!env.supabaseServiceKey) go("err=service");
  const user = get(form, "user", 40);
  if (user === admin.id) go("err=self");
  const svc = createServiceClient();
  const { data: files } = await svc.from("submissions").select("file_path").eq("learner_id", user).not("file_path", "is", null);
  const { error } = await db.rpc("anonymize_account", { p_user: user });
  if (error) go(`err=${/demote first/.test(error.message) ? "adminTarget" : /yourself/.test(error.message) ? "self" : "generic"}`);
  const paths = (files ?? []).map((f) => f.file_path as string).filter(Boolean);
  if (paths.length) await svc.storage.from("course").remove(paths);
  const { error: authErr } = await svc.auth.admin.deleteUser(user, true);
  if (authErr) go("err=authDelete");
  go("ok=anonymized");
}
