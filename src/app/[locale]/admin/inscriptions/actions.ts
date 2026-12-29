"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { env, hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";

/** Validation / refus d'une inscription par l'administration */
export async function decideEnrolment(form: FormData) {
  const l = String(form.get("locale") ?? "fr");
  const locale = isLocale(l) ? l : "fr";
  const id = String(form.get("id") ?? "");
  const decision = String(form.get("decision") ?? "");
  const back = (q: string) => redirect(`/${locale}/admin/inscriptions?id=${encodeURIComponent(id)}&${q}`);

  if (!hasSupabase()) back("demo=1");
  const user = await getSessionUser();
  if (!user || user.role !== "admin") throw new Error("Forbidden");

  const level = Number(form.get("level"));
  const groupId = String(form.get("group") ?? "") || null;
  const note = String(form.get("note") ?? "").trim().slice(0, 1000) || null;
  const supabase = (await createClient())!;

  const { data: enr } = await supabase.from("enrolments").select("id, status, user_id").eq("id", id).single();
  if (!enr) back("err=notfound");

  if (decision === "validate") {
    if (enr!.status !== "awaiting_validation") back("err=notpaid");
    if (!Number.isInteger(level) || level < 1 || level > 4) back("err=level");
    if (groupId) {
      // Le trigger enforce_group_capacity refuse l'ajout si le groupe est complet
      const { error } = await createServiceClient().from("group_members").insert({ group_id: groupId, learner_id: enr!.user_id });
      if (error && error.code !== "23505") back("err=group");
    }
    await supabase.from("enrolments").update({
      status: "active", confirmed_level: level, group_id: groupId, admin_note: note, validated_by: user!.id, validated_at: new Date().toISOString(),
    }).eq("id", id);
  } else if (decision === "reject") {
    await supabase.from("enrolments").update({ status: "rejected", admin_note: note, validated_by: user!.id, validated_at: new Date().toISOString() }).eq("id", id);
  }
  revalidatePath(`/${locale}/admin`);
  revalidatePath(`/${locale}/admin/inscriptions`);
  back("ok=1");
}

/** Messages de contact : changer le statut */
export async function setMessageStatus(form: FormData) {
  const l = String(form.get("locale") ?? "fr");
  const locale = isLocale(l) ? l : "fr";
  const status = String(form.get("status"));
  if (!hasSupabase() || !env.supabaseServiceKey) redirect(`/${locale}/admin/messages`);
  const user = await getSessionUser();
  if (!user || user.role !== "admin") throw new Error("Forbidden");
  if (!["new", "answered", "archived", "spam"].includes(status)) return;
  await (await createClient())!.from("contact_messages").update({ status }).eq("id", String(form.get("id")));
  revalidatePath(`/${locale}/admin/messages`);
}
