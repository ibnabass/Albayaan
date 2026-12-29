import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, FileText, RotateCcw } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { teacherScope } from "@/lib/teaching/guard";
import { getAssignment, getMaterials, getSubmissions } from "@/lib/teaching/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { KindIcon, StatusPill, TeachFlash, dueLabel } from "@/components/teaching/ui";
import { gradeSubmission } from "../../actions";

export const dynamic = "force-dynamic";

export default async function GradeAssignment({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ ok?: string; err?: string; demo?: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const tt = t.teach;
  const { groups, demo, tz } = await teacherScope(locale, `/${locale}/enseignant/devoirs/${id}`);
  const a = await getAssignment(id);
  const group = a && groups.find((g) => g.id === a.group_id);
  if (!a || !group) notFound();
  const [subs, materials] = await Promise.all([getSubmissions({ assignmentIds: [id] }), getMaterials([group.id])]);
  const material = materials.find((m) => m.id === a.material_id);
  const back = `/${locale}/enseignant/devoirs/${id}`;
  // Copies à corriger d'abord, puis non rendues, puis corrigées
  const order = { submitted: 0, returned: 1, missing: 2, graded: 3 } as const;
  const rows = group.members.map((m) => ({ m, s: subs.find((x) => x.learner_id === m.learner_id) }))
    .sort((x, y) => order[x.s?.status ?? "missing"] - order[y.s?.status ?? "missing"]);

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[1000px] px-5 pb-24 pt-12">
        <Link href={`/${locale}/enseignant/groupes/${group.id}?onglet=homework`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{group.name}</Link>
        <div className="mt-8"><Kicker>{tt.grading.title}</Kicker></div>
        <h1 className="font-display text-[clamp(1.9rem,3.6vw,2.6rem)] leading-tight text-ink">{a.title}</h1>
        <p className="mt-2 text-ink-600">{tt.homework.dueOn} {dueLabel(a.due_at, locale, tz)} · <span dir="ltr">/{a.max_score}</span> {tt.homework.points}</p>
        {a.instructions && <p dir="auto" className="mt-4 max-w-[70ch] whitespace-pre-line rounded-2xl bg-parchment-100/70 p-5 text-[.95rem] leading-relaxed text-ink hairline">{a.instructions}</p>}
        {material && <a href={`/api/course-files/material/${material.id}?locale=${locale}`} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-2 text-[.88rem] text-emerald ink-link"><KindIcon kind={material.kind} className="h-4 w-4" />{material.title}</a>}
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
        <div className="mt-8"><TeachFlash sp={sp} t={t} /></div>

        <ol className="space-y-4">
          {rows.map(({ m, s }) => (
            <li key={m.learner_id} id={m.learner_id} className="scroll-mt-28 rounded-[22px] bg-parchment p-6 hairline target:ring-2 target:ring-gold/60">
              <header className="flex flex-wrap items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald/[.08] font-display text-emerald">{m.name.slice(0, 1)}</span>
                <span className="flex-1 font-medium text-ink">{m.name}</span>
                {s && <span className="text-[.78rem] text-ink-400">{tt.grading.submittedOn} {dueLabel(s.submitted_at, locale, tz)}</span>}
                <StatusPill status={s?.status ?? "missing"} t={t} />
              </header>
              {!s ? <p className="mt-3 text-[.88rem] text-ink-400">{tt.grading.noSubmission}</p> : (
                <div className="mt-4 grid gap-5 md:grid-cols-[1.2fr_.8fr]">
                  <div className="space-y-3">
                    {s.body && <div><p className="mb-1 text-[.76rem] text-ink-400">{tt.grading.text}</p><p dir="auto" className="whitespace-pre-line rounded-xl bg-parchment-100/60 p-4 text-[.92rem] leading-relaxed text-ink">{s.body}</p></div>}
                    {s.has_file && <a href={`/api/course-files/submission/${s.id}?locale=${locale}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.86rem] text-emerald hairline hover:bg-emerald/5"><FileText className="h-4 w-4" />{s.file_name ?? tt.grading.file}</a>}
                  </div>
                  <form action={gradeSubmission} className="space-y-3 rounded-2xl bg-parchment-100/60 p-4">
                    <input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={`${back}#${m.learner_id}`} /><input type="hidden" name="submission" value={s.id} />
                    <label className="block"><span className="mb-1 block text-[.76rem] text-ink-400">{tt.grading.score} <span dir="ltr">/ {a.max_score}</span></span>
                      <input name="score" type="number" min={0} max={a.max_score} step={0.25} defaultValue={s.score ?? ""} className={fieldCls} dir="ltr" /></label>
                    <label className="block"><span className="mb-1 block text-[.76rem] text-ink-400">{tt.grading.feedback}</span>
                      <textarea name="feedback" dir="auto" rows={3} maxLength={3000} defaultValue={s.feedback ?? ""} className={fieldCls} /></label>
                    <div className="flex flex-wrap gap-2">
                      <button name="action" value="grade" className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-emerald px-4 py-2.5 text-[.84rem] font-medium text-parchment"><Check className="h-4 w-4" />{tt.grading.save}</button>
                      <button name="action" value="return" formNoValidate className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[.84rem] text-ink-600 hairline hover:text-[#9B3B2E]"><RotateCcw className="h-4 w-4" />{tt.grading.return}</button>
                    </div>
                  </form>
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>
    </PublicShell>
  );
}
