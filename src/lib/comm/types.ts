import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { formatDate, formatTime, pick, type L10n } from "@/lib/l10n";

export type NotificationKind = keyof Messages["comm"]["kinds"];
export type Notification = { id: string; kind: NotificationKind; data: Record<string, unknown>; link: string | null; read_at: string | null; created_at: string };
export type NotificationSettings = { email_messages: boolean; email_courses: boolean; email_reminders: boolean; email_news: boolean; push_messages: boolean; push_courses: boolean; push_reminders: boolean; push_news: boolean };
export const DEFAULT_SETTINGS: NotificationSettings = { email_messages: true, email_courses: true, email_reminders: true, email_news: true, push_messages: true, push_courses: true, push_reminders: true, push_news: true };

export type ConversationKind = "direct" | "group" | "support";
export type ConversationSummary = {
  id: string; kind: ConversationKind; subject: string | null; group_name: string | null; last_message_at: string;
  participants: string | null; last_body: string | null; last_sender: string | null; unread: number; muted: boolean;
};
export type ChatMessage = { id: string; sender_id: string | null; sender: string; body: string; created_at: string };
export type Thread = {
  id: string; kind: ConversationKind; subject: string | null; group_id: string | null; group_name: string | null;
  members: { id: string; name: string; role: string }[]; messages: ChatMessage[];
};
export type Contact = { user_id: string; name: string; role: "learner" | "parent" | "teacher" | "admin"; context: string | null };

/** Titre d'une conversation vu par l'utilisateur */
export function conversationTitle(c: Pick<ConversationSummary, "kind" | "subject" | "group_name" | "participants">, t: Messages) {
  if (c.kind === "support") return c.subject || t.comm.msg.toAdmin;
  if (c.kind === "group") return c.group_name ?? c.subject ?? t.comm.msg.kinds.group;
  return c.participants ?? c.subject ?? t.comm.msg.kinds.direct;
}

/** Remplace {cle} par la valeur ; dates ISO formatées dans la langue et le fuseau de l'utilisateur */
export function fill(template: string, data: Record<string, unknown>, locale: Locale, tz: string) {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = data[k];
    if (v === null || v === undefined) return "";
    if (typeof v === "object") return pick(v as L10n, locale);
    const s = String(v);
    if (/^\d{4}-\d{2}-\d{2}T/.test(s) && ["due", "date", "closes", "opens"].includes(k))
      return `${formatDate(s, locale, { weekday: "long", day: "numeric", month: "long", timeZone: tz })}, ${formatTime(s, locale, tz)}`;
    return s;
  }).replace(/\s+([.,])/g, "$1").trim();
}

export function renderNotification(n: Pick<Notification, "kind" | "data">, t: Messages, locale: Locale, tz: string) {
  const k = t.comm.kinds[n.kind] ?? { title: n.kind, body: "" };
  const data: Record<string, unknown> = { ...n.data };
  if (typeof data.date === "string") data.time = formatTime(data.date, locale, tz);
  if (n.kind === "communique" && data.excerpt && typeof data.excerpt === "object") {
    const full = pick(data.excerpt as L10n, locale);
    data.excerpt = full.length > 220 ? `${full.slice(0, 220)}…` : full;
  }
  const count = Number(data.count ?? 1);
  return {
    title: fill(k.title, data, locale, tz),
    body: n.kind === "message" && count > 1 ? t.comm.center.count.replace("{n}", String(count)) : fill(k.body, data, locale, tz),
  };
}
