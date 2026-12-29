"use server";
import { revalidatePath } from "next/cache";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ATTENDANCE, type AttendanceStatus } from "@/lib/scheduling/types";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { MATERIAL_KINDS, UPLOAD, extOf, type MaterialKind } from "@/lib/teaching/types";
import { removeObject, uploadedSize } from "@/lib/teaching/storage";
import { validRange } from "@/lib/teaching/quran";
import { zonedToUtc } from "@/lib/scheduling/time";

/** Appel : l'enseignant du groupe (ou un admin) enregistre les présences — contrôlé aussi par RLS (attendance_write) */
export async function saveAttendance(sessionId: string, entries: { learner_id: string; status: AttendanceStatus; note: string }[], topic: string, locale: string): Promise<{ status: "ok" | "demo" | "error" }> {
  if (!hasSupabase()) return { status: "demo" };
  const user = await getSessionUser();
  if (!user || !["teacher", "admin"].includes(user.role)) return { status: "error" };
  const s = (await createClient())!;
  const { data: session } = await s.from("class_sessions").select("id, group_id, starts_at").eq("id", sessionId).maybeSingle();
  if (!session || new Date(session.starts_at).getTime() - 30 * 60_000 > Date.now()) return { status: "error" };

  const { data: members } = await s.from("group_members").select("learner_id").eq("group_id", session.group_id);
  const allowed = new Set((members ?? []).map((m) => m.learner_id));
  const rows = entries
    .filter((e) => allowed.has(e.learner_id) && ATTENDANCE.includes(e.status))
    .map((e) => ({ session_id: sessionId, learner_id: e.learner_id, status: e.status, note: String(e.note ?? "").slice(0, 300) || null, marked_by: user.id, marked_at: new Date().toISOString() }));
  if (rows.length) {
    const { error } = await s.from("attendance").upsert(rows, { onConflict: "session_id,learner_id" });
    if (error) return { status: "error" };
  }
  await s.from("class_sessions").update({ topic: String(topic ?? "").slice(0, 200) || null, status: "done" }).eq("id", sessionId);
  revalidatePath(`/${locale}/enseignant`);
  return { status: "ok" };
}

// ════════════════════════════════════════════════════════════════════════════
// Phase 4 — supports, devoirs, corrections, bilans, récitation, annonces
// Toutes les écritures passent par la session de l'enseignant : la RLS limite à ses propres groupes.
// ════════════════════════════════════════════════════════════════════════════

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const num = (f: FormData, k: string) => Number(String(f.get(k) ?? "").replace(",", "."));

async function teacherCtx(form: FormData) {
  const l = str(form, "locale", 2);
  const locale = isLocale(l) ? l : "fr";
  const back = str(form, "back", 400) || `/${locale}/enseignant`;
  const go = (q: string): never => {
    const [path, hash] = back.split("#");
    return redirect(`${path}${path.includes("?") ? "&" : "?"}${q}${hash ? `#${hash}` : ""}`);
  };
  if (!hasSupabase()) go("demo=1");
  const user = await getSessionUser();
  if (!user || !["teacher", "admin"].includes(user.role)) throw new Error("Forbidden");
  const db = (await createClient())!;
  const ok = () => { revalidatePath(`/${locale}/enseignant`, "layout"); revalidatePath(`/${locale}/espace`, "layout"); go("ok=1"); };
  return { locale, go, ok, user: user!, db };
}

export async function createMaterial(form: FormData) {
  const { db, go, ok, user } = await teacherCtx(form);
  const group = str(form, "group", 40), title = str(form, "title", 160), description = str(form, "description", 1000) || null;
  const path = str(form, "file_path", 400), name = str(form, "file_name", 200), link = str(form, "link", 500);
  if (title.length < 2) go("err=title");
  let row: Record<string, unknown>;
  if (path) {
    if (!path.startsWith(`groups/${group}/materials/`)) go("err=file");
    const size = await uploadedSize(path);
    if (size === null || size > UPLOAD.material.maxBytes) go("err=file");
    const kind = UPLOAD.ext[extOf(name || path)];
    if (!kind) go("err=file");
    row = { kind, file_path: path, file_name: name.slice(0, 200) || null, size_bytes: size };
  } else if (/^https:\/\/[^\s]+$/.test(link)) {
    const k = str(form, "kind", 20) as MaterialKind;
    row = { kind: MATERIAL_KINDS.includes(k) ? k : "link", external_url: link };
  } else go("err=file");
  const { error } = await db.from("course_materials").insert({
    group_id: group, title, description, is_published: form.get("published") === "on", created_by: user.id, ...row!,
  });
  if (error) { if (path) await removeObject(path); go("err=save"); }
  ok();
}

export async function toggleMaterial(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const { error } = await db.from("course_materials").update({ is_published: form.get("published") === "1" }).eq("id", str(form, "material", 40));
  if (error) go("err=save");
  ok();
}

export async function deleteMaterial(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const { data, error } = await db.from("course_materials").delete().eq("id", str(form, "material", 40)).select("file_path").maybeSingle();
  if (error) go("err=save");
  await removeObject(data?.file_path ?? null);
  ok();
}

export async function createAssignment(form: FormData) {
  const { db, go, ok, user } = await teacherCtx(form);
  const group = str(form, "group", 40), title = str(form, "title", 160);
  const day = str(form, "due_day", 10), time = str(form, "due_time", 5) || "22:00", tz = str(form, "timezone", 60) || "Europe/Paris";
  const max = num(form, "max_score") || 20;
  if (title.length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time) || !(max > 0 && max <= 100)) go("err=fields");
  const { error } = await db.from("assignments").insert({
    group_id: group, title, instructions: str(form, "instructions", 5000) || null, due_at: zonedToUtc(day, time, tz).toISOString(),
    max_score: max, allow_files: form.get("allow_files") === "on", material_id: str(form, "material", 40) || null,
    is_published: form.get("published") === "on", created_by: user.id,
  });
  if (error) go("err=save");
  ok();
}

