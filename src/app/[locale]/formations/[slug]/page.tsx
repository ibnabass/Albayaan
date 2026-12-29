import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Check } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getDisciplines, getProgram, getPrograms, getTeachers } from "@/lib/content/queries";
import { pick } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker, Seats } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { DISCIPLINE_GLYPH, LevelBar, ProgramCard } from "@/components/programs/ProgramCard";
import { TeacherCard } from "@/components/teachers/TeacherCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const l = isLocale(locale) ? locale : "fr";
  const p = await getProgram(slug);
  return p ? { title: pick(p.title, l), description: pick(p.summary, l) } : {};
}

export default async function ProgramPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const program = await getProgram(slug);
  if (!program) notFound();
  const t = getMessages(locale);
  const p = t.programsPage;
  const [disciplines, teachers, programs] = await Promise.all([getDisciplines(), getTeachers(), getPrograms()]);
  const discipline = disciplines.find((d) => d.id === program.discipline_id);
  const team = teachers.filter((tc) => program.teacher_slugs.includes(tc.slug));
  const others = programs.filter((x) => x.discipline_id === program.discipline_id && x.slug !== program.slug).slice(0, 2);

  return (
    <PublicShell locale={locale} current="programs">
      <section className="relative overflow-hidden pb-16 pt-12">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
        <span aria-hidden="true" className="pointer-events-none absolute -top-6 end-4 font-amiri text-[clamp(10rem,22vw,18rem)] leading-none text-emerald/[.06]">{DISCIPLINE_GLYPH[program.discipline_id]}</span>
        <div className="relative mx-auto max-w-[1240px] px-5">
          <Link href={`/${locale}/formations`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{t.site.nav.programs}</Link>
          <div className="mt-8 grid gap-12 lg:grid-cols-[1.3fr_.7fr]">
            <div className="animate-fadeUp">
              <Kicker>{pick(discipline?.name, locale)}</Kicker>
              <h1 className="font-display text-[clamp(2.3rem,4.6vw,3.6rem)] font-medium leading-[1.06] text-ink">{pick(program.title, locale)}</h1>
              <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-ink-600">{pick(program.summary, locale)}</p>
              {program.is_sample && <p className="mt-4"><SampleNote>{t.site.sample}</SampleNote></p>}

              <h2 className="mt-12 font-display text-[1.6rem] text-ink">{p.objectives}</h2>
              <ul className="mt-5 grid gap-3">
                {program.objectives.map((o, i) => (
                  <li key={i} className="flex items-start gap-4 rounded-2xl bg-parchment p-4 hairline">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald text-gold-300"><Check className="h-4 w-4" /></span>
                    <span className="pt-1 text-ink">{pick(o, locale)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <aside className="arch-card relative h-fit overflow-hidden bg-emerald px-7 pb-8 pt-16 text-parchment shadow-leaf">
              <span className="arch-frame !border-gold/55" />
              <div className="zellige-light pointer-events-none absolute inset-0 opacity-[.08]" />
              <div className="relative space-y-6">
                <div>
                  <p className="mb-2 text-[.78rem] text-parchment/60">{t.common.levelsLabel}</p>
                  <LevelBar levels={program.levels} names={t.common.levels} dark />
                </div>
                {program.rhythm && (
                  <p className="flex items-center gap-2.5 text-[.95rem]"><CalendarDays className="h-4 w-4 text-gold-300" /><span className="text-parchment/60">{p.rhythm} :</span> {pick(program.rhythm, locale)}</p>
                )}
                <div>
                  <p className="mb-3 text-[.78rem] text-parchment/60">{p.formatsTitle}</p>
                  <ul className="space-y-3">
                    {program.formats.map((f) => (
                      <li key={f} className="flex items-center justify-between gap-3 rounded-xl bg-parchment/[.06] px-4 py-3 text-emerald-300">
                        <Seats format={f} />
                        <span className="text-[.9rem] text-parchment">{t.common.formats[f]} <span dir="ltr" className="text-gold-300">{t.common.ratio[f]}</span></span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3 pt-2">
                  <Link href={`/${locale}/tarifs`} className="flex items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-medium text-ink hover:bg-gold-300">{p.ctaPricing}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
                  <Link href={`/${locale}/inscription?programme=${program.slug}`} className="flex items-center justify-center rounded-full py-3 text-[.9rem] font-medium ring-1 ring-gold/40 hover:bg-parchment/5">{p.ctaTest}</Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {team.length > 0 && (
        <section className="bg-parchment-100/60 py-16 hairline-t">
          <div className="mx-auto max-w-[1240px] px-5">
            <h2 className="font-display text-[1.8rem] text-ink">{p.teachers}</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{team.map((tc) => <TeacherCard key={tc.slug} teacher={tc} locale={locale} t={t} />)}</div>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="mx-auto max-w-[1240px] px-5 py-16">
          <h2 className="font-display text-[1.8rem] text-ink">{p.other}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{others.map((o) => <ProgramCard key={o.slug} program={o} locale={locale} t={t} />)}</div>
        </section>
      )}
    </PublicShell>
  );
}
