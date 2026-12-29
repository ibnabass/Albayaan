"use server";
/** Enregistrement générique des contenus publics : seuls les champs déclarés dans lib/admin/cms.ts sont écrits. */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/config";
import { hasSupabase } from "@/lib/env";
import { requireRole } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { zonedToUtc } from "@/lib/scheduling/time";
import { entity, type Field } from "@/lib/admin/cms";
import { getSources } from "@/lib/admin/content";

const LANGS = ["fr", "ar", "en"] as const;
const s = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);

class Invalid extends Error { constructor(public code: string, public field?: string) { super(code); } }

async function parse(field: Field, f: FormData, sources: Record<string, { value: string }[]>, existing: Record<string, unknown> | null) {
  const n = field.name, max = field.max ?? 500;
  const allowed = field.source ? sources[field.source].map((o) => o.value) : field.options ?? [];
  const conv = (v: string) => (field.numeric ? Number(v) : v);
  switch (field.type) {
    case "slug": { const v = s(f, n, 80).toLowerCase(); if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) throw new Invalid("slug"); return v; }
    case "text": case "textAr": { const v = s(f, n, max); if (!v && field.required) throw new Invalid("required", n); return v || null; }
    case "url": { const v = s(f, n, 500); if (v && !/^https:\/\/\S+$/.test(v)) throw new Invalid("required", n); return v || null; }
    case "number": {
      const raw = s(f, n, 12); if (!raw) { if (field.required) throw new Invalid("required", n); return n === "sort_order" ? 0 : null; }
      const v = Math.round(Number(raw)); if (!Number.isFinite(v)) throw new Invalid("required", n);
      return n === "correct_index" ? v - 1 : v;                     // saisi à partir de 1, stocké à partir de 0
    }
    case "bool": return f.get(n) === "on";
    case "datetime": {
      const v = s(f, n, 16); if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) { if (field.required) throw new Invalid("required", n); return null; }
      return zonedToUtc(v.slice(0, 10), v.slice(11), "Europe/Paris").toISOString();
    }
    case "select": {
      const v = s(f, n, 80); if (!v) { if (field.required) throw new Invalid("required", n); return null; }
      if (!allowed.includes(v)) throw new Invalid("required", n); return conv(v);
    }
    case "multi": return f.getAll(n).map(String).filter((v) => allowed.includes(v)).map(conv);
    case "l10n": case "l10nText": {
      const o: Record<string, string> = {};
      for (const l of LANGS) { const v = s(f, `${n}__${l}`, max); if (v) o[l] = v; }
      if (field.required && !o.fr) throw new Invalid("required", n);
      return Object.keys(o).length ? o : field.required ? o : null;
    }
    case "l10nList": {
      const cols = LANGS.map((l) => s(f, `${n}__${l}`, max * 30).split("\n").map((x) => x.trim()).slice(0, 30));
      const len = Math.max(...cols.map((c) => c.filter(Boolean).length ? c.length : 0));
      const out = [];
      for (let i = 0; i < len; i++) {
        const o: Record<string, string> = {};
        LANGS.forEach((l, k) => { const v = (cols[k][i] ?? "").slice(0, max); if (v) o[l] = v; });
        if (Object.keys(o).length) out.push(o);
      }
      return out;
    }
    case "l10nParas": {
      const o: Record<string, string[]> = {};
      for (const l of LANGS) { const paras = s(f, `${n}__${l}`, max).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean); if (paras.length) o[l] = paras; }
      if (field.required && !o.fr) throw new Invalid("required", n);
      return o;
    }
    case "file": {
      if (f.get(`${n}__remove`) === "on") return null;
      const v = s(f, n, 300);
      if (!v) return existing?.[n] ?? null;
      const ent = entity(String(f.get("entity")))!;
      if (!v.startsWith(`${ent.key}/`)) throw new Invalid("file");
      const i = v.lastIndexOf("/");
      const { data } = await createServiceClient().storage.from(field.bucket!).list(v.slice(0, i), { search: v.slice(i + 1), limit: 1 });
      if (!data?.some((x) => x.name === v.slice(i + 1))) throw new Invalid("file");
      return v;
    }
  }
}

export async function saveEntity(form: FormData) {
  const l = s(form, "locale", 2);
  const locale = isLocale(l) ? l : "fr";
  const e = entity(s(form, "entity", 30));
  if (!e) redirect(`/${locale}/admin/contenus`);
  const id = s(form, "id", 60);
  const back = `/${locale}/admin/contenus/${e!.key}/${id || "nouveau"}`;
  if (!hasSupabase()) redirect(`${back}?demo=1`);
  const user = await requireRole(["admin"], locale, back);
  const db = (await createClient())!;
  const [sources, existing] = await Promise.all([
    getSources(locale),
    id ? db.from(e!.table).select("*").eq("id", id).maybeSingle().then((r) => r.data as Record<string, unknown> | null) : Promise.resolve(null),
  ]);

  const row: Record<string, unknown> = {};
  try {
    for (const field of e!.fields) row[field.name] = await parse(field, form, sources, existing);
  } catch (err) {
    const x = err as Invalid;
    redirect(`${back}?err=${x.code ?? "generic"}${x.field ? `&field=${x.field}` : ""}`);
  }

  const { data, error } = id
    ? await db.from(e!.table).update(row).eq("id", id).select("id").single()
    : await db.from(e!.table).insert(row).select("id").single();
  if (error || !data) redirect(`${back}?err=${error?.code === "23505" ? "duplicate" : "generic"}`);

  if (e!.relation === "program_teachers") {
    const teacherIds = form.getAll("teacher_ids").map(String).filter((v) => sources.teachers.some((o) => o.value === v));
    await db.from("program_teachers").delete().eq("program_id", data!.id);
    if (teacherIds.length) await db.from("program_teachers").insert(teacherIds.map((t) => ({ program_id: data!.id, teacher_id: t })));
  }
  await db.from("admin_audit").insert({ actor_id: user.id, action: "content_save", target_type: e!.table, target_id: data!.id, details: { slug: row.slug ?? null } });
  revalidatePath(`/${locale}`, "layout"); revalidatePath("/", "layout");
  redirect(`/${locale}/admin/contenus/${e!.key}/${data!.id}?ok=1`);
}

export async function deleteEntity(form: FormData) {
  const l = s(form, "locale", 2);
  const locale = isLocale(l) ? l : "fr";
  const e = entity(s(form, "entity", 30));
  if (!e) redirect(`/${locale}/admin/contenus`);
  const id = s(form, "id", 60);
  if (!hasSupabase()) redirect(`/${locale}/admin/contenus/${e!.key}/${id}?demo=1`);
  const user = await requireRole(["admin"], locale, `/${locale}/admin/contenus/${e!.key}`);
  const db = (await createClient())!;
  const { error } = await db.from(e!.table).delete().eq("id", id);
  if (error) redirect(`/${locale}/admin/contenus/${e!.key}/${id}?err=generic`);
  await db.from("admin_audit").insert({ actor_id: user.id, action: "content_delete", target_type: e!.table, target_id: id });
  revalidatePath(`/${locale}`, "layout"); revalidatePath("/", "layout");
  redirect(`/${locale}/admin/contenus/${e!.key}?ok=1`);
}