export async function deleteAssignment(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const id = str(form, "assignment", 40);
  const { data: files } = await db.from("submissions").select("file_path").eq("assignment_id", id);
  const { error } = await db.from("assignments").delete().eq("id", id);
  if (error) go("err=save");
  for (const f of files ?? []) await removeObject(f.file_path);
  ok();
}

/** Correction : note (≤ barème, contrôlé aussi en base), appréciation, ou renvoi pour reprise */
export async function gradeSubmission(form: FormData) {
  const { db, go, ok, user } = await teacherCtx(form);
  const id = str(form, "submission", 40), action = str(form, "action", 10);
  const feedback = str(form, "feedback", 3000) || null;
  if (action === "return") {
    const { error } = await db.from("submissions").update({ status: "returned", feedback, score: null, graded_by: user.id, graded_at: new Date().toISOString() }).eq("id", id);
    if (error) go("err=save");
    ok();
  }
  const score = num(form, "score");
  if (!Number.isFinite(score) || score < 0) go("err=score");
  const { error } = await db.from("submissions").update({ status: "graded", score, feedback, graded_by: user.id, graded_at: new Date().toISOString() }).eq("id", id);
  if (error) go("err=score");
  ok();
}

export async function saveReport(form: FormData) {
  const { db, go, ok, user } = await teacherCtx(form);
  const skills: Record<string, number> = {};
  for (const [k, v] of form.entries()) {
    const m = /^skill_([a-z_]{2,20})$/.exec(k);
    const n = Number(v);
    if (m && Number.isInteger(n) && n >= 1 && n <= 5) skills[m[1]] = n;
  }
  const advice = str(form, "advice", 12);
  const { error } = await db.from("progress_reports").insert({
    group_id: str(form, "group", 40), learner_id: str(form, "learner", 40), author_id: user.id, skills,
    strengths: str(form, "strengths", 2000) || null, to_improve: str(form, "to_improve", 2000) || null, next_goals: str(form, "next_goals", 2000) || null,
    advice: ["continue", "advance", "consolidate"].includes(advice) ? advice : "continue", shared: form.get("shared") === "on",
  });
  if (error) go("err=save");
  ok();
}

export async function addRecitation(form: FormData) {
  const { db, go, ok, user } = await teacherCtx(form);
  const surah = num(form, "surah"), from = num(form, "from"), to = num(form, "to");
  const kind = str(form, "kind", 20), grade = str(form, "grade", 12);
  if (!validRange(surah, from, to) || !["memorization", "revision", "reading"].includes(kind) || !["excellent", "good", "review"].includes(grade)) go("err=range");
  const { error } = await db.from("recitation_logs").insert({
    group_id: str(form, "group", 40), learner_id: str(form, "learner", 40), surah, from_ayah: from, to_ayah: to, kind, grade,
    note: str(form, "note", 500) || null, author_id: user.id,
  });
  if (error) go("err=save");
  ok();
}

export async function deleteRecitation(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const { error } = await db.from("recitation_logs").delete().eq("id", str(form, "recitation", 40));
  if (error) go("err=save");
  ok();
}

export async function postAnnouncement(form: FormData) {
  const { db, go, ok, user } = await teacherCtx(form);
  const body = str(form, "body", 2000);
  if (body.length < 2) go("err=fields");
  const { error } = await db.from("group_announcements").insert({ group_id: str(form, "group", 40), body, pinned: form.get("pinned") === "on", author_id: user.id });
  if (error) go("err=save");
  ok();
}

export async function updateAnnouncement(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const id = str(form, "announcement", 40);
  const { error } = str(form, "op", 10) === "delete"
    ? await db.from("group_announcements").delete().eq("id", id)
    : await db.from("group_announcements").update({ pinned: form.get("pinned") === "1" }).eq("id", id);
  if (error) go("err=save");
  ok();
}

