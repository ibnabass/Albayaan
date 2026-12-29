"use server";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { UPLOAD } from "@/lib/teaching/types";
import { removeObject, uploadedSize } from "@/lib/teaching/storage";

/** L'apprenant signale à l'avance une absence (RLS : séance d'un groupe dont il est membre, à venir) */
export async function notifyAbsence(sessionId: string, reason: string, _locale: string): Promise<{ status: "ok" | "demo" | "error" }> {
  const text = String(reason ?? "").trim().slice(0, 500);
  if (text.length < 2) return { status: "error" };
  if (!hasSupabase()) return { status: "demo" };
  const user = await getSessionUser();
  if (!user) return { status: "error" };
  const s = (await createClient())!;
  const { data: session } = await s.from("class_sessions").select("starts_at, status").eq("id", sessionId).maybeSingle();
  if (!session || session.status === "cancelled" || new Date(session.starts_at).getTime() < Date.now()) return { status: "error" };
  const { error } = await s.from("absence_notices").upsert({ session_id: sessionId, learner_id: user.id, reason: text }, { onConflict: "session_id,learner_id" });
  return { status: error ? "error" : "ok" };
}

// ── Phase 4 : dépôt d'une copie ───────────────────────────────────────────────

/** L'apprenant dépose ou remplace sa copie (texte et/ou fichier). La RLS et le trigger protect_submission
 *  garantissent : membre du groupe, devoir ouvert, pas de note auto-attribuée, copie corrigée verrouillée. */
export async function submitAssignment(form: FormData) {
  const get = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  const l = get("locale", 2);
  const locale = isLocale(l) ? l : "fr";
  const back = get("back", 400) || `/${locale}/espace/cours`;
  const go = (q: string): never => {
    const [path, hash] = back.split("#");
    return redirect(`${path}${path.includes("?") ? "&" : "?"}${q}${hash ? `#${hash}` : ""}`);
  };
  if (!hasSupabase()) go("demo=1");
  const user = await getSessionUser();
  if (!user) go("err=auth");
  const s = (await createClient())!;
  const assignmentId = get("assignment", 40), body = get("body", 10000) || null;
  const path = get("file_path", 400), name = get("file_name", 200) || null;

  const { data: a } = await s.from("assignments").select("id, group_id, allow_files").eq("id", assignmentId).maybeSingle();
  if (!a) go("err=closed");
  if (path) {
    if (!a!.allow_files || !path.startsWith(`groups/${a!.group_id}/submissions/${a!.id}/${user!.id}/`)) go("err=file");
    const size = await uploadedSize(path);
    if (size === null || size > UPLOAD.submission.maxBytes) go("err=file");
  }
  if (!body && !path) go("err=empty");

  const { data: previous } = await s.from("submissions").select("file_path").eq("assignment_id", assignmentId).eq("learner_id", user!.id).maybeSingle();
  const row = path ? { body, file_path: path, file_name: name } : { body, file_path: previous?.file_path ?? null };
  const { error } = await s.from("submissions").upsert({ assignment_id: assignmentId, learner_id: user!.id, ...row }, { onConflict: "assignment_id,learner_id" });
  if (error) { if (path) await removeObject(path); go("err=closed"); }
  if (path && previous?.file_path && previous.file_path !== path) await removeObject(previous.file_path);
  revalidatePath(`/${locale}/espace`, "layout");
  revalidatePath(`/${locale}/enseignant`, "layout");
  go("sent=1");
}
