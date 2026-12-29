import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, Award, Clock, Info, PlayCircle } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { learnerScope } from "@/lib/teaching/guard";
import { getAttempts, getExams } from "@/lib/exams/queries";
import { examWindow } from "@/lib/exams/types";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip } from "@/components/site/Ornaments";
import { PageHero, SampleNote } from "@/components/ui";
import { SpaceTabs } from "@/components/scheduling/ui";
import { dueLabel } from "@/components/teaching/ui";
import { startExam } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").exams.title, robots: { index: false } };
}

export default async function MyExams({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ err?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const e = t.exams;
  const { groups, demo, me, tz } = await learnerScope(locale, `/${locale}/espace/examens`);
  const exams = await getExams(groups.map((g) => g.id), { publishedOnly: true });
  const attempts = await getAttempts({ examIds: exams.map((x) => x.id), learnerId: me });
  const now = Date.now();
  const order = { open: 0, upcoming: 1, closed: 2 } as const;
  const list = [...exams].sort((a, b) => order[examWindow(a, now)] - order[examWindow(b, now)] || a.opens_at.localeCompare(b.opens_at));

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={t.learnerSchedule.kicker} title={e.title} lead={e.lead}>
        <SpaceTabs locale={locale} t={t} current="exams" />
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto grid max-w-[1240px] items-start gap-6 px-5 pb-24 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {sp.err && <p role="alert" className="flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.9rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{e.errors[sp.err as keyof typeof e.errors] ?? e.errors.generic}</p>}
          {list.map((x) => {
            const w = examWindow(x, now);
            const mine = attempts.filter((a) => a.exam_id === x.id);
            const current = mine.find((a) => a.status === "in_progress" && new Date(a.deadline_at).getTime() > now);
            const last = mine.find((a) => a.status !== "in_progress") ?? mine[0];
            const left = x.max_attempts - mine.length;
            const g = groups.find((y) => y.id === x.group_id);
            return (
              <article key={x.id} className={`rounded-[22px] p-6 hairline ${w === "open" ? "bg-parchment shadow-leaf" : "bg-parchment"}`}>
                <div className="flex flex-wrap items-center gap-2 text-[.76rem]">
                  <span className={`rounded-full px-2.5 py-0.5 font-medium ${x.kind === "level" ? "bg-emerald text-parchment" : "bg-gold/[.12] text-gold-600"}`}>{e.kind[x.kind]}</span>
                  <span className={`rounded-full px-2.5 py-0.5 ${w === "open" ? "bg-emerald/10 text-emerald" : "bg-parchment-100 text-ink-400 hairline"}`}>{e.window[w]}</span>
                  <span className="text-ink-400">{g?.name}</span>
                </div>
                <h2 className="mt-3 font-display text-[1.4rem] leading-snug text-ink">{x.title}</h2>
                {x.description && <p dir="auto" className="mt-1 text-[.92rem] leading-relaxed text-ink-600">{x.description}</p>}
                <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[.84rem] text-ink-600">
                  <div><dt className="inline text-ink-400">{w === "upcoming" ? e.opens : e.closes} </dt><dd className="inline">{dueLabel(w === "upcoming" ? x.opens_at : x.closes_at, locale, tz)}</dd></div>
                  <div className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-gold-600" /><dd dir="ltr">{x.duration_min} {e.minutes}</dd></div>
                  <div><dt className="inline text-ink-400">{e.passMark} </dt><dd className="inline" dir="ltr">{x.pass_mark} %</dd></div>
                  <div><dt className="inline text-ink-400">{e.attempts} </dt><dd className="inline" dir="ltr">{mine.length}/{x.max_attempts}</dd></div>
                </dl>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {current ? (
                    <Link href={`/${locale}/espace/examens/tentative/${current.id}`} className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[.9rem] font-semibold text-ink"><PlayCircle className="h-4 w-4" />{e.resume}</Link>
                  ) : w === "open" && left > 0 ? (
                    <form action={startExam}><input type="hidden" name="locale" value={locale} /><input type="hidden" name="exam" value={x.id} />
                      <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.9rem] font-medium text-parchment"><PlayCircle className="h-4 w-4" />{e.start}</button></form>
                  ) : null}
                  {last && last.status !== "in_progress" && (
                    <Link href={`/${locale}/espace/examens/tentative/${last.id}`} className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[.9rem] text-emerald hairline hover:bg-emerald/5">
                      {last.status === "graded" && last.percent !== null
                        ? <><span dir="ltr">{last.score}/{last.max_score}</span> · {last.passed ? e.result.passed : e.result.failed}</>
                        : e.result.pending}
                      <ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
                  )}
                  {last?.passed && x.kind === "level" && <Link href={`/${locale}/espace/attestations`} className="ink-link inline-flex items-center gap-1.5 text-[.86rem] text-gold-600"><Award className="h-4 w-4" />{e.result.seeCert}</Link>}
                </div>
              </article>
            );
          })}
          {!list.length && <p className="rounded-[22px] bg-parchment-100 p-10 text-center text-ink-600">{e.none}</p>}
        </div>
        <aside className="relative overflow-hidden rounded-[22px] bg-emerald p-6 text-parchment lg:sticky lg:top-24">
          <span className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
          <h2 className="relative flex items-center gap-2 font-display text-[1.25rem] text-gold-300"><Info className="h-5 w-5" />{e.rules.title}</h2>
          <ul className="relative mt-4 space-y-3 text-[.9rem] leading-relaxed text-parchment/90">
            {(["timer", "autosave", "end", "certificate"] as const).map((k) => <li key={k} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{e.rules[k]}</li>)}
          </ul>
        </aside>
      </section>
    </PublicShell>
  );
}
