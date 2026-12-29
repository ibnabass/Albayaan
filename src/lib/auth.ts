import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/i18n/config";

export type Role = "learner" | "parent" | "teacher" | "admin";
export type SessionUser = { id: string; email: string | null; role: Role; fullName: string | null; locale: Locale; timezone: string };

/** Utilisateur connecté + rôle (lu dans `profiles`), ou null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("role, full_name, locale, timezone").eq("id", user.id).single();
  return {
    id: user.id,
    email: user.email ?? null,
    role: (profile?.role ?? "learner") as Role,
    fullName: profile?.full_name ?? null,
    locale: (profile?.locale ?? "fr") as Locale,
    timezone: profile?.timezone ?? "Europe/Paris",
  };
}

/** Bloque l'accès si l'utilisateur n'a pas l'un des rôles demandés. */
export async function requireRole(roles: Role[], locale: Locale, next: string) {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/connexion?next=${encodeURIComponent(next)}`);
  if (!roles.includes(user.role)) redirect(`/${locale}?acces=refuse`);
  return user;
}
