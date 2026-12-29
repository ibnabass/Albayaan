"use client";
/** Onglets de l'administration, avec l'onglet courant mis en évidence */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, ClipboardList, FileText, Gauge, LayoutDashboard, Landmark, Mail, Megaphone, Tags, UserCog, Users } from "lucide-react";

const ICONS = { dashboard: LayoutDashboard, stats: BarChart3, enrolments: ClipboardList, groups: Users, agenda: CalendarDays, accounts: UserCog, content: FileText, communication: Megaphone, payments: Landmark, pricing: Tags, messages: Mail, system: Gauge } as const;

export function AdminNav({ tabs }: { tabs: { href: string; label: string; icon: keyof typeof ICONS }[] }) {
  const path = usePathname() ?? "";
  const active = tabs.reduce<string | null>((best, t) => (path === t.href || path.startsWith(`${t.href}/`)) && (!best || t.href.length > best.length) ? t.href : best, null);
  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {tabs.map(({ href, label, icon }) => {
        const Icon = ICONS[icon];
        const on = href === active;
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className={`flex flex-none items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-[.86rem] ${on ? "bg-parchment text-emerald" : "text-parchment/75 hover:bg-parchment/10 hover:text-parchment"}`}>
            <Icon className={`h-4 w-4 ${on ? "text-gold-600" : "text-gold-300"}`} />{label}
          </Link>
        );
      })}
    </nav>
  );
}
