import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { requireRole } from "@/lib/auth";
import { getUnreadCounts } from "@/lib/comm/queries";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Khatam } from "@/components/site/Ornaments";
import { AdminNav } from "@/components/admin/AdminNav";

/** Toute la zone /admin est réservée au rôle « admin » (vérifié côté serveur + RLS en base). */
export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // En mode démo (Supabase non configuré) l'administration s'ouvre sur des données d'exemple ; sinon le rôle admin est exigé.
  const admin = hasSupabase() ? await requireRole(["admin"], locale, `/${locale}/admin`) : null;
  const t = getMessages(locale);
  const comm = { ...(await getUnreadCounts()), userId: admin?.id ?? null };
  const tabs = [
    { href: `/${locale}/admin`, label: t.admin.tabs.dashboard, icon: "dashboard" as const },
    { href: `/${locale}/admin/statistiques`, label: t.admin.tabs.stats, icon: "stats" as const },
    { href: `/${locale}/admin/inscriptions`, label: t.admin.tabs.enrolments, icon: "enrolments" as const },
    { href: `/${locale}/admin/groupes`, label: t.admin.tabs.groups, icon: "groups" as const },
    { href: `/${locale}/admin/agenda`, label: t.admin.tabs.agenda, icon: "agenda" as const },
    { href: `/${locale}/admin/comptes`, label: t.admin.tabs.accounts, icon: "accounts" as const },
    { href: `/${locale}/admin/contenus`, label: t.admin.tabs.content, icon: "content" as const },
    { href: `/${locale}/admin/communication`, label: t.admin.tabs.communication, icon: "communication" as const },
    { href: `/${locale}/admin/paiements`, label: t.admin.tabs.payments, icon: "payments" as const },
    { href: `/${locale}/admin/tarifs`, label: t.admin.tabs.pricing, icon: "pricing" as const },
    { href: `/${locale}/admin/messages`, label: t.admin.tabs.messages, icon: "messages" as const },
    { href: `/${locale}/admin/systeme`, label: t.admin.tabs.system, icon: "system" as const },
  ];
  return (
    <>
      <SiteHeader locale={locale} t={t.site} isAdmin isAuthed current="admin" comm={comm} commLabels={{ bell: t.comm.bell, inbox: t.comm.inbox }} />
      <div className="relative bg-emerald-900 text-parchment">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.08]" />
        <div className="relative mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
          <p className="flex items-center gap-2.5 font-display text-[1.2rem]"><Khatam className="h-5 w-5 text-gold" sw={1.4} />{t.admin.title}</p>
          <AdminNav tabs={tabs} />
        </div>
      </div>
      <main className="mx-auto max-w-[1240px] px-5 py-10">{children}</main>
    </>
  );
}
