import "server-only";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getGroups } from "@/lib/scheduling/queries";
import { DEMO_LEARNER, DEMO_TEACHER_SLUG } from "@/lib/scheduling/sample";

/** Enseignant (ou admin) connecté et ses groupes ; en démo : l'enseignante d'exemple Aïcha Diop */
export async function teacherScope(locale: Locale, next: string) {
  const user = await getSessionUser();
  if (hasSupabase()) {
    if (!user) redirect(`/${locale}/connexion?next=${encodeURIComponent(next)}`);
    if (!["teacher", "admin"].includes(user.role)) redirect(`/${locale}?acces=refuse`);
  }
  const { list, demo } = await getGroups(); // RLS : l'enseignant ne reçoit que ses groupes
  const groups = demo ? list.filter((g) => g.teacher_slug === DEMO_TEACHER_SLUG) : list;
  return { user, demo, groups, tz: user?.timezone ?? "Europe/Paris" };
}

/** Apprenant connecté et ses groupes ; en démo : l'apprenante d'exemple Fatou Sow */
export async function learnerScope(locale: Locale, next: string) {
  const user = await getSessionUser();
  if (hasSupabase() && !user) redirect(`/${locale}/connexion?next=${encodeURIComponent(next)}`);
  const me = user?.id ?? DEMO_LEARNER;
  const { list, demo } = await getGroups();
  return { user, demo, me, groups: list.filter((g) => g.members.some((m) => m.learner_id === me)), tz: user?.timezone ?? "Europe/Paris" };
}
