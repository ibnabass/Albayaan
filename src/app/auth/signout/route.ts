import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Déconnexion (formulaire POST, même origine) puis retour à l'accueil dans la langue courante */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin && origin !== env.siteUrl) return new NextResponse(null, { status: 403 });
  const form = await req.formData().catch(() => null);
  const l = String(form?.get("locale") ?? "");
  const supabase = await createClient();
  await supabase?.auth.signOut();
  return NextResponse.redirect(new URL(`/${isLocale(l) ? l : "fr"}?deconnecte=1`, req.url), { status: 303 });
}
