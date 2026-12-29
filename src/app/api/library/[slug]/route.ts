import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { env } from "@/lib/env";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Accès à un fichier de la bibliothèque.
 * - accès libre : redirection vers le fichier (URL signée courte ou lien externe)
 * - réservé aux apprenants : connexion exigée, puis URL signée de 1 h (bucket privé "library")
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const l = req.nextUrl.searchParams.get("locale");
  const locale = isLocale(l) ? l : "fr";
  const back = (p: string) => NextResponse.redirect(new URL(p, env.siteUrl));

  const supabase = await createClient();
  if (!supabase) return back(`/${locale}/bibliotheque`);
  const { data: item } = await createServiceClient().from("library_items")
    .select("slug, access, file_path, external_url, is_published").eq("slug", slug).single();
  if (!item || !item.is_published) return NextResponse.json({ error: "not found" }, { status: 404 });

  if (item.access === "members") {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return back(`/${locale}/connexion?next=${encodeURIComponent(`/${locale}/bibliotheque`)}`);
    // Évolution prévue : restreindre selon l'abonnement actif / le niveau de l'apprenant
  }

  if (item.file_path) {
    const { data, error } = await createServiceClient().storage.from("library").createSignedUrl(item.file_path, 3600);
    if (error || !data) return NextResponse.json({ error: "file unavailable" }, { status: 404 });
    return NextResponse.redirect(data.signedUrl);
  }
  if (item.external_url) return NextResponse.redirect(item.external_url);
  return NextResponse.json({ error: "no file" }, { status: 404 });
}
