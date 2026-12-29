"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getVideoProvider } from "@/lib/video";
import { addDays, dayOf, generateOccurrences } from "@/lib/scheduling/time";

const CAP = { individual: [1, 1], pair: [1, 2], group: [5, 10] } as const;
const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

/** Contexte commun : langue, garde admin, redirection de retour */
async function ctx(form: FormData) {
  const l = str(form, "locale", 2);
  const locale = isLocale(l) ? l : "fr";
  const back = str(form, "back", 300) || `/${locale}/admin/groupes`;
  const go = (q: string) => redirect(`${back}${back.includes("?") ? "&" : "?"}${q}`);
  if (!hasSupabase()) go("demo=1");
  const user = await getSessionUser();
  if (!user || user.role !== "admin") throw new Error("Forbidden");
  return { locale, go, user: user!, db: (await createClient())! };
}
const done = (locale: string) => { revalidatePath(`/${locale}/admin/groupes`, "layout"); revalidatePath(`/${locale}/admin/agenda`); };

export async function createGroup(form: FormData) {
  const { locale, db, go } = await ctx(form);
  const format = str(form, "format") as keyof typeof CAP;
  if (!(format in CAP)) go("err=1");
  const { data: program } = await db.from("programs").select("id, discipline_id").eq("id", str(form, "program")).maybeSingle();
  if (!program) go("err=1");
  const rank = Number(form.get("level")) || null;
  const { data: level } = rank ? await db.from("levels").select("id").eq("discipline_id", program!.discipline_id).eq("rank", rank).maybeSingle() : { data: null };
  const max = format === "group" ? Math.min(10, Math.max(5, Number(form.get("capacity")) || 10)) : CAP[format][1];
  const { data, error } = await db.from("course_groups").insert({
    name: str(form, "name", 120), program_id: program!.id, discipline_id: program!.discipline_id, level_id: level?.id ?? null, format,
    capacity_min: CAP[format][0], capacity_max: max, teacher_ref: str(form, "teacher") || null,
    timezone: str(form, "timezone", 60) || "Europe/Paris", video_url: str(form, "video", 500) || null, is_open: form.get("open") === "on",
  }).select("id").single();
  if (error || !data) go("err=1");
  done(locale);
  redirect(`/${locale}/admin/groupes/${data!.id}?ok=1`);
}

