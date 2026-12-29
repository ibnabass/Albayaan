import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { env, hasSupabase } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Limitation de débit partagée entre toutes les instances (table rate_limits, fenêtre fixe).
 * Sans clé de service (démo, développement) : repli en mémoire, par instance.
 * Les identifiants (IP, e-mail) ne sont jamais stockés en clair : seule une empreinte l'est.
 */
export const LIMITS = {
  contact:      { max: 5,  window: 600 },    // 5 messages / 10 min / IP
  minbar:       { max: 10, window: 3600 },   // inscriptions Al-Minbar / h / IP
  quiz:         { max: 20, window: 3600 },   // questionnaires / h / IP
  placement:    { max: 15, window: 3600 },   // tests de positionnement / h / IP
  signup:       { max: 5,  window: 3600 },   // comptes / h / IP
  login:        { max: 10, window: 900 },    // tentatives / 15 min / IP + e-mail
  emailLink:    { max: 3,  window: 900 },    // liens magiques et réinitialisations / 15 min / e-mail
  verify:       { max: 30, window: 600 },    // vérifications d'attestation / 10 min / IP
  clientError:  { max: 20, window: 600 },    // rapports d'erreurs navigateur / 10 min / IP
  export:       { max: 10, window: 3600 },   // exports de données personnelles / h / compte
  fiqhAsk:      { max: 15, window: 3600 },   // questions à l'assistant de fiqh / h / IP (appel payant à l'API)
  fiqhGlobal:   { max: Number(process.env.FIQH_DAILY_LIMIT ?? 500), window: 86400 },  // plafond global de questions / jour
  fiqhSearch:   { max: 120, window: 600 },   // recherches dans les textes / 10 min / IP
} as const;
export type LimitName = keyof typeof LIMITS;

const memory = new Map<string, { start: number; hits: number }>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

const fingerprint = (s: string) => createHash("sha256").update(`${env.cronSecret || "albayan"}|${s.toLowerCase()}`).digest("base64url").slice(0, 22);

/** true = autorisé ; false = trop de requêtes. `id` : IP par défaut. */
export async function rateLimit(name: LimitName, id?: string): Promise<boolean> {
  const { max, window } = LIMITS[name];
  const key = `${name}:${fingerprint(id ?? (await clientIp()))}`;
  if (hasSupabase() && env.supabaseServiceKey) {
    const { data, error } = await createServiceClient().rpc("hit_rate_limit", { p_key: key, p_max: max, p_window_seconds: window });
    if (!error) return data === true;
    // base indisponible : on ne bloque pas les utilisateurs, on retombe sur la mémoire
  }
  const now = Date.now();
  const cur = memory.get(key);
  if (!cur || now - cur.start > window * 1000) { memory.set(key, { start: now, hits: 1 }); return true; }
  cur.hits += 1;
  if (memory.size > 5000) for (const [k, v] of memory) if (now - v.start > 3600_000) memory.delete(k);
  return cur.hits <= max;
}
