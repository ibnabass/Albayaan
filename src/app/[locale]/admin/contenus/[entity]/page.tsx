import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Plus, Search } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate } from "@/lib/l10n";
import { entity, titleOf } from "@/lib/admin/cms";
import { getSources, listRows } from "@/lib/admin/content";
import { Flip } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";

export const dynamic = "force-dynamic";

export default async function EntityList({ params, searchParams }: { params: Promise<{ locale: string; entity: string }>; searchParams: Promise<{ q?: string; f?: string; ok?: string }> }) {
  const { locale, entity: key } = await params;
  const e = entity(key);
  if (!isLocale(locale) || !e) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const c = t.adm.content;
  const [{ rows, demo }, sources] = await Promise.all([listRows(e, sp.f), getSources(locale)]);
  const q = (sp.q ?? "").trim().toLowerCase();
  const list = q ? rows.filter((r) => JSON.stringify([r[e.title], r.slug, r.name]).toLowerCase().includes(q)) : rows;
  const dateCol = ["published_at", "starts_at"].find((k) => e.fields.some((f) => f.name === k));
  const base = `/${locale}/admin/contenus/${e.key}`;

  return (
    <section>
      <Link href={`/${locale}/admin/contenus`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{c.title}</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{c.entities[e.key as keyof typeof c.entities]}</h1>
          <p className="mt-1 text-[.9rem] text-ink-600">{c.count.replace("{n}", String(list.length))}</p></div>
        <div className="flex items-center gap-3">{demo && <SampleNote>{t.site.sample}</SampleNote>}
          <Link href={`${base}/nouveau${sp.f ? `?f=${sp.f}` : ""}`} className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.9rem] font-medium text-parchment"><Plus className="h-4 w-4" />{c.new}</Link></div>
      </div>
      {sp.ok && <p role="status" className="mt-5 flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.9rem] text-emerald"><Check className="h-4 w-4" />{t.adm.accounts.done}</p>}
      <form className="mt-6 flex flex-wrap gap-2">
        <label className="relative min-w-[240px] flex-1"><Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input name="q" defaultValue={sp.q ?? ""} placeholder={c.search} aria-label={c.search} className={`${fieldCls} ps-10`} /></label>
        {e.filter && (
          <select name="f" defaultValue={sp.f ?? ""} aria-label={t.adm.fields.conference_id} className={`${fieldCls} w-auto`}>
            <option value="">{c.filterAll}</option>{(sources.conferences ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>)}
        <button className="rounded-full px-5 py-2.5 text-[.88rem] text-emerald hairline hover:bg-emerald/5">{t.adm.accounts.filter}</button>
      </form>
      <ul className="mt-5 overflow-hidden rounded-[22px] bg-parchment hairline">
        {list.map((r) => (
          <li key={r.id} className="hairline-b last:border-0">
            <Link href={`${base}/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-parchment-100/60">
              <span className="min-w-0 flex-1">
                <span dir="auto" className="block truncate text-[.96rem] text-ink">{titleOf(r, e, locale)}</span>
                <span className="block truncate text-[.76rem] text-ink-400" dir="ltr" style={{ textAlign: "start" }}>{r.slug ?? (r.position ? `#${r.position}` : "")}</span>
              </span>
              {dateCol && r[dateCol] && <span className="hidden text-[.8rem] text-ink-600 sm:block">{formatDate(r[dateCol], locale, { day: "numeric", month: "short", year: "numeric" })}</span>}
              {"is_published" in r && <span className={`rounded-full px-2.5 py-0.5 text-[.72rem] ${r.is_published ? "bg-emerald/10 text-emerald" : "bg-ink/5 text-ink-400"}`}>{r.is_published ? c.published : c.hidden}</span>}
            </Link>
          </li>
        ))}
        {!list.length && <li className="p-10 text-center text-ink-400">{c.empty}</li>}
      </ul>
    </section>
  );
}
