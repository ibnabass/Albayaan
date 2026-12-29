import "server-only";
import webpush from "web-push";
import { isLocale, type Locale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { env, hasPush, hasSupabase } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { renderNotification, type NotificationKind } from "@/lib/comm/types";
import { logError } from "@/lib/errorlog";

type Sub = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; locale: string; failures: number };
export type PushPayload = { title: string; body: string; url: string; tag: string; lang: Locale; dir: "ltr" | "rtl" };

let configured = false;
function setup() {
  if (!configured) { webpush.setVapidDetails(env.push.subject, env.push.publicKey, env.push.privateKey); configured = true; }
}

/** Envoie un message à un appareil ; supprime l'abonnement s'il n'existe plus (404/410). */
async function deliver(sub: Sub, payload: PushPayload, urgent: boolean) {
  const db = createServiceClient();
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { TTL: 6 * 3600, urgency: urgent ? "high" : "normal", topic: payload.tag.slice(0, 32).replace(/[^A-Za-z0-9_-]/g, "") || undefined });
    await db.from("push_subscriptions").update({ last_used_at: new Date().toISOString(), failures: 0 }).eq("id", sub.id);
    return true;
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410 || sub.failures >= 9) await db.from("push_subscriptions").delete().eq("id", sub.id);
    else await db.from("push_subscriptions").update({ failures: sub.failures + 1 }).eq("id", sub.id);
    if (status !== 404 && status !== 410) await logError({ source: "cron", message: `Push ${status ?? ""}: ${(e as Error).message}`.slice(0, 500), meta: { endpoint: new URL(sub.endpoint).host } });
    return false;
  }
}

/**
 * Envoie les notifications en attente sur les téléphones et ordinateurs abonnés.
 * Appelée par le webhook Supabase (immédiat), après l'envoi d'un message, et par la tâche planifiée (rattrapage).
 */
export async function sendPushBatch(limit = 100): Promise<{ sent: number; failed: number; skipped?: string }> {
  if (!hasPush()) return { sent: 0, failed: 0, skipped: "not configured" };
  if (!hasSupabase() || !env.supabaseServiceKey) return { sent: 0, failed: 0, skipped: "no database" };
  setup();
  const db = createServiceClient();
  const { data: rows, error } = await db.rpc("claim_push_batch", { p_limit: limit });
  if (error || !rows?.length) return { sent: 0, failed: 0 };
  const users = [...new Set(rows.map((r: { user_id: string }) => r.user_id))];
  const { data: subs } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, locale, failures").in("user_id", users);
  let sent = 0, failed = 0;
  for (const n of rows as { id: string; user_id: string; kind: NotificationKind; data: Record<string, unknown>; link: string | null; ref_id: string | null; timezone: string }[]) {
    for (const s of (subs ?? []).filter((x) => x.user_id === n.user_id) as Sub[]) {
      const locale: Locale = isLocale(s.locale) ? s.locale : "fr";
      const { title, body } = renderNotification(n, getMessages(locale), locale, n.timezone);
      const ref = n.ref_id ?? n.id;
      const payload: PushPayload = { title, body, url: `/api/notifications/${n.id}/open`, tag: `${n.kind}-${ref}`, lang: locale, dir: locale === "ar" ? "rtl" : "ltr" };
      (await deliver(s, payload, n.kind === "message" || n.kind === "session_hour" || n.kind === "session_cancelled")) ? sent++ : failed++;
    }
  }
  return { sent, failed };
}

/** Notification d'essai vers les appareils d'un utilisateur (bouton « Tester ») */
export async function sendTestPush(userId: string, t: { title: string; body: string }, locale: Locale) {
  if (!hasPush()) return 0;
  setup();
  const { data: subs } = await createServiceClient().from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, locale, failures").eq("user_id", userId);
  let ok = 0;
  for (const s of (subs ?? []) as Sub[]) if (await deliver(s, { ...t, url: `/${locale}/notifications`, tag: "test", lang: locale, dir: locale === "ar" ? "rtl" : "ltr" }, true)) ok++;
  return ok;
}
