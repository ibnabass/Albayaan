import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getDisciplines, getTeachers } from "@/lib/content/queries";
import type { ContentLang, DisciplineId } from "@/lib/content/types";
import { pick } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { FilterLink, PageHero, SampleNote } from "@/components/ui";
import { Reveal } from "@/components/ui/client";
import { TeacherCard } from "@/components/teachers/TeacherCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr");
  return { title: t.site.nav.teachers, description: t.teachersPage.lead };
}

const LANGS: ContentLang[] = ["ar", "fr", "en"];

export default async function TeachersPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ discipline?: string; langue?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { discipline, langue } = await searchParams;
  const t = getMessages(locale);
  const tp = t.teachersPage;
  const [disciplines, teachers] = await Promise.all([getDisciplines(), getTeachers()]);
  const d = disciplines.find((x) => x.id === discipline)?.id as DisciplineId | undefined;
  const lang = LANGS.find((l) => l === langue);
  const list = teachers.filter((x) => (!d || x.specialties.includes(d)) && (!lang || x.teaching_languages.includes(lang)));
  const url = (q: { discipline?: string; langue?: string }) => {
    const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
    return `/${locale}/enseignants${s ? `?${s}` : ""}`;
  };

  return (
    <PublicShell locale={locale} current="teachers">
      <PageHero kicker={tp.kicker} title={tp.title} lead={tp.lead} watermark="الأساتذة" />
      <section className="mx-auto max-w-[1240px] px-5 pb-24">
        <div className="flex flex-col gap-4 rounded-[22px] bg-parchment-100/70 p-5 hairline lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 text-[.8rem] text-ink-400">{tp.discipline}</span>
            <FilterLink href={url({ langue: lang })} active={!d}>{t.common.all}</FilterLink>
            {disciplines.map((x) => <FilterLink key={x.id} href={url({ discipline: x.id, langue: lang })} active={d === x.id}>{pick(x.name, locale)}</FilterLink>)}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 text-[.8rem] text-ink-400">{tp.language}</span>
            <FilterLink href={url({ discipline: d })} active={!lang}>{t.common.all}</FilterLink>
            {LANGS.map((l) => <FilterLink key={l} href={url({ discipline: d, langue: l })} active={lang === l}>{t.common.languages[l]}</FilterLink>)}
          </div>
        </div>
        <div className="mt-6 flex items-center justify-between text-[.85rem] text-ink-400">
          <span><span dir="ltr">{list.length}</span> {tp.results}</span>
          {list.some((x) => x.is_sample) && <SampleNote>{t.site.sample}</SampleNote>}
        </div>
        {list.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-parchment-100 p-10 text-center text-ink-400">{tp.empty}</p>
        ) : (
          <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((tc, i) => <Reveal key={tc.slug} delay={(i % 4) * 90}><TeacherCard teacher={tc} locale={locale} t={t} /></Reveal>)}
          </div>
        )}
      </section>
    </PublicShell>
  );
}
