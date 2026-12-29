/** Briques serveur de l'espace enseignant / « Mes cours » (phase 4). */
import Link from "next/link";
import { AlertTriangle, Check, FileAudio, FileText, FileVideo, Image as ImageIcon, Info, Link2, Pin } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { formatDate } from "@/lib/l10n";
import type { Announcement, MaterialKind, SubmissionStatus } from "@/lib/teaching/types";

const KIND_ICON = { pdf: FileText, document: FileText, audio: FileAudio, video: FileVideo, image: ImageIcon, link: Link2 } as const;

export function KindIcon({ kind, className = "h-5 w-5" }: { kind: MaterialKind; className?: string }) {
  const I = KIND_ICON[kind];
  return <I className={className} />;
}

export function TeacherTabs({ locale, t, current, toGrade }: { locale: Locale; t: Messages; current: "week" | "groups" | "copies"; toGrade?: number }) {
  const tabs = [["week", `/${locale}/enseignant`], ["groups", `/${locale}/enseignant/groupes`], ["copies", `/${locale}/enseignant/copies`]] as const;
  return (
    <nav className="mt-8 flex w-max max-w-full overflow-x-auto whitespace-nowrap rounded-full bg-parchment-100 p-1 hairline [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={t.teacherSpace.kicker}>
      {tabs.map(([k, href]) => (
        <Link key={k} href={href} aria-current={current === k ? "page" : undefined}
          className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2 text-[.88rem] font-medium ${current === k ? "bg-emerald text-parchment shadow-leaf" : "text-ink-600 hover:text-emerald"}`}>
          {t.teach.tabs[k]}
          {k === "copies" && toGrade ? <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[.7rem] ${current === k ? "bg-gold text-ink" : "bg-gold/[.12] text-gold-600"}`}>{toGrade}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

/** Onglets d'un espace de groupe (?onglet=) */
export function SectionTabs<K extends string>({ base, current, items }: { base: string; current: K; items: { key: K; label: string; count?: number }[] }) {
  return (
    <nav className="flex gap-1 overflow-x-auto hairline-b" role="tablist">
      {items.map((it) => (
        <Link key={it.key} href={`${base}?onglet=${it.key}`} role="tab" aria-selected={current === it.key}
          className={`relative -mb-px inline-flex shrink-0 items-center gap-2 px-4 py-3 text-[.92rem] ${current === it.key ? "font-medium text-emerald" : "text-ink-600 hover:text-emerald"}`}>
          {it.label}
          {it.count !== undefined && <span className="rounded-full bg-parchment-100 px-2 text-[.72rem] text-ink-400 hairline" dir="ltr">{it.count}</span>}
          {current === it.key && <i className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-gold" />}
        </Link>
      ))}
    </nav>
  );
}

export function TeachFlash({ sp, t }: { sp: { ok?: string; err?: string; demo?: string; sent?: string }; t: Messages }) {
  const f = t.teach.flash;
  if (sp.demo) return <p className="mb-6 flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.88rem] text-gold-600"><Info className="h-4 w-4 shrink-0" />{t.sched.demo}</p>;
  if (sp.err) return <p role="alert" className="mb-6 flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.88rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4 shrink-0" />{f.errors[sp.err as keyof typeof f.errors] ?? f.errors.save}</p>;
  if (sp.sent) return <p role="status" className="mb-6 flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.88rem] text-emerald"><Check className="h-4 w-4 shrink-0" />{f.sent}</p>;
  if (sp.ok) return <p role="status" className="mb-6 flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.88rem] text-emerald"><Check className="h-4 w-4 shrink-0" />{f.ok}</p>;
  return null;
}

export const STATUS_PILL: Record<SubmissionStatus | "missing", string> = {
  submitted: "bg-gold/[.12] text-gold-600", graded: "bg-emerald/10 text-emerald", returned: "bg-[#9B3B2E]/10 text-[#9B3B2E]", missing: "bg-parchment-100 text-ink-400",
};

export function StatusPill({ status, t }: { status: SubmissionStatus | "missing"; t: Messages }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[.74rem] font-medium ${STATUS_PILL[status]}`}>{t.teach.grading.status[status]}</span>;
}

/** Cinq points de compétence */
export function SkillDots({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-1" aria-label={`${value}/5`} dir="ltr">
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={`h-2.5 w-2.5 rounded-full ${i <= value ? "bg-emerald" : "bg-gold/25"}`} />)}
    </span>
  );
}

export function AnnouncementCard({ a, locale, t, author, children }: { a: Announcement; locale: Locale; t: Messages; author?: string | null; children?: React.ReactNode }) {
  return (
    <article className={`relative rounded-[20px] p-5 hairline ${a.pinned ? "bg-gold/[.07]" : "bg-parchment"}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[.8rem] text-ink-400">
        {a.pinned && <span className="inline-flex items-center gap-1 font-medium text-gold-600"><Pin className="h-3.5 w-3.5" />{t.teach.news.pinnedBadge}</span>}
        <span>{author ?? a.author_name}</span>
        <time dateTime={a.created_at}>{formatDate(a.created_at, locale, { day: "numeric", month: "long" })}</time>
        <span className="ms-auto flex gap-1">{children}</span>
      </header>
      <p dir="auto" className="mt-2 whitespace-pre-line text-[.96rem] leading-relaxed text-ink">{a.body}</p>
    </article>
  );
}

export function dueLabel(due: string, locale: Locale, tz: string) {
  return formatDate(due, locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz });
}
