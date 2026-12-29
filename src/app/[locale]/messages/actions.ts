"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendPushBatch } from "@/lib/push/send";

/** Réponse dans une conversation (RLS : membre de la conversation, expéditeur = soi) */
export async function sendMessage(conversationId: string, body: string, locale: string): Promise<{ status: "ok" | "demo" | "empty" | "error" }> {
  const text = body.trim().slice(0, 4000);
  if (!text) return { status: "empty" };
  if (!hasSupabase()) return { status: "demo" };
  const user = await getSessionUser();
  if (!user) return { status: "error" };
  const { error } = await (await createClient())!.from("messages").insert({ conversation_id: conversationId, sender_id: user.id, body: text });
  revalidatePath(`/${isLocale(locale) ? locale : "fr"}/messages`, "layout");
  // Push immédiat vers le téléphone du destinataire, après la réponse (sans faire attendre l'expéditeur)
  if (!error) after(() => sendPushBatch(20).catch(() => undefined));
  return { status: error ? "error" : "ok" };
}

/** Nouvelle conversation : directe, avec tout un groupe, ou avec l'administration (contrôles dans public.start_conversation) */
export async function startConversation(form: FormData) {
  const get = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  const l = get("locale", 2);
  const locale = isLocale(l) ? l : "fr";
  const to = get("to", 60), subject = get("subject", 160), body = get("body", 4000);
  const back = `/${locale}/messages/nouveau?${new URLSearchParams(to ? { to } : {})}`;
  if (!body) redirect(`${back}&err=empty`);
  if (!hasSupabase()) redirect(`/${locale}/messages/sample-conv1?demo=1`);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/connexion?next=/${locale}/messages`);
  const [kind, id] = to.split(":");
  const { data, error } = await (await createClient())!.rpc("start_conversation", {
    p_with: kind === "user" ? id : null, p_group: kind === "group" ? id : null, p_subject: subject || null, p_body: body,
  });
  if (error || !data) redirect(`${back}&err=${/not allowed/.test(error?.message ?? "") ? "notAllowed" : "generic"}`);
  revalidatePath(`/${locale}/messages`, "layout");
  after(() => sendPushBatch(50).catch(() => undefined));
  redirect(`/${locale}/messages/${data}`);
}
