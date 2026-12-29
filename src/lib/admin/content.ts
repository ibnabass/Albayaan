import "server-only";
/** Lecture des contenus pour l'éditeur d'administration (base, ou fichiers d'exemple en mode démo). */
import { createClient } from "@/lib/supabase/server";
import teachersJson from "@/content/sample/teachers.json";
import programsJson from "@/content/sample/programs.json";
import newsJson from "@/content/sample/news.json";
import minbarJson from "@/content/sample/minbar.json";
import libraryJson from "@/content/sample/library.json";
import { getDisciplines } from "@/lib/content/queries";
import type { Entity } from "./cms";

type Row = Record<string, any>;

function sampleRows(e: Entity): Row[] {
  const pub = (r: Row) => ({ is_published: true, ...r, id: r.slug });
  switch (e.key) {
    case "teachers": return (teachersJson as Row[]).map(pub);
    case "programs": return (programsJson as Row[]).map(({ teachers, ...p }) => ({ ...pub(p), teacher_ids: teachers ?? [] }));
    case "news": return (newsJson.posts as Row[]).map(pub);
    case "speakers": return (minbarJson.speakers as Row[]).map(({ teacher, ...s }) => ({ ...pub(s), teacher_id: teacher ?? null }));
    case "conferences": return (minbarJson.conferences as Row[]).map(({ speaker, quiz: _q, ...c }) => ({ ...pub(c), speaker_id: speaker ?? null }));
    case "questions": {
      const c = (minbarJson.conferences as Row[])[0];
      return (minbarJson.defaultQuestions as Row[]).map((q, i) => ({ ...q, id: `q-${i}`, conference_id: c.slug, position: i + 1, options: q.options ?? [], correct_index: null }));
    }
    case "library": return (libraryJson as Row[]).map(pub);
  }
  return [];
}

export async function listRows(e: Entity, filter?: string): Promise<{ rows: Row[]; demo: boolean }> {
  const s = await createClient();
  if (!s) {
    const rows = sampleRows(e).filter((r) => !e.filter || !filter || r[e.filter] === filter);
    rows.sort((a, b) => (e.order.ascending ? 1 : -1) * String(a[e.order.column] ?? "").localeCompare(String(b[e.order.column] ?? ""), undefined, { numeric: true }));
    return { rows, demo: true };
  }
  let q = s.from(e.table).select("*").order(e.order.column, { ascending: e.order.ascending }).limit(500);
  if (e.filter && filter) q = q.eq(e.filter, filter);
  const { data } = await q;
  return { rows: (data ?? []) as Row[], demo: false };
}

export async function getRow(e: Entity, id: string): Promise<Row | null> {
  const s = await createClient();
  if (!s) return sampleRows(e).find((r) => r.id === id) ?? null;
  const { data } = await s.from(e.table).select("*").eq("id", id).maybeSingle();
  if (data && e.relation === "program_teachers") {
    const { data: rel } = await s.from("program_teachers").select("teacher_id").eq("program_id", id);
    (data as Row).teacher_ids = (rel ?? []).map((r) => r.teacher_id);
  }
  return (data as Row) ?? null;
}

export type Option = { value: string; label: string };

/** Listes de choix dynamiques (disciplines, fiches enseignants, conférenciers, conférences) */
export async function getSources(locale: string): Promise<Record<string, Option[]>> {
  const s = await createClient();
  const pickL = (v: any) => (v && typeof v === "object" ? v[locale] || v.fr : String(v ?? ""));
  const disciplines = (await getDisciplines()).map((d) => ({ value: d.id, label: pickL(d.name) }));
  if (!s) return {
    disciplines,
    teachers: (teachersJson as Row[]).map((t) => ({ value: t.slug, label: t.name })),
    speakers: (minbarJson.speakers as Row[]).map((t) => ({ value: t.slug, label: t.name })),
    conferences: (minbarJson.conferences as Row[]).map((c) => ({ value: c.slug, label: pickL(c.title) })),
  };
  const [t, sp, c] = await Promise.all([
    s.from("teachers").select("id, name").order("name"),
    s.from("minbar_speakers").select("id, name").order("name"),
    s.from("minbar_conferences").select("id, title, starts_at").order("starts_at", { ascending: false }).limit(200),
  ]);
  return {
    disciplines,
    teachers: (t.data ?? []).map((x) => ({ value: x.id, label: x.name })),
    speakers: (sp.data ?? []).map((x) => ({ value: x.id, label: x.name })),
    conferences: (c.data ?? []).map((x) => ({ value: x.id, label: `${pickL(x.title)} · ${String(x.starts_at).slice(0, 10)}` })),
  };
}
