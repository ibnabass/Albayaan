import "server-only";
/** Traitement planifié : rappels automatiques puis envoi de la file d'e-mails. Utilise la clé de service (serveur uniquement). */
import { isLocale } from "@/i18n/config";
import { hasEmail } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { renderEmail, sendEmail } from "./email";
import type { NotificationKind } from "./types";

export async function dispatch(opts: { retryFailed?: boolean } = {}) {
  const db = createServiceClient();
  const { data: reminders, error: remErr } = await db.rpc("queue_reminders");
  if (opts.retryFailed) await db.from("email_outbox").update({ attempts: 0 }).is("sent_at", null).gte("attempts", 5);
  if (!hasEmail()) return { reminders: reminders ?? 0, reminderError: remErr?.message ?? null, sent: 0, failed: 0, pending: true };

  const { data: rows } = await db.from("email_outbox").select("id, user_id, to_email, locale, kind, data, link, attempts")
    .is("sent_at", null).lt("attempts", 5).lte("scheduled_for", new Date().toISOString()).order("scheduled_for").limit(100);
  const ids = [...new Set((rows ?? []).map((r) => r.user_id).filter(Boolean))] as string[];
  const { data: profiles } = ids.length ? await db.from("profiles").select("id, timezone").in("id", ids) : { data: [] };
  const tzOf = (u: string | null) => profiles?.find((p) => p.id === u)?.timezone ?? "Europe/Paris";

  let sent = 0, failed = 0;
  for (const r of rows ?? []) {
    try {
      const locale = isLocale(r.locale) ? r.locale : "fr";
      await sendEmail(r.to_email, renderEmail(r.kind as NotificationKind, r.data ?? {}, r.link, locale, tzOf(r.user_id)));
      await db.from("email_outbox").update({ sent_at: new Date().toISOString(), last_error: null }).eq("id", r.id);
      sent++;
    } catch (e) {
      await db.from("email_outbox").update({ attempts: r.attempts + 1, last_error: String(e).slice(0, 300),
        scheduled_for: new Date(Date.now() + 5 * 60000 * 2 ** r.attempts).toISOString() }).eq("id", r.id);   // nouvel essai différé
      failed++;
    }
  }
  return { reminders: reminders ?? 0, reminderError: remErr?.message ?? null, sent, failed, pending: false };
}
