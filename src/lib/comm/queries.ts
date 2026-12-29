import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import * as S from "./sample";
import { DEFAULT_SETTINGS, type Contact, type ConversationSummary, type Notification, type NotificationSettings, type Thread } from "./types";

export const getNotifications = cache(async (limit = 100): Promise<Notification[]> => {
  const s = await createClient();
  if (!s) return S.SAMPLE_NOTIFICATIONS.slice(0, limit);
  const { data } = await s.from("notifications").select("id, kind, data, link, read_at, created_at").order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as Notification[];
});

/** Compteurs de l'en-tête (notifications non lues, conversations avec messages non lus) */
export const getUnreadCounts = cache(async (): Promise<{ notifications: number; messages: number }> => {
  const s = await createClient();
  if (!s) return { notifications: S.SAMPLE_NOTIFICATIONS.filter((n) => !n.read_at).length, messages: S.SAMPLE_CONVERSATIONS.filter((c) => c.unread).length };
  const [{ count }, { data: convs }] = await Promise.all([
    s.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null).neq("kind", "message"),
    s.rpc("my_conversations"),
  ]);
  return { notifications: count ?? 0, messages: ((convs ?? []) as ConversationSummary[]).filter((c) => c.unread > 0).length };
});

export async function getSettings(userId: string | null): Promise<NotificationSettings> {
  const s = await createClient();
  if (!s || !userId) return DEFAULT_SETTINGS;
  const { data } = await s.from("notification_settings").select("email_messages, email_courses, email_reminders, email_news, push_messages, push_courses, push_reminders, push_news").eq("user_id", userId).maybeSingle();
  return { ...DEFAULT_SETTINGS, ...((data as Partial<NotificationSettings> | null) ?? {}) };
}

export async function getConversations(): Promise<ConversationSummary[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_CONVERSATIONS;
  const { data } = await s.rpc("my_conversations");
  return (data ?? []) as ConversationSummary[];
}

/** Fil d'une conversation (marque comme lu) */
export async function getThread(id: string): Promise<Thread | null> {
  const s = await createClient();
  if (!s) return S.SAMPLE_THREADS.find((t) => t.id === id) ?? null;
  const { data, error } = await s.rpc("conversation_thread", { p_conversation: id });
  return error ? null : (data as Thread);
}

export async function getContacts(): Promise<Contact[]> {
  const s = await createClient();
  if (!s) return S.SAMPLE_CONTACTS;
  const { data } = await s.rpc("my_contacts");
  return (data ?? []) as Contact[];
}
