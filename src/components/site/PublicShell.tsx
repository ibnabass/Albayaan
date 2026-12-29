import type { Locale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getSessionUser } from "@/lib/auth";
import { hasSupabase } from "@/lib/env";
import { getUnreadCounts } from "@/lib/comm/queries";
import { SiteHeader, type NavKey } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { AppTabBar } from "@/components/app/AppTabBar";

/** Gabarit des pages publiques : en-tête (lien admin si rôle admin) + contenu + pied de page */
export async function PublicShell({ locale, current, children }: { locale: Locale; current?: NavKey; children: React.ReactNode }) {
  const t = getMessages(locale);
  const user = await getSessionUser();
  // Messagerie et notifications : pour les utilisateurs connectés (et en démonstration, sans base)
  const comm = user || !hasSupabase() ? { ...(await getUnreadCounts()), userId: user?.id ?? null } : null;
  return (
    <>
      <SiteHeader locale={locale} t={t.site} isAdmin={user?.role === "admin"} isAuthed={Boolean(user)} isTeacher={user?.role === "teacher"} current={current} comm={comm} commLabels={{ bell: t.comm.bell, inbox: t.comm.inbox }} />
      <main id="contenu">{children}</main>
      <SiteFooter locale={locale} t={t.site} />
      <AppTabBar locale={locale} comm={comm} labels={t.app.tabs}
        role={user ? (user.role === "teacher" ? "teacher" : user.role === "admin" ? null : "learner") : hasSupabase() ? null : "learner"} />
    </>
  );
}
