"use server";
/**
 * Préparation d'un téléversement direct navigateur → Supabase Storage (bucket privé "course").
 * Les fichiers ne transitent pas par le serveur (pas de limite de taille de requête Vercel) :
 * le serveur vérifie les droits, choisit le chemin, et délivre un jeton d'envoi à usage unique.
 */
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { COURSE_BUCKET, materialPath, submissionPath } from "./storage";
import { UPLOAD, extOf } from "./types";

export type PrepareResult =
  | { status: "ok"; path: string; token: string }
  | { status: "demo" }
  | { status: "error"; code: "auth" | "type" | "size" | "closed" | "server" };

export async function prepareUpload(input: { purpose: "material" | "submission"; groupId?: string; assignmentId?: string; fileName: string; size: number }): Promise<PrepareResult> {
  if (!hasSupabase()) return { status: "demo" };
  const user = await getSessionUser();
  if (!user) return { status: "error", code: "auth" };
  if (!UPLOAD.ext[extOf(input.fileName)]) return { status: "error", code: "type" };
  const max = UPLOAD[input.purpose].maxBytes;
  if (!(input.size > 0) || input.size > max) return { status: "error", code: "size" };
  const s = (await createClient())!;

  let path: string;
  if (input.purpose === "material") {
    const { data: g } = await s.from("course_groups").select("id, teacher_id").eq("id", input.groupId ?? "").maybeSingle();
    if (!g || (g.teacher_id !== user.id && user.role !== "admin")) return { status: "error", code: "auth" };
    path = materialPath(g.id, input.fileName);
  } else {
    const { data: a } = await s.from("assignments").select("id, group_id, allow_files, due_at").eq("id", input.assignmentId ?? "").maybeSingle();
    if (!a || !a.allow_files) return { status: "error", code: "auth" };
    if (new Date(a.due_at).getTime() + 7 * 864e5 < Date.now()) return { status: "error", code: "closed" };
    const { data: m } = await s.from("group_members").select("learner_id").eq("group_id", a.group_id).eq("learner_id", user.id).maybeSingle();
    if (!m) return { status: "error", code: "auth" };
    path = submissionPath(a.group_id, a.id, user.id, input.fileName);
  }
  const { data, error } = await createServiceClient().storage.from(COURSE_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { status: "error", code: "server" };
  return { status: "ok", path, token: data.token };
}
