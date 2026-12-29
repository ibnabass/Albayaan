import Link from "next/link";
import { ArrowRight, BookOpen, Landmark, ScrollText } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { DisciplineId, Program } from "@/lib/content/types";
import { pick } from "@/lib/l10n";
import { Flip } from "@/components/site/Ornaments";

export const DISCIPLINE_ICON: Record<DisciplineId, typeof BookOpen> = { arabic: ScrollText, quran: BookOpen, islamic_sciences: Landmark };
export const DISCIPLINE_GLYPH: Record<DisciplineId, string> = { arabic: "ض", quran: "ق", islamic_sciences: "ع" };

/** Barre des 4 niveaux : niveaux couverts en or, les autres estompés */
export function LevelBar({ levels, names, dark }: { levels: number[]; names: string[]; dark?: boolean }) {
  return (
    <ol className="grid grid-cols-4 gap-1.5">
      {names.map((n, i) => {
        const on = levels.includes(i + 1);
        return (
          <li key={n} className="text-[.72rem]">
            <span className={`mb-1.5 block h-[3px] rounded-full ${on ? "bg-gold" : dark ? "bg-parchment/15" : "bg-gold/20"}`} />
            <span className={on ? (dark ? "text-parchment/85" : "text-ink-600") : dark ? "text-parchment/35" : "text-ink-400/60"}>{n}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Carte de formation à sommet en dôme et filet doré */
export function ProgramCard({ program, locale, t, featured = false }: { program: Program; locale: Locale; t: Messages; featured?: boolean }) {
  const Icon = DISCIPLINE_ICON[program.discipline_id];
  return (
    <article className={`group arch-card relative flex h-full flex-col overflow-hidden px-7 pb-7 pt-14 transition-all duration-500 hover:-translate-y-1 ${featured ? "bg-emerald text-parchment shadow-leaf" : "bg-parchment hairline hover:shadow-leaf"}`}>
      <span className={`arch-frame ${featured ? "!border-gold/55" : "group-hover:!border-gold/60"}`} />
      {featured && <div className="zellige-light pointer-events-none absolute inset-0 opacity-[.08]" />}
      <span aria-hidden="true" className={`pointer-events-none absolute -end-1 top-10 font-amiri text-[8rem] leading-none ${featured ? "text-gold/20" : "text-emerald/[.06]"}`}>{DISCIPLINE_GLYPH[program.discipline_id]}</span>
      <div className="relative flex flex-1 flex-col">
        <span className={`grid h-11 w-11 place-items-center rounded-full ${featured ? "bg-gold/15 text-gold-300" : "bg-emerald/[.07] text-emerald"}`}><Icon className="h-5 w-5" /></span>
        <h3 className="mt-5 font-display text-[1.5rem] leading-tight">
          <Link href={`/${locale}/formations/${program.slug}`} className="after:absolute after:inset-0">{pick(program.title, locale)}</Link>
        </h3>
        <p className={`mt-3 text-[.94rem] leading-relaxed ${featured ? "text-parchment/75" : "text-ink-600"}`}>{pick(program.summary, locale)}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {program.formats.map((f) => (
            <span key={f} className={`rounded-full px-3 py-1 text-[.76rem] ${featured ? "bg-parchment/10 text-gold-300" : "bg-parchment-100 text-ink-600 hairline"}`}>
              {t.common.formats[f]} <span dir="ltr" className="opacity-70">{t.common.ratio[f]}</span>
            </span>
          ))}
        </div>
        <div className="mt-auto pt-6">
          <p className={`mb-2 text-[.76rem] ${featured ? "text-parchment/55" : "text-ink-400"}`}>{t.common.levelsLabel}</p>
          <LevelBar levels={program.levels} names={t.common.levels} dark={featured} />
          <span className={`mt-6 inline-flex items-center gap-2 text-[.88rem] font-medium ${featured ? "text-gold-300" : "text-emerald"}`}>
            {t.programsPage.discover}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} />
          </span>
        </div>
      </div>
    </article>
  );
}
