import "server-only";
/**
 * Organisation des cours — lectures (RLS) avec repli sur les données d'exemple en mode démo.
 */
import { createClient } from "@/lib/supabase/server";
import { pick } from "@/lib/l10n";
import * as S from "./sample";
import type { AbsenceNotice, AttendanceRow, Closure, Group, Session } from "./types";

const GROUP_SELECT = `id, name, teacher_id, discipline_id, format, capacity_min, capacity_max, timezone, video_url, is_open,
  programs(slug), levels(rank), teachers:teacher_ref(slug, name, honorific),
  group_members(learner_id, enrolment_id, enrolments(learner_name), profiles(full_name)),
  group_schedules(id, weekday, start_time, duration_min, starts_on, ends_on)`;

function mapGroup(r: any): Group {
  const t = r.teachers;
  return {
    id: r.id, name: r.name, program_slug: r.programs?.slug ?? null, discipline_id: r.discipline_id, level_rank: r.levels?.rank ?? null, format: r.format,
    teacher_slug: t?.slug ?? null, teacher_id: r.teacher_id ?? null, teacher_name: t ? `${pick(t.honorific, "fr")} ${t.name}`.trim() : null,
    capacity_min: r.capacity_min, capacity_max: r.capacity_max, timezone: r.timezone, video_url: r.video_url, is_open: r.is_open,
    members: (r.group_members ?? []).map((m: any) => ({ learner_id: m.learner_id, enrolment_id: m.enrolment_id, name: m.enrolments?.learner_name ?? m.profiles?.full_name ?? "—" })),
    schedules: (r.group_schedules ?? []).map((s: any) => ({ ...s, start_time: String(s.start_time).slice(0, 5) })).sort((a: any, b: any) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time)),
    is_sample: false,
  };
}

export async function getGroups(): Promise<{ list: Group[]; demo: boolean }> {
  const s = await createClient();
  if (!s) return { list: S.SAMPLE_GROUPS, demo: true };
  const { data, error } = await s.from("course_groups").select(GROUP_SELECT).order("name");
  if (error) throw error;
  return { list: (data ?? []).map(mapGroup), demo: false };
}

export async function getGroup(id: string) {
  const { list, demo } = await getGroups();
  return { group: list.find((g) => g.id === id) ?? null, demo };
}

const SESSION_SELECT = `id, group_id, topic, starts_at, ends_at, status, cancelled_reason, is_makeup,
  course_groups(name, discipline_id, format, timezone, teachers:teacher_ref(name, honorific))`;

function mapSession(r: any): Session {
  const g = r.course_groups ?? {};
  return {
    id: r.id, group_id: r.group_id, group_name: g.name ?? "", discipline_id: g.discipline_id, format: g.format,
    teacher_name: g.teachers ? `${pick(g.teachers.honorific, "fr")} ${g.teachers.name}`.trim() : null,
    topic: r.topic, starts_at: r.starts_at, ends_at: r.ends_at, status: r.status, cancelled_reason: r.cancelled_reason, is_makeup: r.is_makeup, timezone: g.timezone ?? "Europe/Paris",
  };
}

/** Séances visibles par l'utilisateur (RLS : admin = toutes, enseignant = ses groupes, apprenant = ses groupes) */
export async function getSessions(opts: { from: string; to: string; groupId?: string; groupIds?: string[] }): Promise<{ list: Session[]; demo: boolean }> {
  const s = await createClient();
  if (!s) {
    let list = S.sampleSessions().filter((x) => x.starts_at >= opts.from && x.starts_at < opts.to);
    if (opts.groupId) list = list.filter((x) => x.group_id === opts.groupId);
    if (opts.groupIds) list = list.filter((x) => opts.groupIds!.includes(x.group_id));
    return { list, demo: true };
  }
  let q = s.from("class_sessions").select(SESSION_SELECT).gte("starts_at", opts.from).lt("starts_at", opts.to).order("starts_at");
  if (opts.groupId) q = q.eq("group_id", opts.groupId);
  if (opts.groupIds) q = q.in("group_id", opts.groupIds.length ? opts.groupIds : ["00000000-0000-0000-0000-000000000000"]);
  const { data, error } = await q;
  if (error) throw error;
  return { list: (data ?? []).map(mapSession), demo: false };
}

export async function getSession(id: string) {
  const s = await createClient();
  if (!s) return S.sampleSessions().find((x) => x.id === id) ?? null;
  const { data } = await s.from("class_sessions").select(SESSION_SELECT).eq("id", id).maybeSingle();
  return data ? mapSession(data) : null;
}

export async function getAttendance(sessionIds: string[]): Promise<AttendanceRow[]> {
  const s = await createClient();
  if (!s) return S.sampleAttendance(S.sampleSessions()).filter((r) => sessionIds.includes(r.session_id));
  if (!sessionIds.length) return [];
  const { data } = await s.from("attendance").select("session_id, learner_id, status, note").in("session_id", sessionIds);
  return (data ?? []) as AttendanceRow[];
}

export async function getNotices(sessionIds: string[]): Promise<AbsenceNotice[]> {
  const s = await createClient();
  if (!s) return S.sampleNotices(S.sampleSessions()).filter((n) => sessionIds.includes(n.session_id));
  if (!sessionIds.length) return [];
  const { data } = await s.from("absence_notices").select("session_id, learner_id, reason, created_at").in("session_id", sessionIds);
  return (data ?? []) as AbsenceNotice[];
}

export async function getClosures(): Promise<Closure[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_CLOSURES;
  const { data } = await s.from("academy_closures").select("id, starts_on, ends_on, label").order("starts_on");
  return (data ?? []) as Closure[];
}

/** Inscriptions validées ou à valider, sans groupe, compatibles avec un groupe (même discipline et format) */
export async function getAssignableEnrolments(group: Group) {
  const s = await createClient();
  if (!s) return [
    { id: "sample-enr-4", learner_name: "Youssouf Cissé (enfant)", user_id: "sample-c6", status: "awaiting_validation" },
  ].filter(() => group.id === "sample-g4");
  const { data } = await s.from("enrolments").select("id, learner_name, user_id, status")
    .eq("discipline_id", group.discipline_id).eq("format", group.format).is("group_id", null).in("status", ["awaiting_validation", "active"]).order("created_at");
  return (data ?? []) as { id: string; learner_name: string; user_id: string; status: string }[];
}
