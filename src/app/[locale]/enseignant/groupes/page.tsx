import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, ClipboardList, UserRound } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { teacherScope } from "@/lib/teaching/guard";
import { getAssignments, getMaterials, getSubmissions } from "@/lib/teaching/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Seats } from "@/components/site/Ornaments";
import { PageHero, SampleNote } from "@/components/ui";
import { TeacherTabs } from "@/components/teaching/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").teach.groupsTitle, robots: { index: false } };
}

export default async function TeacherGroups({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const tt = t.teach;
  const { groups, demo } = await teacherScope(locale, `/${locale}/enseignant/groupes`);
  const gids = groups.map((g) => g.id);
  const [materials, assignments] = await Promise.all([getMaterials(gids), getAssignments(gids)]);
  const subs = await getSubmissions({ assignmentIds: assignments.map((a) => a.id) });

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={t.teacherSpace.kicker} title={tt.groupsTitle} lead={tt.groupsLead}>
        <TeacherTabs locale={locale} t={t} current="groups" toGrade={subs.filter((s) => s.status === "submitted").length} />
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto grid max-w-[1240px] gap-6 px-5 pb-24 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => {
          const ga = assignments.filter((a) => a.group_id === g.id);
          const pending = subs.filter((s) => s.status === "submitted" && ga.some((a) => a.id === s.assignment_id)).length;
          return (
            <Link key={g.id} href={`/${locale}/enseignant/groupes/${g.id}`} className="arch-card group relative flex flex-col bg-parchment px-6 pb-6 pt-12 hairline transition-shadow hover:shadow-leaf">
              <span className="arch-frame" />
              <p className="relative flex items-center justify-between text-emerald"><Seats format={g.format} />
                {pending > 0 && <span className="rounded-full bg-gold/[.12] px-2.5 py-0.5 text-[.74rem] font-medium text-gold-600"><span dir="ltr">{pending}</span> {tt.summary.toGrade}</span>}</p>
              <h2 className="relative mt-4 font-display text-[1.3rem] leading-snug text-ink">{g.name}</h2>
              <p className="relative mt-1 text-[.84rem] text-ink-600">{g.schedules.map((s) => `${t.sched.weekdaysShort[s.weekday - 1]} ${s.start_time}`).join(" · ")}</p>
              <ul className="relative mt-5 grid grid-cols-3 gap-2 text-center text-[.76rem] text-ink-600">
                <li className="rounded-xl bg-parchment-100 py-2.5"><UserRound className="mx-auto mb-1 h-4 w-4 text-gold-600" /><span dir="ltr">{g.members.length}</span> {tt.summary.learners}</li>
                <li className="rounded-xl bg-parchment-100 py-2.5"><BookOpen className="mx-auto mb-1 h-4 w-4 text-gold-600" /><span dir="ltr">{materials.filter((m) => m.group_id === g.id).length}</span> {tt.learner.newMaterials}</li>
                <li className="rounded-xl bg-parchment-100 py-2.5"><ClipboardList className="mx-auto mb-1 h-4 w-4 text-gold-600" /><span dir="ltr">{ga.length}</span> {tt.groupTabs.homework.toLowerCase()}</li>
              </ul>
              <span className="relative mt-6 inline-flex items-center gap-2 text-[.9rem] font-medium text-emerald">{tt.open}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} /></span>
            </Link>
          );
        })}
      </section>
    </PublicShell>
  );
}
