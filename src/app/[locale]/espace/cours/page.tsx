import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, ClipboardList, Pin, UserRound } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { learnerScope } from "@/lib/teaching/guard";
import { getAnnouncements, getAssignments, getMaterials, getSubmissions } from "@/lib/teaching/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Seats } from "@/components/site/Ornaments";
import { PageHero, SampleNote } from "@/components/ui";
import { SpaceTabs } from "@/components/scheduling/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").teach.learner.title, robots: { index: false } };
}

export default async function MyCourses({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const tl = t.teach.learner;
  const { groups, demo, me } = await learnerScope(locale, `/${locale}/espace/cours`);
  const gids = groups.map((g) => g.id);
  const [materials, assignments, news] = await Promise.all([getMaterials(gids, { publishedOnly: true }), getAssignments(gids, { publishedOnly: true }), getAnnouncements(gids)]);
  const subs = await getSubmissions({ assignmentIds: assignments.map((a) => a.id), learnerId: me });
  const now = Date.now();
  const todo = (gid: string) => assignments.filter((a) => a.group_id === gid && new Date(a.due_at).getTime() + 7 * 864e5 > now
    && !subs.some((s) => s.assignment_id === a.id && s.status !== "returned")).length;

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={t.learnerSchedule.kicker} title={tl.title} lead={tl.lead}>
        <SpaceTabs locale={locale} t={t} current="courses" />
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto max-w-[1240px] px-5 pb-24">
        {!groups.length ? <p className="rounded-[24px] bg-parchment-100 p-10 text-center text-ink-600">{t.learnerSchedule.noGroup}</p> : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {groups.map((g) => {
              const n = todo(g.id);
              const pinned = news.find((a) => a.group_id === g.id);
              return (
                <Link key={g.id} href={`/${locale}/espace/cours/${g.id}`} className="arch-card group relative flex flex-col bg-parchment px-6 pb-6 pt-12 hairline transition-shadow hover:shadow-leaf">
                  <span className="arch-frame" />
                  <p className="relative flex items-center justify-between text-emerald"><Seats format={g.format} />
                    {n > 0 && <span className="rounded-full bg-gold/[.12] px-2.5 py-0.5 text-[.74rem] font-medium text-gold-600"><span dir="ltr">{n}</span> {tl.toDo}</span>}</p>
                  <h2 className="relative mt-4 font-display text-[1.3rem] leading-snug text-ink">{g.name}</h2>
                  <p className="relative mt-1 flex items-center gap-1.5 text-[.84rem] text-ink-600"><UserRound className="h-3.5 w-3.5 text-gold-600" />{g.teacher_name}</p>
                  {pinned && <p dir="auto" className="relative mt-4 line-clamp-3 rounded-xl bg-parchment-100/80 p-3 text-[.84rem] leading-relaxed text-ink-600">{pinned.pinned && <Pin className="me-1 inline h-3.5 w-3.5 text-gold-600" />}{pinned.body}</p>}
                  <p className="relative mt-4 flex gap-4 text-[.8rem] text-ink-600">
                    <span className="inline-flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-gold-600" /><span dir="ltr">{materials.filter((m) => m.group_id === g.id).length}</span> {tl.newMaterials}</span>
                    <span className="inline-flex items-center gap-1.5"><ClipboardList className="h-3.5 w-3.5 text-gold-600" /><span dir="ltr">{assignments.filter((a) => a.group_id === g.id).length}</span> {tl.tabs.homework.toLowerCase()}</span>
                  </p>
                  <span className="relative mt-auto inline-flex items-center gap-2 pt-6 text-[.9rem] font-medium text-emerald">{tl.open}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} /></span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </PublicShell>
  );
}
