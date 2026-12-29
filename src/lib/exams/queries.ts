import "server-only";
import { createClient } from "@/lib/supabase/server";
import * as S from "./sample";
import type { Attempt, Certificate, Exam, Paper, Question } from "./types";

const none = ["00000000-0000-0000-0000-000000000000"];
const ids = (l: string[]) => (l.length ? l : none);

export async function getExams(groupIds: string[], opts: { publishedOnly?: boolean } = {}): Promise<Exam[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_EXAMS.filter((e) => groupIds.includes(e.group_id) && (!opts.publishedOnly || e.is_published)).sort((a, b) => b.opens_at.localeCompare(a.opens_at));
  let q = s.from("exams").select("id, group_id, title, description, kind, opens_at, closes_at, duration_min, pass_mark, max_attempts, show_correction, is_published")
    .in("group_id", ids(groupIds)).order("opens_at", { ascending: false });
  if (opts.publishedOnly) q = q.eq("is_published", true);
  const { data } = await q;
  // Nombre de questions et barème : lisibles par l'enseignant ; pour l'apprenant, le total vient de la tentative
  const list = (data ?? []) as Exam[];
  const { data: qs } = await s.from("exam_questions").select("exam_id, points").in("exam_id", ids(list.map((e) => e.id)));
  return list.map((e) => {
    const mine = (qs ?? []).filter((x) => x.exam_id === e.id);
    return { ...e, question_count: mine.length, total_points: mine.reduce((a, x) => a + Number(x.points), 0) };
  });
}

export async function getExam(id: string) {
  const s = await createClient();
  if (!s) return S.SAMPLE_EXAMS.find((e) => e.id === id) ?? null;
  return (await getExamsByIds([id]))[0] ?? null;
}
async function getExamsByIds(list: string[]) {
  const s = (await createClient())!;
  const { data } = await s.from("exams").select("group_id").in("id", list);
  const all = await getExams([...new Set((data ?? []).map((d) => d.group_id))]);
  return all.filter((e) => list.includes(e.id));
}

/** Questions avec réponses : enseignant / admin uniquement (RLS) */
export async function getQuestions(examId: string): Promise<Question[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_QUESTIONS[examId] ?? [];
  const { data } = await s.from("exam_questions").select("id, type, prompt, options, correct, points, explanation, position").eq("exam_id", examId).order("position").order("id");
  return (data ?? []).map((q: any) => ({ ...q, points: Number(q.points) }));
}

export async function getAttempts(opts: { examIds: string[]; learnerId?: string }): Promise<Attempt[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_ATTEMPTS.filter((a) => opts.examIds.includes(a.exam_id) && (!opts.learnerId || a.learner_id === opts.learnerId));
  let q = s.from("exam_attempts").select("id, exam_id, learner_id, attempt_no, status, started_at, deadline_at, submitted_at, score, max_score, percent, passed, feedback")
    .in("exam_id", ids(opts.examIds)).order("started_at", { ascending: false });
  if (opts.learnerId) q = q.eq("learner_id", opts.learnerId);
  const { data } = await q;
  return (data ?? []).map((a: any) => ({ ...a, score: a.score === null ? null : Number(a.score), max_score: Number(a.max_score), percent: a.percent === null ? null : Number(a.percent) }));
}

/** Copie d'examen (sans les réponses tant qu'elle n'est pas corrigée) — passe par public.exam_paper() */
export async function getPaper(attemptId: string, opts: { staff?: boolean } = {}): Promise<Paper | null> {
  const s = await createClient();
  if (!s) {
    const a = S.SAMPLE_ATTEMPTS.find((x) => x.id === attemptId);
    const e = a && S.SAMPLE_EXAMS.find((x) => x.id === a.exam_id);
    if (!a || !e) return null;
    const corr = opts.staff || (a.status === "graded" && e.show_correction);
    return { attempt: a, exam: e, questions: (S.SAMPLE_QUESTIONS[e.id] ?? []).map((q) => ({ ...q, correct: corr ? q.correct : null, explanation: corr ? q.explanation : null })) };
  }
  const { data, error } = await s.rpc("exam_paper", { p_attempt: attemptId });
  if (error || !data) return null;
  const p = data as Paper;
  p.questions = p.questions.map((q) => ({ ...q, points: Number(q.points) }));
  return p;
}

export async function getCertificates(opts: { learnerId?: string; groupIds?: string[] } = {}): Promise<Certificate[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_CERTIFICATES.filter((c) => (!opts.learnerId || c.learner_id === opts.learnerId) && (!opts.groupIds || (c.group_id && opts.groupIds.includes(c.group_id))));
  let q = s.from("certificates").select("id, serial, verify_code, kind, learner_id, learner_name, group_id, discipline_id, program_title, level_rank, mention, percent, note, issued_at, revoked_at")
    .order("issued_at", { ascending: false });
  if (opts.learnerId) q = q.eq("learner_id", opts.learnerId);
  if (opts.groupIds) q = q.in("group_id", ids(opts.groupIds));
  const { data } = await q;
  return (data ?? []).map(({ revoked_at, ...c }: any) => ({ ...c, percent: c.percent === null ? null : Number(c.percent), revoked: Boolean(revoked_at) }));
}

export async function getCertificate(id: string) {
  const s = await createClient();
  if (!s) return S.SAMPLE_CERTIFICATES.find((c) => c.id === id) ?? null;
  return (await getCertificates()).find((c) => c.id === id) ?? null;
}

/** Vérification publique */
export async function verifyCertificate(code: string) {
  const clean = code.trim().toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 12);
  const s = await createClient();
  if (!s) {
    const c = S.SAMPLE_CERTIFICATES.find((x) => x.verify_code === clean);
    return c ? { serial: c.serial, learner_name: c.learner_name, kind: c.kind, discipline_id: c.discipline_id, program_title: c.program_title, level_rank: c.level_rank, mention: c.mention, issued_at: c.issued_at, revoked: c.revoked, sample: true } : null;
  }
  const { data } = await s.rpc("verify_certificate", { p_code: clean });
  return (data as null | { serial: string; learner_name: string; kind: Certificate["kind"]; discipline_id: string | null; program_title: Certificate["program_title"]; level_rank: number | null; mention: Certificate["mention"]; issued_at: string; revoked: boolean }) ?? null;
}
