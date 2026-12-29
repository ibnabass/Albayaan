"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SAMPLE_EXAMS, SAMPLE_QUESTIONS } from "@/lib/exams/sample";
import { gradeLocally, type Answers } from "@/lib/exams/types";

/** Nettoie les réponses : { id: [indices] | "texte" } */
function clean(answers: Answers): Answers {
  const out: Answers = {};
  for (const [k, v] of Object.entries(answers ?? {}).slice(0, 200)) {
    if (!/^[\w-]{1,40}$/.test(k)) continue;
    if (Array.isArray(v)) out[k] = [...new Set(v.filter((x) => Number.isInteger(x) && x >= 0 && x < 8))];
    else if (typeof v === "string") out[k] = v.slice(0, 4000);
  }
  return out;
}

export async function startExam(form: FormData) {
  const l = String(form.get("locale") ?? "");
  const locale = isLocale(l) ? l : "fr";
  const exam = String(form.get("exam") ?? "").slice(0, 40);
  if (!hasSupabase()) redirect(`/${locale}/espace/examens/tentative/demo-${exam}`);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/espace/examens`);
  const { data, error } = await (await createClient())!.rpc("start_exam", { p_exam: exam });
  if (error || !data) {
    const code = /attempts/.test(error?.message ?? "") ? "attempts" : /questions/.test(error?.message ?? "") ? "empty" : "closed";
    redirect(`/${locale}/espace/examens?err=${code}`);
  }
  redirect(`/${locale}/espace/examens/tentative/${data}`);
}

export async function saveAnswers(attemptId: string, answers: Answers): Promise<{ status: "ok" | "demo" | "closed" }> {
  if (!hasSupabase()) return { status: "demo" };
  const { data, error } = await (await createClient())!.rpc("save_answers", { p_attempt: attemptId, p_answers: clean(answers) });
  return { status: !error && data ? "ok" : "closed" };
}

export type DemoResult = { score: number; max: number; percent: number; passed: boolean; pending: boolean };

export async function submitAttempt(attemptId: string, answers: Answers, locale: string): Promise<{ status: "ok" | "error" } | { status: "demo"; result: DemoResult }> {
  if (!hasSupabase()) {
    const examId = attemptId.replace(/^demo-/, "");
    const exam = SAMPLE_EXAMS.find((e) => e.id === examId);
    const r = gradeLocally(SAMPLE_QUESTIONS[examId] ?? [], clean(answers));
    return { status: "demo", result: { ...r, passed: r.percent >= (exam?.pass_mark ?? 60) } };
  }
  const { error } = await (await createClient())!.rpc("submit_attempt", { p_attempt: attemptId, p_answers: clean(answers) });
  revalidatePath(`/${locale}/espace`, "layout");
  return { status: error ? "error" : "ok" };
}
