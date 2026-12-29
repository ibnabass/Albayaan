import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { L10n } from "@/lib/l10n";

export type Communique = { id: string; subject: L10n; body: L10n; audience: "all" | "learners" | "teachers" | "parents" | "group"; group_id: string | null; send_email: boolean; sent_at: string | null; recipients_count: number | null; created_at: string };
export type BoardNotice = { id: string; text: L10n; starts_at: string; ends_at: string | null; sort_order: number };
export type OutboxStats = { pending: number; sent7: number; failed: number; errors: { to_email: string; kind: string; last_error: string | null; created_at: string }[] };

const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const SAMPLE_COMMUNIQUES: Communique[] = [
  { id: "c1", subject: { fr: "Fermeture pour les vacances de fin d'année", ar: "عطلة نهاية السنة", en: "End-of-year closure" }, body: { fr: "L'académie sera fermée du 28 décembre au 2 janvier. Les cours reprennent le lundi 4 janvier.", ar: "", en: "" }, audience: "all", group_id: null, send_email: true, sent_at: ago(5), recipients_count: 184, created_at: ago(5) },
  { id: "c2", subject: { fr: "Nouveau créneau de Tajwid le samedi matin", ar: "", en: "" }, body: { fr: "Un groupe collectif de Tajwid niveau 1 ouvre le samedi à 10 h.", ar: "", en: "" }, audience: "learners", group_id: null, send_email: true, sent_at: ago(19), recipients_count: 142, created_at: ago(19) },
  { id: "c3", subject: { fr: "Réunion pédagogique de janvier", ar: "", en: "" }, body: { fr: "Réunion des enseignants le 9 janvier à 19 h en visio.", ar: "", en: "" }, audience: "teachers", group_id: null, send_email: false, sent_at: ago(2), recipients_count: 9, created_at: ago(2) },
];
const SAMPLE_BOARD: BoardNotice[] = [
  { id: "b1", text: { fr: "Inscriptions ouvertes pour la session de janvier : test de positionnement gratuit.", ar: "التسجيلات مفتوحة لدورة يناير: اختبار تحديد المستوى مجاني.", en: "Enrolment open for the January session: free placement test." }, starts_at: ago(10), ends_at: null, sort_order: 0 },
  { id: "b2", text: { fr: "Al-Minbar du mois : « La patience dans le Coran », samedi à 20 h.", ar: "منبر الشهر: «الصبر في القرآن»، السبت على الساعة 20:00.", en: "This month's Al-Minbar: “Patience in the Qur'an”, Saturday at 8 pm." }, starts_at: ago(3), ends_at: ago(-6), sort_order: 1 },
  { id: "b3", text: { fr: "L'académie est fermée du 28 décembre au 2 janvier.", ar: "الأكاديمية مغلقة من 28 ديسمبر إلى 2 يناير.", en: "The academy is closed from 28 December to 2 January." }, starts_at: ago(-5), ends_at: ago(-15), sort_order: 2 },
];

export async function getCommuniques(): Promise<{ list: Communique[]; demo: boolean }> {
  const s = await createClient();
  if (!s) return { list: SAMPLE_COMMUNIQUES, demo: true };
  const { data } = await s.from("communiques").select("id, subject, body, audience, group_id, send_email, sent_at, recipients_count, created_at").order("created_at", { ascending: false }).limit(100);
  return { list: (data ?? []) as Communique[], demo: false };
}

export async function getBoard(): Promise<BoardNotice[]> {
  const s = await createClient();
  if (!s) return SAMPLE_BOARD;
  const { data } = await s.from("notices").select("id, text, starts_at, ends_at, sort_order").order("sort_order").order("starts_at", { ascending: false });
  return (data ?? []) as BoardNotice[];
}

export async function getOutboxStats(): Promise<OutboxStats> {
  const s = await createClient();
  if (!s) return { pending: 3, sent7: 412, failed: 1, errors: [{ to_email: "a…@exemple.org", kind: "session_day", last_error: "Resend 422: invalid recipient", created_at: ago(1) }] };
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const [p, sent, f, errs] = await Promise.all([
    s.from("email_outbox").select("id", { count: "exact", head: true }).is("sent_at", null).lt("attempts", 5),
    s.from("email_outbox").select("id", { count: "exact", head: true }).gte("sent_at", since),
    s.from("email_outbox").select("id", { count: "exact", head: true }).is("sent_at", null).gte("attempts", 5),
    s.from("email_outbox").select("to_email, kind, last_error, created_at").is("sent_at", null).not("last_error", "is", null).order("created_at", { ascending: false }).limit(5),
  ]);
  return { pending: p.count ?? 0, sent7: sent.count ?? 0, failed: f.count ?? 0, errors: (errs.data ?? []) as OutboxStats["errors"] };
}
