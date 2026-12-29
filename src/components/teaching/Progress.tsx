/** Bilan pédagogique et progression de récitation — partagés entre l'espace enseignant et « Mes cours ». */
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { formatDate } from "@/lib/l10n";
import { SURAHS, surahName } from "@/lib/teaching/quran";
import type { Recitation, Report } from "@/lib/teaching/types";
import { SkillDots } from "./ui";

export function ReportCard({ r, locale, t, author }: { r: Report; locale: Locale; t: Messages; author?: string | null }) {
  const tt = t.teach;
  const advTone = r.advice === "advance" ? "bg-emerald text-parchment" : r.advice === "consolidate" ? "bg-gold/25 text-gold-600" : "bg-parchment-100 text-ink-600 hairline";
  return (
    <article className="relative rounded-[18px] bg-parchment-100/50 p-5 hairline">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <time className="font-display text-[1.05rem] text-ink" dateTime={r.created_at}>{formatDate(r.created_at, locale)}</time>
        {author && <span className="text-[.78rem] text-ink-400">{tt.report.by} {author}</span>}
        {!r.shared && <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[.7rem] text-ink-400">{tt.report.private}</span>}
        <span className={`ms-auto rounded-full px-2.5 py-0.5 text-[.74rem] font-medium ${advTone}`}>{tt.report.adviceOpts[r.advice]}</span>
      </header>
      {Object.keys(r.skills).length > 0 && (
        <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {Object.entries(r.skills).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3"><dt className="text-[.84rem] text-ink-600">{tt.skills[k as keyof typeof tt.skills] ?? k}</dt><dd><SkillDots value={v} /></dd></div>
          ))}
        </dl>
      )}
      <div className="mt-4 space-y-2 text-[.9rem] leading-relaxed">
        {r.strengths && <p><span className="font-medium text-emerald">{tt.report.strengths} · </span><bdi>{r.strengths}</bdi></p>}
        {r.to_improve && <p><span className="font-medium text-gold-600">{tt.report.to_improve} · </span><bdi>{r.to_improve}</bdi></p>}
        {r.next_goals && <p><span className="font-medium text-ink">{tt.report.next_goals} · </span><bdi>{r.next_goals}</bdi></p>}
      </div>
    </article>
  );
}

/** Versets acquis : pour chaque verset, la dernière appréciation (mémorisation ou révision) fait foi ; « à revoir » le retire. */
export function memorizedBySurah(logs: Recitation[]) {
  const last = new Map<string, Recitation["grade"]>();
  for (const l of [...logs].filter((x) => x.kind !== "reading").sort((a, b) => a.created_at.localeCompare(b.created_at)))
    for (let v = l.from_ayah; v <= l.to_ayah; v++) last.set(`${l.surah}:${v}`, l.grade);
  const per = new Map<number, number>();
  for (const [k, g] of last) if (g !== "review") { const s = Number(k.split(":")[0]); per.set(s, (per.get(s) ?? 0) + 1); }
  return [...per.entries()].sort((a, b) => b[0] - a[0]);
}

export function RecitationProgress({ logs, locale, t }: { logs: Recitation[]; locale: Locale; t: Messages }) {
  const rows = memorizedBySurah(logs);
  const total = rows.reduce((a, [, n]) => a + n, 0);
  if (!logs.length) return <p className="text-[.88rem] text-ink-400">{t.teach.recitation.empty}</p>;
  return (
    <div>
      <p className="font-display text-[2rem] leading-none text-emerald"><span dir="ltr">{total}</span> <span className="text-[1rem] text-ink-600">{t.teach.recitation.memorized}</span></p>
      <ul className="mt-4 space-y-2.5">
        {rows.map(([s, n]) => {
          const max = SURAHS[s - 1][2];
          return (
            <li key={s}>
              <div className="flex justify-between text-[.84rem]"><span className="text-ink">{surahName(s, locale)}</span><span className="text-ink-400" dir="ltr">{n}/{max}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-gold/20"><div className="h-full rounded-full bg-emerald" style={{ width: `${Math.round((n / max) * 100)}%` }} /></div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
