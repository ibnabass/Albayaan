"use server";
import { isLocale } from "@/i18n/config";
import { env, hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { getConference } from "@/lib/content/queries";
import { sampleQuestionsFull } from "@/lib/content/sample";
import { rateLimit } from "@/lib/ratelimit";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const live = () => hasSupabase() && Boolean(env.supabaseServiceKey);

// ── Inscription gratuite à une conférence ──
export type RegisterState = { status: "idle" | "ok" | "already" | "error" | "demo" | "limited" };

export async function registerToConference(_p: RegisterState, form: FormData): Promise<RegisterState> {
  const slug = String(form.get("conference") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const locale = String(form.get("locale") ?? "fr");
  if (String(form.get("website") ?? "")) return { status: "ok" };
  if (name.length < 2 || name.length > 120 || !EMAIL.test(email)) return { status: "error" };
  if (!(await rateLimit("minbar"))) return { status: "limited" };
  const conf = await getConference(slug);
  if (!conf || new Date(conf.starts_at).getTime() + conf.duration_min * 60_000 < Date.now()) return { status: "error" };
  if (!live() || conf.is_sample && conf.id.startsWith("sample-")) return { status: "demo" };

  const user = await getSessionUser();
  const { error } = await createServiceClient().from("minbar_registrations").insert({
    conference_id: conf.id, user_id: user?.id ?? null, name, email, locale: isLocale(locale) ? locale : "fr",
  });
  if (error?.code === "23505") return { status: "already" };
  return error ? { status: "error" } : { status: "ok" };
}

// ── Questionnaire post-conférence (correction côté serveur) ──
export type QuizResult =
  | { status: "idle" }
  | { status: "error" }
  | { status: "ok" | "demo"; score: number; max: number; corrections: Record<string, { correct: number; given: number | null }> };

export async function submitQuestionnaire(slug: string, answers: Record<string, number | string>): Promise<QuizResult> {
  const conf = await getConference(slug);
  if (!conf || new Date(conf.starts_at).getTime() > Date.now()) return { status: "error" };

  const demo = !live() || conf.id.startsWith("sample-");
  const questions = demo
    ? sampleQuestionsFull(slug)
    : ((await createServiceClient().from("minbar_questions").select("id, kind, options, correct_index").eq("conference_id", conf.id)).data ?? []);

  // Validation : seules les questions connues, des valeurs dans les bornes, texte limité
  const clean: Record<string, number | string> = {};
  for (const q of questions as { id: string; kind: string; options: unknown[]; correct_index: number | null }[]) {
    const a = answers[q.id];
    if (a === undefined || a === "") continue;
    if (q.kind === "rating" && typeof a === "number" && a >= 1 && a <= 5) clean[q.id] = a;
    else if (q.kind === "choice" && typeof a === "number" && a >= 0 && a < q.options.length) clean[q.id] = a;
    else if (q.kind === "text" && typeof a === "string") clean[q.id] = a.slice(0, 1000);
  }
  const graded = (questions as any[]).filter((q) => q.kind === "choice" && q.correct_index !== null);
  if (graded.some((q) => clean[q.id] === undefined)) return { status: "error" };

  const corrections: Record<string, { correct: number; given: number | null }> = {};
  let score = 0;
  for (const q of graded) {
    const given = (clean[q.id] as number | undefined) ?? null;
    corrections[q.id] = { correct: q.correct_index, given };
    if (given === q.correct_index) score++;
  }

  if (!demo) {
    if (!(await rateLimit("quiz"))) return { status: "error" };
    const user = await getSessionUser();
    const { error } = await createServiceClient().from("minbar_responses").insert({
      conference_id: conf.id, user_id: user?.id ?? null, answers: clean, score, max_score: graded.length,
    });
    if (error) return { status: "error" };
  }
  return { status: demo ? "demo" : "ok", score, max: graded.length, corrections };
}
