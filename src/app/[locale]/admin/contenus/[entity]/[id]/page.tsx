import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, ExternalLink, Info, Save, Trash2 } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { entity, titleOf } from "@/lib/admin/cms";
import { getRow, getSources } from "@/lib/admin/content";
import { Flip } from "@/components/site/Ornaments";
import { EntityFields } from "@/components/admin/EntityForm";
import { ConfirmButton } from "@/components/comm/ConfirmButton";
import { deleteEntity, saveEntity } from "../../actions";

export const dynamic = "force-dynamic";
const PUBLIC: Record<string, string> = { teachers: "/enseignants/", programs: "/formations/", news: "/actualites/", conferences: "/al-minbar/" };

export default async function EntityEdit({ params, searchParams }: {
  params: Promise<{ locale: string; entity: string; id: string }>; searchParams: Promise<{ ok?: string; err?: string; field?: string; demo?: string; f?: string }>;
}) {
  const { locale, entity: key, id } = await params;
  const e = entity(key);
  if (!isLocale(locale) || !e) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const c = t.adm.content;
  const isNew = id === "nouveau";
  const [row, sources] = await Promise.all([isNew ? Promise.resolve(null) : getRow(e, id), getSources(locale)]);
  if (!isNew && !row) notFound();
  const seed = isNew && e.filter && sp.f ? { [e.filter]: sp.f } : null;
  const errText = sp.err ? (c.errors[sp.err as keyof typeof c.errors] ?? c.errors.generic).replace("{field}", t.adm.fields[sp.field as keyof typeof t.adm.fields] ?? sp.field ?? "") : null;

  return (
    <section>
      <Link href={`/${locale}/admin/contenus/${e.key}`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{c.back}</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[.82rem] font-medium text-gold-600">{c.entities[e.key as keyof typeof c.entities]}</p>
          <h1 dir="auto" className="font-display text-[clamp(1.7rem,3vw,2.3rem)] text-ink">{row ? titleOf(row, e, locale) : c.new}</h1>
        </div>
        {row?.slug && PUBLIC[e.key] && <a href={`/${locale}${PUBLIC[e.key]}${row.slug}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.86rem] text-emerald hairline hover:bg-emerald/5"><ExternalLink className="h-4 w-4" />{c.view}</a>}
      </div>
      <div className="mt-5 space-y-3">
        {!hasSupabase() && <p className="flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.9rem] text-gold-600"><Info className="h-4 w-4" />{c.sample}</p>}
        {sp.ok && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.9rem] text-emerald"><Check className="h-4 w-4" />{c.saved}</p>}
        {errText && <p role="alert" className="flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.9rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{errText}</p>}
      </div>
      <form action={saveEntity} className="mt-6 rounded-[24px] bg-parchment p-6 hairline sm:p-8">
        <input type="hidden" name="locale" value={locale} /><input type="hidden" name="entity" value={e.key} /><input type="hidden" name="id" value={isNew ? "" : id} />
        <EntityFields e={e} row={row ?? seed} t={t} locale={locale} sources={sources} />
        <div className="sticky bottom-0 -mx-6 mt-8 flex flex-wrap items-center gap-3 bg-parchment/95 px-6 py-4 backdrop-blur hairline-t sm:-mx-8 sm:px-8">
          <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-medium text-parchment"><Save className="h-4 w-4" />{c.save}</button>
          <Link href={`/${locale}/admin/contenus/${e.key}`} className="rounded-full px-5 py-3 text-[.9rem] text-ink-600 hairline">{c.back}</Link>
        </div>
      </form>
      {!isNew && (
        <form action={deleteEntity} className="mt-4 flex justify-end">
          <input type="hidden" name="locale" value={locale} /><input type="hidden" name="entity" value={e.key} /><input type="hidden" name="id" value={id} />
          <ConfirmButton message={c.confirmDelete} className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[.86rem] text-[#9B3B2E] hairline hover:bg-[#9B3B2E]/5"><Trash2 className="h-4 w-4" />{c.delete}</ConfirmButton>
        </form>
      )}
    </section>
  );
}
