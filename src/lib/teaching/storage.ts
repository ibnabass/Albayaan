import "server-only";
import { randomUUID } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { safeFileName } from "./types";

export const COURSE_BUCKET = "course";

export function materialPath(groupId: string, name: string) {
  return `groups/${groupId}/materials/${randomUUID().slice(0, 8)}-${safeFileName(name)}`;
}
export function submissionPath(groupId: string, assignmentId: string, learnerId: string, name: string) {
  return `groups/${groupId}/submissions/${assignmentId}/${learnerId}/${randomUUID().slice(0, 8)}-${safeFileName(name)}`;
}

/** Vérifie qu'un fichier existe bien dans le bucket (après téléversement direct par le navigateur) et renvoie sa taille */
export async function uploadedSize(path: string): Promise<number | null> {
  const i = path.lastIndexOf("/");
  const { data } = await createServiceClient().storage.from(COURSE_BUCKET).list(path.slice(0, i), { search: path.slice(i + 1), limit: 1 });
  const f = data?.find((x) => x.name === path.slice(i + 1));
  return f ? Number((f.metadata as { size?: number } | null)?.size ?? 0) : null;
}

export async function removeObject(path: string | null) {
  if (path) await createServiceClient().storage.from(COURSE_BUCKET).remove([path]);
}

export async function signedDownload(path: string, seconds = 600) {
  const { data } = await createServiceClient().storage.from(COURSE_BUCKET).createSignedUrl(path, seconds);
  return data?.signedUrl ?? null;
}
