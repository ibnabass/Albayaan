import "server-only";
import placementJson from "@/content/sample/placement.json";
import enrolmentsJson from "@/content/sample/enrolments.json";
import { env, hasSupabase } from "@/lib/env";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import type { DisciplineId } from "@/lib/content/types";
import { rotateOptions, type OptionText, type PlacementQuestion, type PlacementQuestionFull } from "./placement";
import type { Enrolment, EnrolmentStatus } from "./types";

const live = () => hasSupabase() && Boolean(env.supabaseServiceKey);

/** Questions d'exemple (bonne réponse déplacée de façon déterministe) */
export function samplePlacement(discipline: DisciplineId): PlacementQuestionFull[] {
  const list = ((placementJson as any)[discipline] ?? []) as any[];
  return list.map((q, i) => {
    const r = rotateOptions<OptionText>(q.options, q.correct, i + 1);
    return { id: `sample-pq-${discipline}-${i + 1}`, discipline_id: discipline, level_rank: q.level, position: i + 1, prompt: q.prompt, options: r.options, correct_index: r.correct };
  });
}

/** Questions envoyées au navigateur (sans bonne réponse) */
export async function getPlacementQuestions(discipline: DisciplineId): Promise<PlacementQuestion[]> {
  const s = await createClient();
  if (!s) return samplePlacement(discipline).map(({ correct_index: _c, ...q }) => q);
  const { data } = await s.from("placement_questions_public").select("id, discipline_id, level_rank, position, prompt, options").eq("discipline_id", discipline).order("position");
  return (data ?? []) as PlacementQuestion[];
}

/** Questions complètes — serveur uniquement (correction) */
export async function getPlacementQuestionsFull(discipline: DisciplineId): Promise<PlacementQuestionFull[]> {
  if (!live()) return samplePlacement(discipline);
  const { data } = await createServiceClient().from("placement_questions")
    .select("id, discipline_id, level_rank, position, prompt, options, correct_index").eq("discipline_id", discipline).eq("is_active", true).order("position");
  return (data ?? []) as PlacementQuestionFull[];
}

// ── Inscriptions ──

const SELECT = `id, learner_name, contact_email, contact_phone, discipline_id, requested_level, confirmed_level, format, preferred_slots, timezone,
  notes, payment_method, status, locale, admin_note, created_at,
  programs(slug), price_plans(code), course_groups(name),
  placement_attempts(score, max_score, recommended_level, by_level),
  payments(status, reference, created_at)`;

function mapRow(r: any): Enrolment {
  const pay = [...(r.payments ?? [])].sort((a: any, b: any) => b.created_at.localeCompare(a.created_at))[0];
  const pa = r.placement_attempts;
  return {
    id: r.id, learner_name: r.learner_name, contact_email: r.contact_email, contact_phone: r.contact_phone,
    program_slug: r.programs?.slug ?? "", discipline_id: r.discipline_id, requested_level: r.requested_level, confirmed_level: r.confirmed_level,
    format: r.format, preferred_slots: r.preferred_slots ?? [], timezone: r.timezone, notes: r.notes, plan_code: r.price_plans?.code ?? "",
    payment_method: r.payment_method, payment_status: pay?.status ?? null, payment_reference: pay?.reference ?? null,
    status: r.status, locale: r.locale, admin_note: r.admin_note, group_name: r.course_groups?.name ?? null,
    placement: pa ? { score: pa.score, max: pa.max_score, recommended: pa.recommended_level, by_level: pa.by_level } : null,
    created_at: r.created_at, is_sample: false,
  };
}

export const SAMPLE_ENROLMENTS: Enrolment[] = (enrolmentsJson as any[]).map((e) => ({
  id: e.id, learner_name: e.learner_name, contact_email: e.contact_email, contact_phone: e.contact_phone, program_slug: e.program,
  discipline_id: e.discipline_id, requested_level: e.requested_level, confirmed_level: e.confirmed_level ?? null, format: e.format,
  preferred_slots: e.preferred_slots, timezone: e.timezone, notes: e.notes, plan_code: e.plan, payment_method: e.payment_method,
  payment_status: e.payment_status, payment_reference: e.payment_method === "bank_transfer" ? "AB-7K3Q9P" : null, status: e.status,
  locale: "fr", admin_note: e.admin_note ?? null, group_name: e.status === "active" ? "Sciences — Fondamental · Groupe A" : null,
  placement: e.placement, created_at: e.created_at, is_sample: true,
}));

/** Inscriptions de l'utilisateur connecté (RLS) */
export async function getMyEnrolments(): Promise<{ list: Enrolment[]; demo: boolean }> {
  const s = await createClient();
  if (!s) return { list: SAMPLE_ENROLMENTS.slice(0, 1), demo: true };
  const { data } = await s.from("enrolments").select(SELECT).order("created_at", { ascending: false });
  return { list: (data ?? []).map(mapRow), demo: false };
}

/** Administration : toutes les inscriptions (RLS admin) */
export async function getEnrolments(status?: EnrolmentStatus): Promise<{ list: Enrolment[]; demo: boolean }> {
  const s = await createClient();
  if (!s) {
    const list = status ? SAMPLE_ENROLMENTS.filter((e) => e.status === status) : SAMPLE_ENROLMENTS;
    return { list, demo: true };
  }
  let q = s.from("enrolments").select(SELECT).order("created_at", { ascending: false }).limit(200);
  if (status) q = q.eq("status", status);
  const { data } = await q;
  return { list: (data ?? []).map(mapRow), demo: false };
}

export async function getEnrolmentCounts() {
  const { list } = await getEnrolments();
  const c = (s: EnrolmentStatus) => list.filter((e) => e.status === s).length;
  return { pending_payment: c("pending_payment"), awaiting_validation: c("awaiting_validation"), active: c("active"), total: list.length };
}

/** Groupes ouverts compatibles (discipline + format) avec places restantes */
export async function getOpenGroups(discipline: string, format: string) {
  const s = await createClient();
  if (!s) return [] as { id: string; name: string; free: number; level: number | null }[];
  const { data } = await s.from("course_groups").select("id, name, capacity_max, levels(rank), group_members(count)")
    .eq("discipline_id", discipline).eq("format", format).eq("is_open", true);
  return (data ?? []).map((g: any) => ({ id: g.id, name: g.name, level: g.levels?.rank ?? null, free: g.capacity_max - (g.group_members?.[0]?.count ?? 0) })).filter((g) => g.free > 0);
}
