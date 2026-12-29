import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/ratelimit";
import { sendTestPush } from "@/lib/push/send";

export const runtime = "nodejs";

/** Notification d'essai sur les appareils de l'utilisateur connecté */
export async function POST(req: NextRequest) {
  const s = await createClient();
  if (!s) return NextResponse.json({ demo: true });
  const { data } = await s.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await rateLimit("export", `push-test:${data.user.id}`))) return NextResponse.json({ error: "too many requests" }, { status: 429 });
  const l = (await req.json().catch(() => ({})) as { locale?: string }).locale ?? "fr";
  const locale = isLocale(l) ? l : "fr";
  const t = getMessages(locale).app.push;
  const sent = await sendTestPush(data.user.id, { title: t.testTitle, body: t.testBody }, locale);
  return NextResponse.json({ sent });
}
