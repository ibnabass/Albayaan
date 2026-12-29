"use server";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { safeInternalPath } from "@/lib/urls";

/** N'accepte que des chemins internes (évite les redirections ouvertes) */
const safeNext = (next: string, locale: string) => safeInternalPath(next, `/${locale}`);
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function read(form: FormData) {
  const locale = String(form.get("locale"));
  const loc = isLocale(locale) ? locale : "fr";
  return { loc, next: safeNext(String(form.get("next") ?? ""), loc), email: String(form.get("email") ?? "").trim().toLowerCase() };
}
const back = (loc: string, next: string, q: string) => `/${loc}/connexion?${q}&next=${encodeURIComponent(next)}`;

export async function signIn(form: FormData) {
  const { loc, next, email } = read(form);
  const supabase = await createClient();
  if (!supabase) redirect(`/${loc}/connexion`);
  // 10 essais / 15 min par adresse IP et par compte (en plus des limites propres à Supabase)
  const ip = await clientIp();
  if (!(await rateLimit("login", `ip:${ip}`)) || !(await rateLimit("login", `mail:${email}`))) redirect(back(loc, next, "limited=1"));
  const { error } = await supabase.auth.signInWithPassword({ email, password: String(form.get("password") ?? "") });
  if (error) redirect(back(loc, next, "e=1"));
  redirect(next);
}

export async function sendMagicLink(form: FormData) {
  const { loc, next, email } = read(form);
  const supabase = await createClient();
  if (!supabase) redirect(`/${loc}/connexion`);
  if (!EMAIL.test(email)) redirect(back(loc, next, "e=2"));
  if (!(await rateLimit("emailLink", `magic:${email}`))) redirect(back(loc, next, "limited=1"));
  await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  // Même réponse que l'adresse existe ou non (pas d'énumération des comptes)
  redirect(back(loc, next, "sent=1"));
}

/** Mot de passe oublié : e-mail de réinitialisation → /connexion/nouveau-mot-de-passe */
export async function requestPasswordReset(form: FormData) {
  const { loc, next, email } = read(form);
  const supabase = await createClient();
  if (!supabase) redirect(`/${loc}/connexion`);
  if (!EMAIL.test(email)) redirect(back(loc, next, "e=2"));
  if (!(await rateLimit("emailLink", `reset:${email}`))) redirect(back(loc, next, "limited=1"));
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(`/${loc}/connexion/nouveau-mot-de-passe`)}`,
  });
  redirect(back(loc, next, "reset=1"));
}

/** Nouveau mot de passe (après le lien de réinitialisation, ou depuis le profil) */
export async function updatePassword(form: FormData) {
  const { loc } = read(form);
  const page = `/${loc}/connexion/nouveau-mot-de-passe`;
  const supabase = await createClient();
  if (!supabase) redirect(`${page}?demo=1`);
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/${loc}/connexion?next=${encodeURIComponent(page)}`);
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 72) redirect(`${page}?err=short`);
  if (password !== String(form.get("confirm") ?? "")) redirect(`${page}?err=match`);
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect(`${page}?err=${/same|different/i.test(error.message) ? "same" : "1"}`);
  redirect(`${page}?ok=1`);
}
