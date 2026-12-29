import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { SAMPLE_NOTIFICATIONS } from "@/lib/comm/sample";

/** Ouvre une notification : la marque comme lue (RLS : seulement les siennes) puis redirige vers son lien */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = req.nextUrl.searchParams.get("locale");
  const locale = isLocale(l) ? l : "fr";
  const s = await createClient();
  let link: string | null = null;
  if (!s) link = SAMPLE_NOTIFICATIONS.find((n) => n.id === id)?.link ?? null;
  else {
    const { data } = await s.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).select("link").maybeSingle();
    link = data?.link ?? null;
  }
  // Uniquement des chemins internes
  const safe = link && /^\/[A-Za-z0-9/_\-?=&#.%]*$/.test(link) && !link.startsWith("//") ? link : "/notifications";
  return NextResponse.redirect(new URL(`/${locale}${safe}`, req.url));
}
