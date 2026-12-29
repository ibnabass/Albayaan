"use client";
/**
 * Barre d'onglets en bas d'écran (téléphone) : navigation « application » dans les espaces apprenant et enseignant.
 * Visible sur petit écran dans les espaces, et partout quand l'application est installée.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpen, CalendarDays, ClipboardCheck, Home, LayoutGrid, MessageSquare, Users } from "lucide-react";
import { useLiveCounts, type CommCounts } from "@/components/comm/CommIcons";
import { useInstall } from "./pwa";

type Tab = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number; match: RegExp };
export type TabLabels = { space: string; courses: string; schedule: string; messages: string; alerts: string; week: string; groups: string; copies: string; nav: string };

export function AppTabBar({ locale, role, comm, labels }: { locale: string; role: "learner" | "teacher" | null; comm: CommCounts | null; labels: TabLabels }) {
  const path = usePathname() ?? "";
  const { installed } = useInstall();
  const c = useLiveCounts(comm ?? { notifications: 0, messages: 0, userId: null });
  const inLearner = /^\/(fr|ar|en)\/espace(\/|$)/.test(path);
  const inTeacher = /^\/(fr|ar|en)\/enseignant(\/|$)/.test(path);
  const inComm = /^\/(fr|ar|en)\/(messages|notifications)(\/|$)/.test(path);
  const inAdmin = /^\/(fr|ar|en)\/admin(\/|$)/.test(path);
  const kind = inTeacher ? "teacher" : inLearner ? "learner" : role;
  if (!kind || inAdmin || !(inLearner || inTeacher || inComm || (installed && role))) return null;

  const L = (p: string) => `/${locale}${p}`;
  const tabs: Tab[] = kind === "teacher" ? [
    { href: L("/enseignant"), label: labels.week, icon: LayoutGrid, match: /\/enseignant$/ },
    { href: L("/enseignant/groupes"), label: labels.groups, icon: Users, match: /\/enseignant\/(groupes|seances)/ },
    { href: L("/enseignant/copies"), label: labels.copies, icon: ClipboardCheck, match: /\/enseignant\/(copies|devoirs|examens)/ },
    { href: L("/messages"), label: labels.messages, icon: MessageSquare, badge: c.messages, match: /\/messages/ },
    { href: L("/notifications"), label: labels.alerts, icon: Bell, badge: c.notifications, match: /\/notifications/ },
  ] : [
    { href: L("/espace"), label: labels.space, icon: Home, match: /\/espace$/ },
    { href: L("/espace/cours"), label: labels.courses, icon: BookOpen, match: /\/espace\/(cours|examens|attestations)/ },
    { href: L("/espace/emploi-du-temps"), label: labels.schedule, icon: CalendarDays, match: /\/espace\/emploi-du-temps/ },
    { href: L("/messages"), label: labels.messages, icon: MessageSquare, badge: c.messages, match: /\/messages/ },
    { href: L("/notifications"), label: labels.alerts, icon: Bell, badge: c.notifications, match: /\/notifications/ },
  ];

  return (
    <>
      {/* Réserve la place de la barre pour que le bas de page reste lisible */}
      <div aria-hidden="true" className="h-[calc(64px+env(safe-area-inset-bottom))] md:hidden" />
      <nav aria-label={labels.nav} className="fixed inset-x-0 bottom-0 z-50 border-t border-gold/25 bg-page/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {tabs.map(({ href, label, icon: Icon, badge, match }) => {
            const on = match.test(path);
            return (
              <li key={href}>
                <Link href={href} aria-current={on ? "page" : undefined} className={`relative flex h-full flex-col items-center justify-center gap-1 text-[.68rem] font-medium ${on ? "text-emerald" : "text-ink-600"}`}>
                  {on && <span aria-hidden="true" className="absolute top-0 h-[3px] w-8 rounded-b-full bg-gold" />}
                  <span className="relative"><Icon className="h-[22px] w-[22px]" />
                    {Boolean(badge) && <span aria-hidden="true" className="absolute -end-2 -top-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-gold px-1 text-[.62rem] font-bold leading-none text-ink ring-2 ring-parchment" dir="ltr">{badge! > 99 ? "99+" : badge}</span>}</span>
                  <span className="max-w-full truncate px-1">{label}{badge ? <span className="sr-only"> ({badge})</span> : null}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