export async function updateGroup(form: FormData) {
  const { locale, db, go } = await ctx(form);
  const video = str(form, "video", 500);
  if (video && !/^https:\/\//.test(video)) go("err=1");
  await db.from("course_groups").update({
    name: str(form, "name", 120), teacher_ref: str(form, "teacher") || null, video_url: video || null,
    timezone: str(form, "timezone", 60) || "Europe/Paris", is_open: form.get("open") === "on",
  }).eq("id", str(form, "group"));
  done(locale); go("ok=1");
}

export async function addMember(form: FormData) {
  const { locale, db, go } = await ctx(form);
  const groupId = str(form, "group");
  const { data: enr } = await db.from("enrolments").select("id, user_id, status").eq("id", str(form, "enrolment")).maybeSingle();
  if (!enr) go("err=1");
  // Le trigger de capacité refuse l'ajout si le groupe est complet
  const { error } = await createServiceClient().from("group_members").insert({ group_id: groupId, learner_id: enr!.user_id, enrolment_id: enr!.id });
  if (error && error.code !== "23505") go("err=full");
  await db.from("enrolments").update({ group_id: groupId }).eq("id", enr!.id);
  done(locale); go("ok=1");
}

export async function removeMember(form: FormData) {
  const { locale, db, go } = await ctx(form);
  const groupId = str(form, "group"), learner = str(form, "learner");
  await createServiceClient().from("group_members").delete().eq("group_id", groupId).eq("learner_id", learner);
  await db.from("enrolments").update({ group_id: null }).eq("group_id", groupId).eq("user_id", learner);
  done(locale); go("ok=1");
}

export async function addSchedule(form: FormData) {
  const { locale, db, go } = await ctx(form);
  const weekday = Number(form.get("weekday")), duration = Number(form.get("duration"));
  const time = str(form, "time", 5), from = str(form, "from", 10), to = str(form, "to", 10);
  if (!(weekday >= 1 && weekday <= 7) || !/^\d{2}:\d{2}$/.test(time) || !(duration >= 15 && duration <= 240) || !from || !to || to < from) go("err=1");
  const { error } = await db.from("group_schedules").insert({ group_id: str(form, "group"), weekday, start_time: time, duration_min: duration, starts_on: from, ends_on: to });
  if (error) go("err=1");
  done(locale); go("ok=1");
}

export async function deleteSchedule(form: FormData) {
  const { locale, db, go } = await ctx(form);
  await db.from("group_schedules").delete().eq("id", str(form, "schedule"));
  done(locale); go("ok=1");
}

/** Génère les séances des 8 prochaines semaines (idempotent grâce à la contrainte unique groupe + début) */
export async function generateSessions(form: FormData) {
  const { locale, db, go } = await ctx(form);
  const groupId = str(form, "group");
  const [{ data: g }, { data: rules }, { data: closures }] = await Promise.all([
    db.from("course_groups").select("id, name, timezone, video_url").eq("id", groupId).single(),
    db.from("group_schedules").select("*").eq("group_id", groupId),
    db.from("academy_closures").select("starts_on, ends_on"),
  ]);
  if (!g || !rules?.length) go("err=1");
  const today = dayOf(new Date(), g!.timezone);
  const occ = rules!.flatMap((r: any) => generateOccurrences({ ...r, start_time: String(r.start_time).slice(0, 5) }, g!.timezone, closures ?? [], today, addDays(today, 56)).map((o) => ({ ...o, schedule_id: r.id, duration: r.duration_min })));
  const provider = getVideoProvider();
  const rows = [];
  for (const o of occ) {
    // Mode « liens » : lien récurrent du groupe ; mode automatique : une réunion Zoom par séance
    let video: { video_provider: string; video_join_url: string | null; video_meeting_id?: string; video_host_url?: string } = { video_provider: provider.id, video_join_url: g!.video_url };
    if (provider.isAutomatic()) {
      try {
        const m = await provider.createMeeting({ sessionId: `${groupId}-${o.starts_at}`, topic: g!.name, startsAt: new Date(o.starts_at), durationMin: o.duration, timezone: g!.timezone });
        video = { video_provider: m.provider, video_join_url: m.joinUrl, video_meeting_id: m.meetingId, video_host_url: m.hostUrl };
      } catch { /* on garde le lien du groupe */ }
    }
    rows.push({ group_id: groupId, schedule_id: o.schedule_id, starts_at: o.starts_at, ends_at: o.ends_at, ...video });
  }
  const { data: inserted, error } = await db.from("class_sessions").upsert(rows, { onConflict: "group_id,starts_at", ignoreDuplicates: true }).select("id");
  if (error) go("err=1");
  done(locale); go(`generated=${inserted?.length ?? 0}`);
}

export async function cancelSession(form: FormData) {
  const { locale, db, go } = await ctx(form);
  await db.from("class_sessions").update({ status: "cancelled", cancelled_reason: str(form, "reason", 300) || null }).eq("id", str(form, "session")).neq("status", "done");
  done(locale); go("ok=1");
}

export async function addClosure(form: FormData) {
  const { locale, db, go } = await ctx(form);
  const from = str(form, "from", 10), to = str(form, "to", 10), label = str(form, "label", 120);
  if (!from || !to || to < from || label.length < 2) go("err=1");
  await db.from("academy_closures").insert({ starts_on: from, ends_on: to, label: { fr: label, ar: label, en: label } });
  done(locale); go("ok=1");
}

export async function deleteClosure(form: FormData) {
  const { locale, db, go } = await ctx(form);
  await db.from("academy_closures").delete().eq("id", str(form, "closure"));
  done(locale); go("ok=1");
}
