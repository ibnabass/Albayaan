import "server-only";
/**
 * Espace enseignant — lectures soumises à la RLS (l'enseignant ne voit que ses groupes, l'apprenant que les siens),
 * avec repli sur les données d'exemple en mode démo.
 */
import { createClient } from "@/lib/supabase/server";
import * as S from "./sample";
import type { Announcement, Assignment, Material, Recitation, Report, Submission } from "./types";

const none = ["00000000-0000-0000-0000-000000000000"];
const ids = (l: string[]) => (l.length ? l : none);

export async function getMaterials(groupIds: string[], opts: { publishedOnly?: boolean } = {}): Promise<Material[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_MATERIALS.filter((m) => groupIds.includes(m.group_id) && (!opts.publishedOnly || m.is_published)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  let q = s.from("course_materials").select("id, group_id, session_id, title, description, kind, file_path, file_name, size_bytes, external_url, is_published, created_at")
    .in("group_id", ids(groupIds)).order("created_at", { ascending: false });
  if (opts.publishedOnly) q = q.eq("is_published", true);
  const { data } = await q;
  return (data ?? []).map(({ file_path, ...r }: any) => ({ ...r, has_file: Boolean(file_path) }));
}

export async function getAssignments(groupIds: string[], opts: { publishedOnly?: boolean } = {}): Promise<Assignment[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_ASSIGNMENTS.filter((a) => groupIds.includes(a.group_id) && (!opts.publishedOnly || a.is_published)).sort((a, b) => b.due_at.localeCompare(a.due_at));
  let q = s.from("assignments").select("id, group_id, title, instructions, due_at, max_score, allow_files, material_id, is_published, created_at")
    .in("group_id", ids(groupIds)).order("due_at", { ascending: false });
  if (opts.publishedOnly) q = q.eq("is_published", true);
  const { data } = await q;
  return (data ?? []).map((r: any) => ({ ...r, max_score: Number(r.max_score) }));
}

export async function getAssignment(id: string) {
  const s = await createClient();
  if (!s) return S.SAMPLE_ASSIGNMENTS.find((a) => a.id === id) ?? null;
  const { data } = await s.from("assignments").select("id, group_id, title, instructions, due_at, max_score, allow_files, material_id, is_published, created_at").eq("id", id).maybeSingle();
  return data ? { ...data, max_score: Number(data.max_score) } as Assignment : null;
}

export async function getSubmissions(opts: { assignmentIds: string[]; learnerId?: string }): Promise<Submission[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_SUBMISSIONS.filter((x) => opts.assignmentIds.includes(x.assignment_id) && (!opts.learnerId || x.learner_id === opts.learnerId));
  let q = s.from("submissions").select("id, assignment_id, learner_id, body, file_path, file_name, status, submitted_at, score, feedback, graded_at")
    .in("assignment_id", ids(opts.assignmentIds)).order("submitted_at", { ascending: false });
  if (opts.learnerId) q = q.eq("learner_id", opts.learnerId);
  const { data } = await q;
  return (data ?? []).map(({ file_path, ...r }: any) => ({ ...r, has_file: Boolean(file_path), score: r.score === null ? null : Number(r.score) }));
}

export async function getReports(groupIds: string[], learnerId?: string): Promise<Report[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_REPORTS.filter((r) => groupIds.includes(r.group_id) && (!learnerId || r.learner_id === learnerId));
  let q = s.from("progress_reports").select("id, group_id, learner_id, skills, strengths, to_improve, next_goals, advice, shared, created_at")
    .in("group_id", ids(groupIds)).order("created_at", { ascending: false });
  if (learnerId) q = q.eq("learner_id", learnerId);
  const { data } = await q;
  return (data ?? []).map((r: any) => ({ ...r, author_name: null }));
}

export async function getRecitations(groupIds: string[], learnerId?: string): Promise<Recitation[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_RECITATIONS.filter((r) => groupIds.includes(r.group_id) && (!learnerId || r.learner_id === learnerId)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  let q = s.from("recitation_logs").select("id, group_id, learner_id, surah, from_ayah, to_ayah, kind, grade, note, created_at")
    .in("group_id", ids(groupIds)).order("created_at", { ascending: false });
  if (learnerId) q = q.eq("learner_id", learnerId);
  const { data } = await q;
  return (data ?? []) as Recitation[];
}

export async function getAnnouncements(groupIds: string[]): Promise<Announcement[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_ANNOUNCEMENTS.filter((a) => groupIds.includes(a.group_id)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created_at.localeCompare(a.created_at));
  const { data } = await s.from("group_announcements").select("id, group_id, body, pinned, created_at")
    .in("group_id", ids(groupIds)).order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(100);
  return (data ?? []).map((r: any) => ({ ...r, author_name: null }));
}