// ════════════════════════════════════════════════════════════════════════════
// Phase 5 — examens et attestations
// ════════════════════════════════════════════════════════════════════════════
export async function createExam(form: FormData) {
  const { db, go, user } = await teacherCtx(form);
  const tz = str(form, "timezone", 60) || "Europe/Paris";
  const od = str(form, "opens_day", 10), ot = str(form, "opens_time", 5) || "08:00", cd = str(form, "closes_day", 10), ct = str(form, "closes_time", 5) || "22:00";
  const title = str(form, "title", 160), kind = str(form, "kind", 10);
  const duration = num(form, "duration"), pass = num(form, "pass_mark"), attempts = num(form, "max_attempts");
  if (title.length < 2 || !["quiz", "level"].includes(kind) || ![od, cd].every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)) || ![ot, ct].every((x) => /^\d{2}:\d{2}$/.test(x))
    || !(duration >= 5 && duration <= 240) || !(pass >= 1 && pass <= 100) || !(attempts >= 1 && attempts <= 5)) go("err=fields");
  const opens = zonedToUtc(od, ot, tz), closes = zonedToUtc(cd, ct, tz);
  if (closes <= opens) go("err=fields");
  const { data, error } = await db.from("exams").insert({
    group_id: str(form, "group", 40), title, description: str(form, "description", 3000) || null, kind, opens_at: opens.toISOString(), closes_at: closes.toISOString(),
    duration_min: Math.round(duration), pass_mark: Math.round(pass), max_attempts: Math.round(attempts), show_correction: form.get("show_correction") === "on", created_by: user.id,
  }).select("id").single();
  if (error || !data) go("err=save");
  const l = str(form, "locale", 2);
  revalidatePath(`/${l}/enseignant`, "layout");
  redirect(`/${isLocale(l) ? l : "fr"}/enseignant/examens/${data!.id}`);
}

export async function toggleExam(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const id = str(form, "exam", 40), publish = form.get("published") === "1";
  if (publish) {
    const { count } = await db.from("exam_questions").select("id", { count: "exact", head: true }).eq("exam_id", id);
    if (!count) go("err=noQuestion");
  }
  const { error } = await db.from("exams").update({ is_published: publish }).eq("id", id);
  if (error) go("err=save");
  ok();
}

export async function deleteExam(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const { error } = await db.from("exams").delete().eq("id", str(form, "exam", 40));
  if (error) go("err=save");
  ok();
}

export async function addQuestion(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const exam = str(form, "exam", 40), type = str(form, "type", 10), prompt = str(form, "prompt", 2000), points = num(form, "points") || 1;
  if (!["single", "multiple", "text"].includes(type) || prompt.length < 2 || !(points > 0 && points <= 50)) go("err=fields");
  let options: string[] = [], correct: number[] = [];
  if (type !== "text") {
    // On ne garde que les propositions remplies, en recalculant les indices des bonnes réponses
    for (let i = 0; i < 8; i++) {
      const o = str(form, `option_${i}`, 300);
      if (!o) continue;
      if (form.get(`correct_${i}`) === "on") correct.push(options.length);
      options.push(o);
    }
    if (options.length < 2) go("err=options");
    if (!correct.length || (type === "single" && correct.length !== 1)) go("err=correct");
  }
  const { count } = await db.from("exam_questions").select("id", { count: "exact", head: true }).eq("exam_id", exam);
  const { error } = await db.from("exam_questions").insert({ exam_id: exam, position: (count ?? 0) + 1, type, prompt, options, correct, points, explanation: str(form, "explanation", 2000) || null });
  if (error) go("err=save");
  ok();
}

export async function deleteQuestion(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const { error } = await db.from("exam_questions").delete().eq("id", str(form, "question", 40));
  if (error) go("err=save");
  ok();
}

/** Correction des réponses rédigées → public.grade_text_answers (contrôle des droits et délivrance de l'attestation en base) */
export async function gradeExamText(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const scores: Record<string, number> = {};
  for (const [k, v] of form.entries()) {
    const m = /^score_([0-9a-f-]{36})$/.exec(k);
    const n = Number(String(v).replace(",", "."));
    if (m && Number.isFinite(n) && n >= 0) scores[m[1]] = n;
  }
  const { error } = await db.rpc("grade_text_answers", { p_attempt: str(form, "attempt", 40), p_scores: scores, p_feedback: str(form, "feedback", 3000) || null });
  if (error) go("err=save");
  ok();
}

export async function issueCertificate(form: FormData) {
  const { db, go, ok } = await teacherCtx(form);
  const kind = str(form, "kind", 15);
  if (!["course", "participation"].includes(kind)) go("err=fields");
  const { error } = await db.rpc("issue_certificate_manual", { p_group: str(form, "group", 40), p_learner: str(form, "learner", 40), p_kind: kind, p_note: str(form, "note", 300) || null });
  if (error) go("err=save");
  ok();
}
