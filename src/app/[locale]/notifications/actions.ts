"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function loc(form: FormData) { const l = String(form.get("locale") ?? ""); return isLocale(l) ? l : "fr"; }

export async function markAllRead(form: FormData) {
  const locale = loc(form);
  if (!hasSupabase()) redirect(`/${locale}/notifications?demo=1`);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/notifications`);
  await (await createClient())!.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user!.id).is("read_at", null);
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}/notifications`);
}

export async function saveSettings(form: FormData) {
  const locale = loc(form);
  if (!hasSupabase()) redirect(`/${locale}/notifications?demo=1#preferences`);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/notifications`);
  const on = (k: string) => form.get(k) === "on";
  const { error } = await (await createClient())!.from("notification_settings").upsert({
    user_id: user!.id, email_messages: on("email_messages"), email_courses: on("email_courses"), email_reminders: on("email_reminders"), email_news: on("email_news"),
    push_messages: on("push_messages"), push_courses: on("push_courses"), push_reminders: on("push_reminders"), push_news: on("push_news"), updated_at: new Date().toISOString(),
  });
  redirect(`/${locale}/notifications?${error ? "err=1" : "saved=1"}#preferences`);
}
