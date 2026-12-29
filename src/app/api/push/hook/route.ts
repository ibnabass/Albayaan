import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { sendPushBatch } from "@/lib/push/send";

export const runtime = "nodejs";
export const maxDuration = 30;

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Webhook Supabase (Database › Webhooks › notifications, INSERT et UPDATE) : envoie aussitôt les notifications push.
 * En-tête attendu : x-webhook-secret = PUSH_WEBHOOK_SECRET. Le contenu de l'événement est ignoré :
 * la base désigne elle-même ce qui reste à envoyer (aucune donnée reçue n'est crue sur parole).
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-webhook-secret") ?? "";
  if (!env.push.webhookSecret || !same(secret, env.push.webhookSecret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await sendPushBatch(50));
}
