/** Petites briques serveur de la phase 3 : onglets de l'espace apprenant, jauge de places, bandeaux d'état. */
import Link from "next/link";
import { AlertTriangle, Check, Info } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";

export type SpaceTab = "dashboard" | "courses" | "schedule" | "exams" | "certificates" | "enrolments" | "profile";

export function SpaceTabs({ locale, t, current }: { locale: Locale; t: Messages; current: SpaceTab }) {
  const tabs = [
    ["dashboard", `/${locale}/espace`], ["courses", `/${locale}/espace/cours`], ["schedule", `/${locale}/espace/emploi-du-temps`],
    ["exams", `/${locale}/espace/examens`], ["certificates", `/${locale}/espace/attestations`], ["enrolments", `/${locale}/espace/inscriptions`], ["profile", `/${locale}/espace/profil`],
  ] as const;
  return (
    <nav className="mt-8 flex w-max max-w-full overflow-x-auto whitespace-nowrap rounded-full bg-parchment-100 p-1 hairline [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={t.mySpace.kicker}>
      {tabs.map(([k, href]) => (
        <Link key={k} href={href} aria-current={current === k ? "page" : undefined}
          className={`shrink-0 rounded-full px-4 py-2 text-[.86rem] font-medium ${current === k ? "bg-emerald text-parchment shadow-leaf" : "text-ink-600 hover:text-emerald"}`}>{t.learnerSchedule.tabs[k]}</Link>
      ))}
    </nav>
  );
}

export function SeatsBar({ used, max, t }: { used: number; max: number; t: Messages }) {
  const full = used >= max;
  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: max }).map((_, i) => <i key={i} className={`h-2 flex-1 rounded-full ${i < used ? "bg-emerald" : "bg-gold/25"}`} />)}
      </div>
      <p className={`mt-1.5 text-[.76rem] ${full ? "text-gold-600" : "text-ink-400"}`}><span dir="ltr">{used}/{max}</span> · {full ? t.adminGroups.full : `${max - used} ${t.adminGroups.free}`}</p>
    </div>
  );
}

export function Flash({ sp, t }: { sp: { ok?: string; err?: string; demo?: string; generated?: string }; t: Messages }) {
  const d = t.adminGroups.detail;
  if (sp.demo) return <p className="mb-6 flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.88rem] text-gold-600"><Info className="h-4 w-4" />{t.sched.demo}</p>;
  if (sp.err) return <p role="alert" className="mb-6 flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.88rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{d.error}</p>;
  if (sp.generated) return <p className="mb-6 flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.88rem] text-emerald"><Check className="h-4 w-4" /><span dir="ltr">{sp.generated}</span> {d.generated}</p>;
  if (sp.ok) return <p className="mb-6 flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.88rem] text-emerald"><Check className="h-4 w-4" />{d.done}</p>;
  return null;
}

export const fieldCls = "w-full rounded-xl bg-parchment px-3.5 py-2.5 text-[16px] outline-none transition-colors hairline focus:border-emerald sm:text-[.9rem]";
export const TIMEZONES = ["Europe/Paris", "Africa/Dakar", "Africa/Casablanca", "Europe/Brussels", "Europe/London", "America/Montreal", "America/New_York", "Asia/Riyadh"];
