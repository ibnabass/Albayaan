/** Formulaire généré à partir de la description d'une entité (lib/admin/cms.ts). */
import type { Messages } from "@/i18n/messages";
import type { Locale } from "@/i18n/config";
import { env } from "@/lib/env";
import type { Entity, Field } from "@/lib/admin/cms";
import type { Option } from "@/lib/admin/content";
import { fieldCls } from "@/components/scheduling/ui";
import { AdminFileField } from "./AdminFileField";

type Row = Record<string, any>;
const LANGS = ["fr", "ar", "en"] as const;

/** Valeur ISO → "YYYY-MM-DDTHH:mm" en heure de Paris */
function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

export function EntityFields({ e, row, t, locale, sources }: { e: Entity; row: Row | null; t: Messages; locale: Locale; sources: Record<string, Option[]> }) {
  const a = t.adm;
  const label = (f: Field) => <span className="mb-1.5 flex items-baseline justify-between gap-2 text-[.8rem] text-ink-600"><span>{a.fields[f.name as keyof typeof a.fields] ?? f.name}{f.required && <span className="text-gold-600"> *</span>}</span>
    {f.type === "datetime" && <span className="text-[.72rem] text-ink-400">{a.help.datetime}</span>}</span>;
  const optLabel = (f: Field, v: string) =>
    f.name === "formats" ? t.common.formats[v as "group"] : f.name === "levels" || f.name === "level_rank" ? t.common.levels[Number(v) - 1] : a.values[v as keyof typeof a.values] ?? v;
  const opts = (f: Field): Option[] => (f.source ? sources[f.source] ?? [] : (f.options ?? []).map((v) => ({ value: v, label: optLabel(f, v) })));
  const help = (f: Field) => f.help ? <p className="mt-1 text-[.74rem] text-ink-400">{a.help[(f.name in a.help ? f.name : "list") as keyof typeof a.help]}</p>
    : f.type === "l10nList" ? <p className="mt-1 text-[.74rem] text-ink-400">{a.help.list}</p> : null;

  const field = (f: Field) => {
    const v = row?.[f.name];
    switch (f.type) {
      case "slug": return <label className="block">{label(f)}<input name={f.name} defaultValue={v ?? ""} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} className={fieldCls} dir="ltr" /></label>;
      case "text": return <label className="block">{label(f)}<input name={f.name} defaultValue={v ?? ""} required={f.required} maxLength={f.max} className={fieldCls} /></label>;
      case "textAr": return <label className="block">{label(f)}<input name={f.name} defaultValue={v ?? ""} maxLength={f.max} dir="rtl" lang="ar" className={`${fieldCls} font-amiri text-[1.1rem]`} /></label>;
      case "url": return <label className="block">{label(f)}<input name={f.name} type="url" pattern="https://.*" defaultValue={v ?? ""} className={fieldCls} dir="ltr" /></label>;
      case "number": return <label className="block">{label(f)}<input name={f.name} type="number" defaultValue={v === null || v === undefined ? "" : f.name === "correct_index" ? Number(v) + 1 : v} required={f.required} className={fieldCls} dir="ltr" />{help(f)}</label>;
      case "datetime": return <label className="block">{label(f)}<input name={f.name} type="datetime-local" defaultValue={toLocalInput(v)} required={f.required} className={fieldCls} dir="ltr" /></label>;
      case "bool": return <label className="flex items-center gap-2 pt-6 text-[.9rem] text-ink"><input name={f.name} type="checkbox" defaultChecked={row ? Boolean(v) : f.name === "is_published"} className="h-4 w-4 accent-emerald" />{a.fields[f.name as keyof typeof a.fields]}</label>;
      case "select": return (
        <label className="block">{label(f)}
          <select name={f.name} defaultValue={v === null || v === undefined ? "" : String(v)} required={f.required} className={fieldCls}>
            {(f.nullable || !row) && <option value="">—</option>}
            {opts(f).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select></label>);
      case "multi": {
        const sel = new Set(((v as unknown[]) ?? []).map(String));
        return (
          <fieldset><legend className="mb-1.5 text-[.8rem] text-ink-600">{a.fields[f.name as keyof typeof a.fields]}</legend>
            <div className="flex flex-wrap gap-1.5">{opts(f).map((o) => (
              <label key={o.value} className="cursor-pointer rounded-full px-3 py-1.5 text-[.82rem] text-ink-600 hairline has-[:checked]:border-transparent has-[:checked]:bg-emerald has-[:checked]:text-parchment">
                <input type="checkbox" name={f.name} value={o.value} defaultChecked={sel.has(o.value)} className="sr-only" />{o.label}</label>))}</div>
          </fieldset>);
      }
      case "l10n": case "l10nText": case "l10nList": case "l10nParas": {
        const multiline = f.type !== "l10n";
        const val = (l: string) => {
          if (f.type === "l10nList") return ((v as Record<string, string>[]) ?? []).map((o) => o[l] ?? "").join("\n");
          if (f.type === "l10nParas") return ((v as Record<string, string[]>)?.[l] ?? []).join("\n\n");
          return (v as Record<string, string>)?.[l] ?? "";
        };
        return (
          <fieldset><legend className="mb-1.5 text-[.8rem] text-ink-600">{a.fields[f.name as keyof typeof a.fields]}{f.required && <span className="text-gold-600"> *</span>}</legend>
            <div className={`grid gap-2 ${f.type === "l10n" ? "sm:grid-cols-3" : "lg:grid-cols-3"}`}>
              {LANGS.map((l) => {
                const common = { name: `${f.name}__${l}`, defaultValue: val(l), required: f.required && l === "fr" && f.type !== "l10nList", dir: l === "ar" ? "rtl" : "ltr", lang: l, "aria-label": `${a.fields[f.name as keyof typeof a.fields]} — ${a.langs[l]}` } as const;
                return (
                  <div key={l}>
                    <span className="mb-1 block text-[.7rem] font-semibold uppercase tracking-wider text-gold-600">{a.langs[l]}</span>
                    {multiline
                      ? <textarea {...common} rows={f.type === "l10nParas" ? 10 : f.type === "l10nList" ? 5 : 4} className={`${fieldCls} ${l === "ar" ? "font-amiri text-[1.05rem]" : ""}`} />
                      : <input {...common} maxLength={f.max} className={`${fieldCls} ${l === "ar" ? "font-amiri text-[1.05rem]" : ""}`} />}
                  </div>);
              })}
            </div>{help(f)}
          </fieldset>);
      }
      case "file": {
        const url = v && f.bucket === "media" && env.supabaseUrl ? `${env.supabaseUrl}/storage/v1/object/public/media/${v}` : null;
        return (
          <div>{label(f)}
            {v && <p className="mb-2 flex items-center gap-3 text-[.8rem] text-ink-600">
              {url && /\.(jpe?g|png|webp|avif)$/i.test(String(v)) && <img src={url} alt="" className="h-12 w-12 rounded-lg object-cover hairline" />}
              <span className="min-w-0 flex-1 truncate" dir="ltr">{a.content.current} : {String(v)}</span>
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" name={`${f.name}__remove`} className="h-3.5 w-3.5 accent-[#9B3B2E]" />{a.content.removeFile}</label></p>}
            <AdminFileField name={f.name} bucket={f.bucket!} folder={e.key} accept={f.accept} t={t.teach.upload} />
          </div>);
      }
    }
  };

  return (
    <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
      {e.fields.map((f) => <div key={f.name} className={f.wide || f.type === "multi" ? "md:col-span-2" : ""}>{field(f)}</div>)}
      {e.relation === "program_teachers" && (
        <fieldset className="md:col-span-2"><legend className="mb-1.5 text-[.8rem] text-ink-600">{a.content.teachersRel}</legend>
          <div className="flex flex-wrap gap-1.5">{(sources.teachers ?? []).map((o) => (
            <label key={o.value} className="cursor-pointer rounded-full px-3 py-1.5 text-[.82rem] text-ink-600 hairline has-[:checked]:border-transparent has-[:checked]:bg-emerald has-[:checked]:text-parchment">
              <input type="checkbox" name="teacher_ids" value={o.value} defaultChecked={((row?.teacher_ids as string[]) ?? []).includes(o.value)} className="sr-only" />{o.label}</label>))}</div>
        </fieldset>)}
    </div>
  );
}
