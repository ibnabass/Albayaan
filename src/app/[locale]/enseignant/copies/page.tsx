import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, PartyPopper } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { teacherScope } from "@/lib/teaching/guard";
import { getAssignments, getSubmissions } from "@/lib/teaching/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip } from "@/components/site/Ornaments";
import { PageHero, SampleNote } from "@/components/ui";
import { TeacherTabs, dueLabel } from "@/components/teaching/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").teach.tabs.copies, robots: { index: false } };
}

export default async function Copies({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const tt = t.teach;
  const { groups, demo, tz } = await teacherScope(locale, `/${locale}/enseignant/copies`);
  const assignments = await getAssignments(groups.map((g) => g.id));
  const pending = (await getSubmissions({ assignmentIds: assignments.map((a) => a.id) })).filter((s) => s.status === "submitted")
    .sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));
  const byAssignment = assignments.map((a) => ({ a, list: pending.filter((s) => s.assignment_id === a.id) })).filter((x) => x.list.length);

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={t.teacherSpace.kicker} title={tt.tabs.copies} lead={tt.copiesLead}>
        <TeacherTabs locale={locale} t={t} current="copies" toGrade={pending.length} />
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto max-w-[1000px] space-y-6 px-5 pb-24">
        {!byAssignment.length && <div className="rounded-[24px] bg-parchment-100 p-12 text-center"><PartyPopper className="mx-auto h-8 w-8 text-gold-600" /><p className="mt-3 text-ink-600">{tt.noCopies}</p></div>}
        {byAssignment.map(({ a, list }) => {
          const g = groups.find((x) => x.id === a.group_id)!;
          return (
            <article key={a.id} className="rounded-[22px] bg-parchment p-6 hairline">
              <header className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-[.8rem] text-gold-600">{g.name}</p><h2 className="font-display text-[1.3rem] text-ink">{a.title}</h2></div>
                <Link href={`/${locale}/enseignant/devoirs/${a.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-emerald px-4 py-2 text-[.84rem] font-medium text-parchment">{tt.grading.all}<ArrowRight className={`h-3.5 w-3.5 ${Flip}`} /></Link>
              </header>
              <ul className="mt-4">
                {list.map((s) => {
                  const name = g.members.find((m) => m.learner_id === s.learner_id)?.name ?? "—";
                  return (
                    <li key={s.id}>
                      <Link href={`/${locale}/enseignant/devoirs/${a.id}#${s.learner_id}`} className="flex items-center gap-3 py-2.5 hairline-b hover:text-emerald">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gold/15 font-display text-gold-600">{name.slice(0, 1)}</span>
                        <span className="flex-1 text-[.92rem]">{name}</span>
                        <span className="text-[.78rem] text-ink-400">{tt.grading.submittedOn} {dueLabel(s.submitted_at, locale, tz)}</span>
                        <ArrowRight className={`h-4 w-4 text-emerald ${Flip}`} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </article>
          );
        })}
      </section>
    </PublicShell>
  );
}
