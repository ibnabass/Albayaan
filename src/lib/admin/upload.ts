"use server";
/** Téléversement direct vers les buckets « media » (public) et « library » (privé), réservé aux administrateurs. */
import { randomUUID } from "node:crypto";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { safeFileName } from "@/lib/teaching/types";

const LIMIT = { media: 10 * 1024 * 1024, library: 500 * 1024 * 1024 } as const;
const EXT = { media: /\.(jpe?g|png|webp|avif)$/i, library: /\.(pdf|epub|docx?|pptx?|mp3|m4a|ogg|wav|mp4|webm|mov|jpe?g|png|webp)$/i } as const;

export async function prepareAdminUpload(input: { bucket: "media" | "library"; folder: string; fileName: string; size: number }):
  Promise<{ status: "ok"; path: string; token: string } | { status: "demo" } | { status: "error"; code: "auth" | "type" | "size" | "server" }> {
  if (!hasSupabase()) return { status: "demo" };
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return { status: "error", code: "auth" };
  if (!(input.bucket in LIMIT) || !/^[a-z]{3,20}$/.test(input.folder)) return { status: "error", code: "auth" };
  if (!EXT[input.bucket].test(input.fileName)) return { status: "error", code: "type" };
  if (!(input.size > 0) || input.size > LIMIT[input.bucket]) return { status: "error", code: "size" };
  const path = `${input.folder}/${randomUUID().slice(0, 8)}-${safeFileName(input.fileName)}`;
  const { data, error } = await createServiceClient().storage.from(input.bucket).createSignedUploadUrl(path);
  return error || !data ? { status: "error", code: "server" } : { status: "ok", path, token: data.token };
}
