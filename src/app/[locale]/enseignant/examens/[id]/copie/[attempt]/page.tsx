import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { teacherScope } from "@/lib/teaching/guard";
import { getExam, getPaper } from "@/lib/exams/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { TeachFlash } from "@/components/teaching/ui";
import { PaperReview } from "@/components/exams/PaperReview";
import { gradeExamText } from "../../../../actions";

export const dynamic = "force-dynamic";

export default async function GradePaper({ params, searchParams }: {
  params: Promise<{ locale: string; id: string; attempt: string }>; searchParams: Promise<{ ok?: string; err?: string; demo?: string }>;
}) {
  const { locale, id, attempt } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const e = t.exams;
  const { groups, demo } = await teacherScope(locale, `/${locale}/enseignant/examens/${id}/copie/${attempt}`);
  const exam = await getExam(id);
  const group = exam && groups.find((g) => g.id === exam.group_id);
  const paper = group ? await getPaper(attempt, { staff: true }) : null;
  if (!exam || !group || !paper || paper.exam.id !== id) notFound();
  const a = paper.attempt;
  const name = group.members.find((m) => m.learner_id === a.learner_id)?.name ?? "—";
  const hasText = paper.questions.some((q) => q.type === "text");

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[900px] px-5 pb-24 pt-12">
        <Link href={`/${locale}/enseignant/examens/${id}`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{exam.title}</Link>
        <div className="mt-6"><Kicker>{e.teacher.learner} · {e.result.attempt} {a.attempt_no}</Kicker></div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-[clamp(1.9rem,3.6vw,2.6rem)] leading-tight text-ink">{name}</h1>
          <p className="font-display text-[2.2rem] text-emerald" dir="ltr">{a.status === "graded" ? `${a.score}/${a.max_score}` : `${t.teach.grading.status.submitted}`}</p>
        </div>
        {demo && <p className="mt-3"><SampleNote>{t.sched.demo}</SampleNote></p>}
        <div className="mt-8"><TeachFlash sp={sp} t={t} /></div>
        <form action={gradeExamText}>
          <input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={`/${locale}/enseignant/examens/${id}/copie/${attempt}`} /><input type="hidden" name="attempt" value={a.id} />
          <PaperReview paper={paper} t={t} gradeInputs={hasText} />
          <div className="mt-6 rounded-[22px] bg-parchment p-6 hairline">
            <label className="block"><span className="mb-1 block text-[.8rem] text-ink-600">{e.result.feedback}</span>
              <textarea dir="auto" name="feedback" rows={3} maxLength={3000} defaultValue={a.feedback ?? ""} className={fieldCls} /></label>
            <button className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-medium text-parchment"><Check className="h-4 w-4" />{e.teacher.saveGrades}</button>
          </div>
        </form>
      </section>
    </PublicShell>
  );
}
