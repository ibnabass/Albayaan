import { NextResponse } from "next/server";
import { env, hasEmail, hasStripe, hasSupabase } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Sonde de disponibilité (pour un service de surveillance type UptimeRobot / Better Stack).
 * N'expose aucune valeur secrète : seulement l'état (vrai/faux) de chaque brique.
 */
export async function GET() {
  const started = Date.now();
  let database: "ok" | "down" | "not_configured" = "not_configured";
  if (hasSupabase() && env.supabaseServiceKey) {
    try {
      const { error } = await createServiceClient().from("disciplines").select("id", { head: true, count: "exact" });
      database = error ? "down" : "ok";
    } catch { database = "down"; }
  }
  const ok = database !== "down";
  return NextResponse.json({
    ok, database,
    services: { supabase: hasSupabase(), payments: hasStripe(), email: hasEmail() },
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
    ms: Date.now() - started,
  }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
