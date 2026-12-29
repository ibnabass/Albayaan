import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { Teacher } from "@/lib/content/types";
import { pick } from "@/lib/l10n";
import { Flip } from "@/components/site/Ornaments";
import { ArchMonogram } from "@/components/ui";

export const teacherName = (t: Teacher, locale: Locale) =>
  `${pick(t.honorific, locale)} ${locale === "ar" && t.name_ar ? t.name_ar : t.name}`.trim();

const RATIO = { individual: "1/1", pair: "1/2", group: "5–10" } as const;

/** Carte éditoriale en arche : monogramme, nom, spécialités, formats */
export function TeacherCard({ teacher, locale, t }: { teacher: Teacher; locale: Locale; t: Messages }) {
  return (
    <article className="group text-center">
      <Link href={`/${locale}/enseignants/${teacher.slug}`} className="block" aria-label={`${t.teachersPage.profile} — ${teacherName(teacher, locale)}`}>
        <div className="relative transition-transform duration-700 group-hover:-translate-y-1.5">
          {teacher.photo_url ? (
            <div className="arch relative aspect-[3/4] overflow-hidden bg-emerald">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={teacher.photo_url} alt="" className="h-full w-full object-cover" />
            </div>
          ) : (
            <ArchMonogram letter={teacher.monogram} />
          )}
          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-1.5" dir="ltr">
            {teacher.formats.map((f) => <span key={f} className="rounded-full bg-parchment/10 px-2.5 py-1 text-[.72rem] text-gold-300 backdrop-blur">{RATIO[f]}</span>)}
          </div>
        </div>
        <h3 className="mt-5 font-display text-[1.25rem] text-ink transition-colors group-hover:text-emerald">{teacherName(teacher, locale)}</h3>
      </Link>
      <p className="mt-1 text-[.86rem] text-ink-400">{teacher.subjects.slice(0, 2).map((s) => pick(s, locale)).join(" · ")}</p>
      <p className="mt-1.5 text-[.76rem] text-gold-600">{teacher.teaching_languages.map((l) => t.common.languages[l]).join(" · ")}</p>
      <Link href={`/${locale}/enseignants/${teacher.slug}`} className="ink-link mt-3 inline-flex items-center gap-1.5 text-[.85rem] font-medium text-emerald">
        {t.teachersPage.profile}<ArrowUpRight className={`h-3.5 w-3.5 ${Flip}`} />
      </Link>
    </article>
  );
}
