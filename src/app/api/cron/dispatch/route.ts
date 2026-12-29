import { NextResponse, type NextRequest } from "next/server";
import { env, hasSupabase } from "@/lib/env";
import { dispatch } from "@/lib/comm/dispatch";
import { createServiceClient } from "@/lib/supabase/server";
import { logError } from "@/lib/errorlog";
import { sendPushBatch } from "@/lib/push/send";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Tâche planifiée (Vercel Cron, toutes les 15 min) : rappels + envoi des e-mails en attente,
 * puis entretien (purge des anciens journaux). La dernière exécution est visible dans Administration › Système.
 */
export async function GET(req: NextRequest) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!hasSupabase() || !env.supabaseServiceKey) return NextResponse.json({ skipped: "no database" });
  const db = createServiceClient();
  const started = new Date();
  try {
    const result = { ...(await dispatch()), push: await sendPushBatch(300) };
    // Entretien une fois par heure suffit (premier passage de chaque heure)
    const housekeeping = started.getUTCMinutes() < 15 ? (await db.rpc("housekeeping")).data : null;
    await db.from("system_status").upsert({ key: "cron_dispatch", value: { ok: true, at: started.toISOString(), ms: Date.now() - started.getTime(), ...result, housekeeping }, updated_at: new Date().toISOString() });
    return NextResponse.json({ ...result, housekeeping });
  } catch (e) {
    await logError({ source: "cron", message: (e as Error).message ?? String(e), stack: (e as Error).stack, path: "/api/cron/dispatch" });
    await db.from("system_status").upsert({ key: "cron_dispatch", value: { ok: false, at: started.toISOString(), error: String(e).slice(0, 300) }, updated_at: new Date().toISOString() });
    return NextResponse.json({ error: "dispatch failed" }, { status: 500 });
  }
}
