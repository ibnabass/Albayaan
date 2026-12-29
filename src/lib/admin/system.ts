import "server-only";
import { env, hasEmail, hasPush, hasStripe, hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type CheckState = "ok" | "warn" | "missing";
export type Check = { key: string; state: CheckState; vars: string[]; detail?: string };
export type ErrorRow = { id: number; created_at: string; source: string; message: string; path: string | null; digest: string | null };
export type SystemReport = {
  demo: boolean;
  checks: { group: "core" | "payments" | "comm" | "content"; items: Check[] }[];
  cron: { at: string; ok: boolean; sent?: number; reminders?: number } | null;
  webhook: { at: string; type: string; livemode: boolean } | null;
  outbox: { pending: number; failed: number };
  sample: Record<string, number> | null;
  errors: ErrorRow[];
  errorCount24h: number;
};

const minutesSince = (iso?: string | null) => (iso ? (Date.now() - new Date(iso).getTime()) / 60000 : Infinity);

/** Bilan de configuration pour la mise en ligne. Aucune valeur secrète n'est renvoyée, seulement des états. */
export async function getSystemReport(): Promise<SystemReport> {
  const s = await createClient();
  const site = env.siteUrl;
  const live = env.stripeSecretKey.startsWith("sk_live_") || env.stripeSecretKey.startsWith("rk_live_");
  const st = (cond: boolean, warn = false): CheckState => (cond ? "ok" : warn ? "warn" : "missing");

  let cron: SystemReport["cron"] = null, webhook: SystemReport["webhook"] = null;
  let outbox = { pending: 0, failed: 0 }, sample: SystemReport["sample"] = null, errors: ErrorRow[] = [], errorCount24h = 0;

  if (s) {
    const since = new Date(Date.now() - 864e5).toISOString();
    const [status, pend, fail, smp, errs, cnt] = await Promise.all([
      s.from("system_status").select("key, value"),
      s.from("email_outbox").select("id", { count: "exact", head: true }).is("sent_at", null).lt("attempts", 5),
      s.from("email_outbox").select("id", { count: "exact", head: true }).is("sent_at", null).gte("attempts", 5),
      s.rpc("sample_content_counts"),
      s.from("error_log").select("id, created_at, source, message, path, digest").order("created_at", { ascending: false }).limit(40),
      s.from("error_log").select("id", { count: "exact", head: true }).gte("created_at", since),
    ]);
    const byKey = Object.fromEntries((status.data ?? []).map((r) => [r.key, r.value]));
    cron = byKey.cron_dispatch ?? null;
    webhook = byKey.stripe_webhook ?? null;
    outbox = { pending: pend.count ?? 0, failed: fail.count ?? 0 };
    sample = (smp.data as Record<string, number>) ?? null;
    errors = (errs.data ?? []) as ErrorRow[];
    errorCount24h = cnt.count ?? 0;
  } else {
    const ago = (m: number) => new Date(Date.now() - m * 60000).toISOString();
    cron = { at: ago(7), ok: true, sent: 3, reminders: 5 };
    webhook = { at: ago(180), type: "invoice.paid", livemode: false };
    outbox = { pending: 2, failed: 0 };
    sample = { teachers: 4, programs: 6, news: 5, notices: 3, speakers: 3, conferences: 5, library: 12, placement_questions: 24 };
    errors = [{ id: 1, created_at: ago(95), source: "client", message: "Exemple : NetworkError when attempting to fetch resource.", path: "/fr/espace", digest: null }];
    errorCount24h = 1;
  }

  const cronAge = minutesSince(cron?.at);
  return {
    demo: !s,
    checks: [
      { group: "core", items: [
        { key: "siteUrl", state: site.startsWith("https://") && !site.includes("localhost") ? "ok" : "warn", vars: ["NEXT_PUBLIC_SITE_URL"], detail: site },
        { key: "supabase", state: st(hasSupabase()), vars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"] },
        { key: "serviceKey", state: st(Boolean(env.supabaseServiceKey)), vars: ["SUPABASE_SERVICE_ROLE_KEY"] },
        { key: "cron", state: !env.cronSecret ? "missing" : cronAge < 40 ? "ok" : "warn", vars: ["CRON_SECRET"] },
      ] },
      { group: "payments", items: [
        { key: "stripe", state: !hasStripe() ? "missing" : live ? "ok" : "warn", vars: ["STRIPE_SECRET_KEY"] },
        { key: "webhook", state: !env.stripeWebhookSecret ? "missing" : webhook ? "ok" : "warn", vars: ["STRIPE_WEBHOOK_SECRET"] },
        { key: "bank", state: st(Boolean(env.bank.iban && env.bank.bic), true), vars: ["BANK_IBAN", "BANK_BIC", "BANK_ACCOUNT_HOLDER"] },
      ] },
      { group: "comm", items: [
        { key: "email", state: st(hasEmail()), vars: ["RESEND_API_KEY", "EMAIL_FROM", "EMAIL_REPLY_TO"] },
        { key: "contact", state: st(Boolean(env.contact.email), true), vars: ["NEXT_PUBLIC_CONTACT_EMAIL", "NEXT_PUBLIC_CONTACT_PHONE", "NEXT_PUBLIC_CONTACT_ADDRESS"] },
        { key: "push", state: !hasPush() ? "missing" : env.push.webhookSecret ? "ok" : "warn", vars: ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT", "PUSH_WEBHOOK_SECRET"] },
        { key: "zoom", state: st(Boolean(env.zoom.accountId && env.zoom.clientId && env.zoom.clientSecret), true), vars: ["ZOOM_ACCOUNT_ID", "ZOOM_CLIENT_ID", "ZOOM_CLIENT_SECRET"] },
      ] },
      { group: "content", items: [
        { key: "legal", state: env.legal.entity && env.legal.address && env.legal.director ? "ok" : "missing", vars: ["LEGAL_ENTITY_NAME", "LEGAL_STATUS", "LEGAL_REGISTRATION", "LEGAL_ADDRESS", "LEGAL_PUBLICATION_DIRECTOR", "LEGAL_PRIVACY_EMAIL"] },
        { key: "sample", state: !sample ? "warn" : Object.entries(sample).some(([k, n]) => k !== "placement_questions" && n > 0) ? "warn" : "ok", vars: [] },
      ] },
    ],
    cron, webhook, outbox, sample, errors, errorCount24h,
  };
}
