"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dispatch } from "@/lib/comm/dispatch";

async function ctx(form: FormData, tab: string) {
  const l = String(form.get("locale") ?? "");
  const locale = isLocale(l) ? l : "fr";
  const back = `/${locale}/admin/communication?onglet=${tab}`;
  const go = (q: string): never => redirect(`${back}&${q}`);
  if (!hasSupabase()) go("demo=1");
  await requireRole(["admin"], locale, back);
  return { locale, go, db: (await createClient())! };
}
const get = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const l10n = (f: FormData, base: string, max: number) => {
  const o: Record<string, string> = {};
  for (const l of ["fr", "ar", "en"]) { const v = get(f, `${base}_${l}`, max); if (v) o[l] = v; }
  return o;
};

/** Crée et envoie un communiqué (fan-out en base par public.send_communique) */
export async function sendCommunique(form: FormData) {
  const { db, go, locale } = await ctx(form, "communiques");
  const subject = l10n(form, "subject", 160), body = l10n(form, "body", 5000);
  const audience = get(form, "audience", 10), group = get(form, "group", 40) || null;
  if (!subject.fr || !body.fr || !["all", "learners", "teachers", "parents", "group"].includes(audience) || (audience === "group" && !group)) go("err=fields");
  const { data, error } = await db.from("communiques").insert({ subject, body, audience, group_id: audience === "group" ? group : null, send_email: form.get("send_email") === "on" }).select("id").single();
  if (error || !data) go("err=save");
  const { data: n, error: e2 } = await db.rpc("send_communique", { p_id: data!.id });
  if (e2) go("err=save");
  revalidatePath(`/${locale}`, "layout");
  go(`sent=${n ?? 0}`);
}

export async function addNotice(form: FormData) {
  const { db, go, locale } = await ctx(form, "board");
  const text = l10n(form, "text", 300);
  const starts = get(form, "starts", 10), ends = get(form, "ends", 10);
  if (!text.fr || !/^\d{4}-\d{2}-\d{2}$/.test(starts) || (ends && !/^\d{4}-\d{2}-\d{2}$/.test(ends))) go("err=fields");
  const { error } = await db.from("notices").insert({ text, starts_at: `${starts}T00:00:00Z`, ends_at: ends ? `${ends}T23:59:59Z` : null, sort_order: Number(get(form, "order", 3)) || 0 });
  if (error) go("err=save");
  revalidatePath(`/${locale}`, "layout");
  go("ok=1");
}

export async function deleteNotice(form: FormData) {
  const { db, go, locale } = await ctx(form, "board");
  const { error } = await db.from("notices").delete().eq("id", get(form, "notice", 40));
  if (error) go("err=save");
  revalidatePath(`/${locale}`, "layout");
  go("ok=1");
}

/** Lance tout de suite le traitement planifié (rappels + file d'e-mails), avec relance des échecs */
export async function runDispatch(form: FormData) {
  const { go } = await ctx(form, "outbox");
  const r = await dispatch({ retryFailed: true });
  go(`ran=${r.sent}-${r.failed}-${r.reminders}`);
}
