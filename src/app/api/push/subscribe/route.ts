import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { env, hasPush } from "@/lib/env";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Même origine uniquement (le navigateur envoie toujours Origin sur un POST/DELETE fetch) */
const sameOrigin = (req: NextRequest) => {
  const o = req.headers.get("origin");
  return !o || o === new URL(req.url).origin || o === env.siteUrl;
};

async function currentUser() {
  const s = await createClient();
  if (!s) return null;
  const { data } = await s.auth.getUser();
  return data.user;
}

/** Enregistre (ou rattache au compte connecté) l'abonnement push de cet appareil */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return new NextResponse(null, { status: 403 });
  if (!hasPush()) return NextResponse.json({ error: "push not configured" }, { status: 503 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null) as { subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }; locale?: string } | null;
  const sub = body?.subscription;
  if (!sub?.endpoint || !/^https:\/\//.test(sub.endpoint) || sub.endpoint.length > 1000 || !sub.keys?.p256dh || !sub.keys?.auth) {
    return NextResponse.json({ error: "invalid subscription" }, { status: 400 });
  }
  const { error } = await createServiceClient().from("push_subscriptions").upsert({
    user_id: user.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh.slice(0, 200), auth: sub.keys.auth.slice(0, 100),
    locale: isLocale(body?.locale ?? "") ? body!.locale : "fr", user_agent: (req.headers.get("user-agent") ?? "").slice(0, 300), failures: 0,
  }, { onConflict: "endpoint" });
  return error ? NextResponse.json({ error: "save failed" }, { status: 500 }) : NextResponse.json({ ok: true });
}

/** Retire l'abonnement de cet appareil (désactivation ou déconnexion) */
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return new NextResponse(null, { status: 403 });
  const body = await req.json().catch(() => null) as { endpoint?: string } | null;
  if (!body?.endpoint) return NextResponse.json({ error: "missing endpoint" }, { status: 400 });
  const user = await currentUser();
  if (!user || !env.supabaseServiceKey) return NextResponse.json({ ok: true });
  await createServiceClient().from("push_subscriptions").delete().eq("endpoint", body.endpoint).eq("user_id", user.id);
  return NextResponse.json({ ok: true });
}
