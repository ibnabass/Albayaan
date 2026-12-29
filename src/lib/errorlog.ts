import "server-only";
import { env, hasSupabase } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";

export type ErrorEntry = {
  source: "server" | "client" | "cron" | "webhook";
  message: string; digest?: string | null; path?: string | null; method?: string | null;
  stack?: string | null; userId?: string | null; meta?: Record<string, unknown>;
};

const cut = (s: string | null | undefined, n: number) => (s ? String(s).slice(0, n) : null);
// Retire jetons et secrets éventuellement présents dans les messages ou les adresses
const scrub = (s: string | null) => s && s
  .replace(/(token|code|key|secret|password|signature)=([^&\s]+)/gi, "$1=***")
  .replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/g, "***jwt***")
  .replace(/(sk|rk|whsec|re)_(live|test)?_?[A-Za-z0-9]{12,}/g, "***key***");

/** Enregistre une erreur dans le journal (table error_log) et dans les journaux de l'hébergeur. Ne lève jamais. */
export async function logError(e: ErrorEntry) {
  const row = {
    source: e.source,
    message: scrub(cut(e.message, 2000)) ?? "(sans message)",
    digest: cut(e.digest, 100), path: scrub(cut(e.path, 500)), method: cut(e.method, 10),
    stack: scrub(cut(e.stack, 8000)), user_id: e.userId ?? null, meta: e.meta ?? {},
  };
  console.error(`[albayan:${row.source}] ${row.message}${row.path ? ` (${row.method ?? ""} ${row.path})` : ""}${row.digest ? ` #${row.digest}` : ""}`);
  if (!hasSupabase() || !env.supabaseServiceKey) return;
  try { await createServiceClient().from("error_log").insert(row); } catch { /* journal indisponible : console seulement */ }
}
