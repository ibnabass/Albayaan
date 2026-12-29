import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Plus, UserRound } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getPrograms, getTeachers } from "@/lib/content/queries";
import { getGroups } from "@/lib/scheduling/queries";
import { pick } from "@/lib/l10n";
import { Flip, Seats } from "@/components/site/Ornaments";
import { FilterLink, SampleNote } from "@/components/ui";
import { teacherName } from "@/components/teachers/TeacherCard";
import { Flash, SeatsBar, TIMEZONES, fieldCls } from "@/components/scheduling/ui";
import { createGroup } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminGroups({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ format?: string; ok?: string; err?: string; demo?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const g = t.adminGroups;
  const [{ list, demo }, programs, teachers] = await Promise.all([getGroups(), getPrograms(), getTeachers()]);
  const fmt = (["individual", "pair", "group"] as const).find((f) => f === sp.format);
  const groups = fmt ? list.filter((x) => x.format === fmt) : list;

  return (
    <section>
      <Flash sp={sp} t={t} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{g.title}</h1><p className="mt-1 max-w-2xl text-ink-600">{g.lead}</p></div>
        {demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <FilterLink href={`/${locale}/admin/groupes`} active={!fmt}>{t.common.all}</FilterLink>
        {(["individual", "pair", "group"] as const).map((f) => <FilterLink key={f} href={`/${locale}/admin/groupes?format=${f}`} active={fmt === f}>{t.common.formats[f]} <span dir="ltr" className="opacity-70">{t.common.ratio[f]}</span></FilterLink>)}
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {groups.length === 0 && <p className="rounded-[22px] bg-parchment-100 p-10 text-center text-ink-400 md:col-span-2 xl:col-span-3">{g.none}</p>}
        {groups.map((x) => (
          <Link key={x.id} href={`/${locale}/admin/groupes/${x.id}`} className="group arch-card relative flex flex-col overflow-hidden bg-parchment px-6 pb-6 pt-12 transition-all hairline hover:-translate-y-0.5 hover:shadow-leaf">
            <span className="arch-frame group-hover:!border-gold/60" />
            <div className="relative flex items-center justify-between gap-3 text-emerald">
              <Seats format={x.format} />
              <span className={`rounded-full px-2.5 py-0.5 text-[.72rem] font-semibold ${x.is_open ? "bg-emerald/10 text-emerald" : "bg-ink/[.06] text-ink-400"}`}>{x.is_open ? g.open.split(" ")[0] : "—"}</span>
            </div>
            <h2 className="relative mt-4 font-display text-[1.25rem] leading-snug text-ink">{x.name}</h2>
            <p className="relative mt-1 text-[.84rem] text-ink-400">{pick(programs.find((p) => p.slug === x.program_slug)?.title, locale)}{x.level_rank ? ` · ${t.common.levels[x.level_rank - 1]}` : ""}</p>
            <p className="relative mt-3 flex items-center gap-2 text-[.86rem] text-ink-600"><UserRound className="h-4 w-4 text-gold-600" />{x.teacher_name ?? g.noTeacher}</p>
            <p className="relative mt-1.5 text-[.82rem] text-ink-600">{x.schedules.map((s) => `${t.sched.weekdaysShort[s.weekday - 1]} ${s.start_time}`).join(" · ") || "—"} <span className="text-ink-400" dir="ltr">({x.timezone})</span></p>
            <div className="relative mt-auto pt-5"><SeatsBar used={x.members.length} max={x.capacity_max} t={t} /></div>
            <span className="relative mt-4 inline-flex items-center gap-1.5 text-[.86rem] font-medium text-emerald">{t.programsPage.discover}<ArrowRight className={`h-4 w-4 ${Flip}`} /></span>
          </Link>
        ))}
      </div>

      <details className="group mt-10 overflow-hidden rounded-[24px] bg-parchment hairline" open={!list.length}>
        <summary className="flex cursor-pointer list-none items-center gap-3 px-6 py-5 font-display text-[1.25rem] text-ink [&::-webkit-details-marker]:hidden">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald text-gold-300"><Plus className="h-4 w-4 transition-transform group-open:rotate-45" /></span>{g.new}
        </summary>
        <form action={createGroup} className="grid gap-4 px-6 pb-6 sm:grid-cols-2 lg:grid-cols-3">
          <input type="hidden" name="locale" value={locale} />
          <label className="sm:col-span-2 lg:col-span-1"><span className="mb-1.5 block text-[.8rem] text-ink-400">{g.name}</span><input name="name" required minLength={3} maxLength={120} className={fieldCls} /></label>
          <label><span className="mb-1.5 block text-[.8rem] text-ink-400">{g.program}</span>
            <select name="program" required className={fieldCls}>{programs.map((p) => <option key={p.id} value={p.id}>{pick(p.title, locale)}</option>)}</select></label>
          <label><span className="mb-1.5 block text-[.8rem] text-ink-400">{g.level}</span>
            <select name="level" className={fieldCls}>{t.common.levels.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}</select></label>
          <label><span className="mb-1.5 block text-[.8rem] text-ink-400">{g.format}</span>
            <select name="format" className={fieldCls}>{(["group", "pair", "individual"] as const).map((f) => <option key={f} value={f}>{t.common.formats[f]} ({t.common.ratio[f]})</option>)}</select></label>
          <label><span className="mb-1.5 block text-[.8rem] text-ink-400">{g.capacity} (5–10)</span><input name="capacity" type="number" min={5} max={10} defaultValue={10} className={fieldCls} dir="ltr" /></label>
          <label><span className="mb-1.5 block text-[.8rem] text-ink-400">{g.teacher}</span>
            <select name="teacher" className={fieldCls}><option value="">{g.noTeacher}</option>{teachers.map((tc) => <option key={tc.id} value={tc.id}>{teacherName(tc, locale)}</option>)}</select></label>
          <label><span className="mb-1.5 block text-[.8rem] text-ink-400">{g.timezone}</span>
            <select name="timezone" className={fieldCls} dir="ltr">{TIMEZONES.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label className="sm:col-span-2"><span className="mb-1.5 block text-[.8rem] text-ink-400">{g.video}</span><input name="video" type="url" placeholder="https://zoom.us/j/…" className={fieldCls} dir="ltr" /><span className="mt-1 block text-[.74rem] text-ink-400">{g.videoHint}</span></label>
          <label className="flex items-center gap-2 text-[.9rem] text-ink"><input name="open" type="checkbox" defaultChecked className="h-4 w-4 accent-emerald" />{g.open}</label>
          <div className="sm:col-span-2 lg:col-span-3"><button className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-medium text-parchment shadow-leaf hover:bg-emerald-700"><Plus className="h-4 w-4" />{g.create}</button></div>
        </form>
      </details>
    </section>
  );
}
