"use server";
import { headers } from "next/headers";
import { isLocale, type Locale } from "@/i18n/config";
import { env, hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getProgram } from "@/lib/content/queries";
import type { DisciplineId } from "@/lib/content/types";
import { DEMO_PLANS, PLAN_COLUMNS, type PricePlan } from "@/lib/pricing";
import { grade, recommendLevel, type ByLevel } from "@/lib/enrolment/placement";
import { getPlacementQuestionsFull } from "@/lib/enrolment/queries";
import { SLOTS, type EnrolmentDraft } from "@/lib/enrolment/types";
import { startPayment } from "@/lib/payments/checkout";
import { rateLimit } from "@/lib/ratelimit";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const live = () => hasSupabase() && Boolean(env.supabaseServiceKey);
const loc = (l: string): Locale => (isLocale(l) ? l : "fr");

// ── 1. Création de compte ───────────────────────────────────────────
export type SignUpState = { status: "idle" | "ok" | "confirm" | "exists" | "error" | "demo" | "limited"; message?: string };

export async function signUpAction(_p: SignUpState, form: FormData): Promise<SignUpState> {
  const fullName = String(form.get("fullName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const phone = String(form.get("phone") ?? "").trim().slice(0, 30);
  const locale = loc(String(form.get("locale") ?? "fr"));
  if (String(form.get("website") ?? "")) return { status: "error" };
  if (fullName.length < 2 || !EMAIL.test(email) || password.length < 8 || form.get("consent") !== "on") return { status: "error" };
  if (!hasSupabase()) return { status: "demo" };
  if (!(await rateLimit("signup"))) return { status: "limited" };

  const supabase = (await createClient())!;
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { full_name: fullName, locale }, emailRedirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(`/${locale}/inscription`)}` },
  });
  if (error) return { status: /registered|exists/i.test(error.message) ? "exists" : "error" };
  // Supabase renvoie un utilisateur sans identités si l'adresse existe déjà
  if (data.user && data.user.identities?.length === 0) return { status: "exists" };
  if (data.user && phone && env.supabaseServiceKey) await createServiceClient().from("profiles").update({ phone }).eq("id", data.user.id);
  // Confirmation par e-mail activée → pas de session : l'apprenant reprend son inscription après avoir cliqué le lien
  return { status: data.session ? "ok" : "confirm" };
}

// ── 3. Test de positionnement (correction côté serveur) ──────────────
export type PlacementResult =
  | { status: "ok"; attemptId: string | null; score: number; max: number; byLevel: ByLevel; recommended: number }
  | { status: "error" };

export async function gradePlacement(discipline: DisciplineId, programSlug: string, answers: Record<string, number>): Promise<PlacementResult> {
  if (!["arabic", "quran", "islamic_sciences"].includes(discipline)) return { status: "error" };
  const questions = await getPlacementQuestionsFull(discipline);
  if (!questions.length) return { status: "error" };
  const clean: Record<string, number> = {};
  for (const q of questions) {
    const a = answers[q.id];
    if (typeof a === "number" && Number.isInteger(a) && a >= 0 && a < q.options.length) clean[q.id] = a;
  }
  const { byLevel, score, max } = grade(questions, clean);
  const program = await getProgram(programSlug);
  const recommended = recommendLevel(byLevel, program?.levels);

  let attemptId: string | null = null;
  if (live() && (await rateLimit("placement"))) {
    const user = await getSessionUser();
    const { data } = await createServiceClient().from("placement_attempts").insert({
      user_id: user?.id ?? null, discipline_id: discipline, answers: clean, by_level: byLevel, score, max_score: max, recommended_level: recommended,
    }).select("id").single();
    attemptId = data?.id ?? null;
  }
  return { status: "ok", attemptId, score, max, byLevel, recommended };
}

// ── 6. Validation de l'inscription & paiement ────────────────────────
export type SubmitResult =
  | { status: "redirect"; url: string }
  | { status: "demo" }
  | { status: "auth" }
  | { status: "error"; code: string };

export async function submitEnrolment(draft: EnrolmentDraft, localeRaw: string): Promise<SubmitResult> {
  const locale = loc(localeRaw);
  const program = await getProgram(draft.programSlug);
  if (!program) return { status: "error", code: "program" };
  if (!program.formats.includes(draft.format)) return { status: "error", code: "format" };
  if (!program.levels.includes(draft.level)) return { status: "error", code: "level" };
  const slots = (draft.slots ?? []).filter((s) => SLOTS.includes(s));
  const notes = String(draft.notes ?? "").slice(0, 1000);

  // Formule : relue en base, doit correspondre au format choisi
  const supabase = await createClient();
  const plan: PricePlan | undefined = supabase
    ? ((await supabase.from("price_plans").select(PLAN_COLUMNS).eq("code", draft.planCode).eq("is_active", true).maybeSingle()).data as PricePlan | null) ?? undefined
    : DEMO_PLANS.find((p) => p.code === draft.planCode);
  if (!plan || plan.product !== "course" || plan.course_format !== draft.format) return { status: "error", code: "plan" };
  if (draft.method === "bank_transfer" && !plan.allow_bank_transfer) return { status: "error", code: "method" };

  if (!live()) return { status: "demo" };

  const user = await getSessionUser();
  if (!user) return { status: "auth" };
  const { data: { user: authUser } } = await supabase!.auth.getUser();
  const { data: profile } = await createServiceClient().from("profiles").select("full_name, phone").eq("id", user.id).single();
  const learnerName = (draft.forSomeoneElse ? draft.learnerName : profile?.full_name ?? draft.learnerName ?? "").trim().slice(0, 120);
  if (learnerName.length < 2) return { status: "error", code: "learner" };

  const tz = (await headers()).get("x-vercel-ip-timezone");
  const { data: enrolment, error } = await createServiceClient().from("enrolments").insert({
    user_id: user.id, learner_name: learnerName, contact_email: authUser?.email ?? "", contact_phone: profile?.phone ?? null,
    program_id: program.id, discipline_id: program.discipline_id, requested_level: draft.level, format: draft.format,
    preferred_slots: slots, timezone: (draft.timezone || tz || "Europe/Paris").slice(0, 60), notes: notes || null,
    plan_id: plan.id, payment_method: draft.method, placement_attempt_id: draft.placementAttemptId, locale,
  }).select("id").single();
  if (error || !enrolment) return { status: "error", code: "insert" };
  // Le fuseau choisi devient celui de l'emploi du temps de l'apprenant
  await createServiceClient().from("profiles").update({ timezone: (draft.timezone || "Europe/Paris").slice(0, 60) }).eq("id", user.id);

  try {
    const url = await startPayment({ plan, payer: { id: user.id, email: authUser?.email ?? null, fullName: profile?.full_name ?? null }, locale, method: draft.method, enrolmentId: enrolment.id });
    return { status: "redirect", url };
  } catch {
    return { status: "error", code: "payment" };
  }
}
