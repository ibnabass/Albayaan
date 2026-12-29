import { notFound } from "next/navigation";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getClosures, getSessions } from "@/lib/scheduling/queries";
import { addDays, dayOf, mondayOf, zonedToUtc } from "@/lib/scheduling/time";
import { formatDate, pick } from "@/lib/l10n";
import { SampleNote } from "@/components/ui";
import { WeekAgenda, WeekNav } from "@/components/scheduling/WeekAgenda";
import { Flash, fieldCls } from "@/components/scheduling/ui";
import { addClosure, deleteClosure } from "../groupes/actions";

export const dynamic = "force-dynamic";
const TZ = "Europe/Paris";

export default async function AdminAgenda({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ semaine?: string; ok?: string; err?: string; demo?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const a = t.adminGroups.agenda, d = t.adminGroups.detail;
  const monday = mondayOf(/^\d{4}-\d{2}-\d{2}$/.test(sp.semaine ?? "") ? sp.semaine! : dayOf(new Date(), TZ));
  const [{ list, demo }, closures] = await Promise.all([
    getSessions({ from: zonedToUtc(monday, "00:00", TZ).toISOString(), to: zonedToUtc(addDays(monday, 7), "00:00", TZ).toISOString() }),
    getClosures(),
  ]);
  const base = `/${locale}/admin/agenda`;

  return (
    <section>
      <Flash sp={sp} t={t} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{a.title}</h1><p className="mt-1 text-ink-600">{a.lead}</p></div>
        {demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <div className="mt-8"><WeekNav base={base} monday={monday} locale={locale} t={t} tz={TZ} /></div>
      <WeekAgenda monday={monday} sessions={list} locale={locale} t={t} tz={TZ} hrefFor={(s) => `/${locale}/enseignant/seances/${s.id}`} />

      <section className="mt-10 rounded-[22px] bg-parchment p-6 hairline">
        <h2 className="flex items-center gap-2 font-display text-[1.3rem] text-ink"><CalendarOff className="h-5 w-5 text-gold-600" />{t.sched.closures}</h2>
        <ul className="mt-3">
          {closures.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2.5 hairline-b last:border-0">
              <span className="flex-1"><span className="block text-ink">{pick(c.label, locale)}</span>
                <span className="text-[.8rem] text-ink-400">{formatDate(`${c.starts_on}T12:00:00Z`, locale)} → {formatDate(`${c.ends_on}T12:00:00Z`, locale)}</span></span>
              <form action={deleteClosure}><input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={base} /><input type="hidden" name="closure" value={c.id} />
                <button aria-label={d.delete} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:text-[#9B3B2E]"><Trash2 className="h-4 w-4" /></button></form>
            </li>
          ))}
        </ul>
        <form action={addClosure} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
          <input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={base} />
          <label><span className="mb-1 block text-[.76rem] text-ink-400">{a.closureFrom}</span><input name="from" type="date" required className={fieldCls} dir="ltr" /></label>
          <label><span className="mb-1 block text-[.76rem] text-ink-400">{a.closureTo}</span><input name="to" type="date" required className={fieldCls} dir="ltr" /></label>
          <label><span className="mb-1 block text-[.76rem] text-ink-400">{a.closureLabel}</span><input name="label" required minLength={2} maxLength={120} className={fieldCls} /></label>
          <button className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.88rem] font-medium text-parchment"><Plus className="h-4 w-4" />{a.addClosure}</button>
        </form>
      </section>
    </section>
  );
}
