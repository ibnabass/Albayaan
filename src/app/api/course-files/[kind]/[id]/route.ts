import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { signedDownload } from "@/lib/teaching/storage";

export const runtime = "nodejs";

/**
 * Ouverture d'un support de cours ou d'une copie.
 * La ligne est lue avec la session de l'utilisateur (RLS : membre du groupe, enseignant, admin, ou auteur de la copie) ;
 * si elle est visible, on redirige vers une URL signée de 10 minutes.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const s = await createClient();
  if (!s) return NextResponse.redirect(new URL(`/${req.nextUrl.searchParams.get("locale") ?? "fr"}/enseignant?demo=1`, env.siteUrl));
  const { data: { user } } = await s.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/fr/connexion", env.siteUrl));

  const table = kind === "material" ? "course_materials" : kind === "submission" ? "submissions" : null;
  if (!table) return NextResponse.json({ error: "not found" }, { status: 404 });
  const { data } = await s.from(table).select(kind === "material" ? "file_path, external_url" : "file_path").eq("id", id).maybeSingle();
  const row = data as { file_path: string | null; external_url?: string | null } | null;
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (row.file_path) {
    const url = await signedDownload(row.file_path);
    return url ? NextResponse.redirect(url) : NextResponse.json({ error: "file unavailable" }, { status: 404 });
  }
  if (row.external_url) return NextResponse.redirect(row.external_url);
  return NextResponse.json({ error: "no file" }, { status: 404 });
}
