"use server";
import { isLocale } from "@/i18n/config";
import { env, hasSupabase } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/ratelimit";

export type ContactState = { status: "idle" | "ok" | "error" | "demo" | "limited"; fields?: Record<string, string> };

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function sendContact(_prev: ContactState, form: FormData): Promise<ContactState> {
  const fields = {
    name: String(form.get("name") ?? "").trim(),
    email: String(form.get("email") ?? "").trim(),
    subject: String(form.get("subject") ?? "").trim().slice(0, 80),
    message: String(form.get("message") ?? "").trim(),
  };
  const locale = String(form.get("locale") ?? "fr");
  // Pot de miel anti-robots : champ invisible qui doit rester vide
  if (String(form.get("website") ?? "")) return { status: "ok" };
  if (fields.name.length < 2 || fields.name.length > 120 || !EMAIL.test(fields.email) || fields.message.length < 10 || fields.message.length > 5000) {
    return { status: "error", fields };
  }

  // 5 messages / 10 min / IP, partagé entre toutes les instances
  if (!(await rateLimit("contact"))) return { status: "limited", fields };

  if (!hasSupabase() || !env.supabaseServiceKey) return { status: "demo" };
  const { error } = await createServiceClient().from("contact_messages").insert({ ...fields, locale: isLocale(locale) ? locale : "fr" });
  return error ? { status: "error", fields } : { status: "ok" };
}
