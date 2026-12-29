import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, Hourglass } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { learnerScope } from "@/lib/teaching/guard";
import { getPaper } from "@/lib/exams/queries";
import { SAMPLE_EXAMS, SAMPLE_QUESTIONS } from "@/lib/exams/sample";
import { examWindow, type Paper } from "@/lib/exams/types";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { ExamRunner } from "@/components/exams/ExamRunner";
import { PaperReview } from "@/components/exams/PaperReview";

export const dynamic = "force-dynamic";

export default async function AttemptPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const e = t.exams;
  const { groups, demo, me } = await learnerScope(locale, `/${locale}/espace/examens/tentative/${id}`);

  let paper: Paper | null = null;
  if (!hasSupabase() && id.startsWith("demo-")) {
    // Mode démo : tentative fictive, sans les réponses
    const exam = SAMPLE_EXAMS.find((x) => x.id === id.slice(5));
    if (exam && groups.some((g) => g.id === exam.group_id) && examWindow(exam) === "open") {
      paper = {
        attempt: { id, exam_id: exam.id, learner_id: "", attempt_no: 1, status: "in_progress", started_at: new Date().toISOString(), deadline_at: new Date(Date.now() + exam.duration_min * 60000).toISOString(),
          submitted_at: null, score: null, max_score: exam.total_points, percent: null, passed: null, feedback: null, answers: {}, text_scores: {} },
        exam, questions: (SAMPLE_QUESTIONS[exam.id] ?? []).map(({ correct: _c, explanation: _e, ...q }) => q),
      };
    }
  } else {
    paper = await getPaper(id);
    if (paper && demo && paper.attempt.learner_id !== me) paper = null; // en réel, public.exam_paper() le refuse déjà
  }
  if (!paper) notFound();
  const a = paper.attempt;
  const group = groups.find((g) => g.id === paper!.exam.group_id);

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[900px] px-5 pb-24 pt-12">
        <Link href={`/${locale}/espace/examens`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{e.back}</Link>
        <div className="mt-6"><Kicker>{e.kind[paper.exam.kind]}{group ? ` · ${group.name}` : ""}</Kicker></div>
        <h1 className="font-display text-[clamp(1.9rem,3.6vw,2.6rem)] leading-tight text-ink">{paper.exam.title}</h1>
        {demo && <p className="mt-3"><SampleNote>{t.sched.demo}</SampleNote></p>}
        <div className="mt-8">
          {a.status === "in_progress" ? (
            <ExamRunner attemptId={a.id} deadline={a.deadline_at} questions={paper.questions} initial={a.answers} locale={locale} t={e.runner} r={e.result} pointsLabel={e.points} />
          ) : (
            <>
              <div className="relative overflow-hidden rounded-[26px] bg-parchment p-8 shadow-leaf hairline">
                <span className="frame-gold" />
                {a.status === "graded" ? (
                  <div className="relative flex flex-wrap items-center gap-8">
                    <div>
                      <p className="text-[.8rem] text-ink-400">{e.result.score}</p>
                      <p className="font-display text-[3.6rem] leading-none text-emerald" dir="ltr">{a.score}<span className="text-[1.5rem] text-ink-400">/{a.max_score}</span></p>
                      <p className="mt-1 text-[.9rem] text-ink-600" dir="ltr">{a.percent} %</p>
                    </div>
                    <div className="min-w-[220px] flex-1">
                      <span className={`inline-flex rounded-full px-4 py-1 text-[.9rem] font-medium ${a.passed ? "bg-emerald text-parchment" : "bg-[#9B3B2E]/10 text-[#9B3B2E]"}`}>{a.passed ? e.result.passed : e.result.failed}</span>
                      <p className="mt-2 text-[.84rem] text-ink-400">{e.passMark} <span dir="ltr">{paper.exam.pass_mark} %</span> · {e.result.attempt} <span dir="ltr">{a.attempt_no}</span></p>
                      {a.feedback && <p dir="auto" className="mt-3 text-[.94rem] leading-relaxed text-ink"><span className="font-medium text-emerald">{e.result.feedback} · </span>{a.feedback}</p>}
                      {a.passed && paper.exam.kind === "level" && (
                        <Link href={`/${locale}/espace/attestations`} className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[.9rem] font-semibold text-ink"><Award className="h-4 w-4" />{e.result.certIssued} · {e.result.seeCert}</Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative flex items-start gap-4">
                    <Hourglass className="mt-1 h-6 w-6 shrink-0 text-gold-600" />
                    <div><p className="font-display text-[1.5rem] text-ink">{e.result.pending}</p><p className="mt-1 text-ink-600">{e.result.pendingLead}</p></div>
                  </div>
                )}
              </div>
              <h2 className="mt-10 font-display text-[1.5rem] text-ink">{e.result.correction}</h2>
              {a.status === "graded" && !paper.questions.some((q) => Array.isArray(q.correct)) && <p className="mt-2 text-[.9rem] text-ink-400">{e.result.hidden}</p>}
              <div className="mt-4"><PaperReview paper={paper} t={t} /></div>
            </>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
