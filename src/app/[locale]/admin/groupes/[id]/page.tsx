import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarPlus, Plus, Trash2, UserMinus, Video, XCircle } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getPrograms, getTeachers } from "@/lib/content/queries";
import { getAssignableEnrolments, getAttendance, getGroup, getSessions } from "@/lib/scheduling/queries";
import { attendanceRate } from "@/lib/scheduling/types";
import { addDays, dayOf } from "@/lib/scheduling/time";
import { formatDate, formatTime, pick } from "@/lib/l10n";
import { Flip, Seats } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { teacherName } from "@/components/teachers/TeacherCard";
import { Flash, SeatsBar, TIMEZONES, fieldCls } from "@/components/scheduling/ui";
import { addMember, addSchedule, cancelSession, deleteSchedule, generateSessions, removeMember, updateGroup } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminGroup({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ ok?: string; err?: string; demo?: string; generated?: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const g = t.adminGroups, d = g.detail;
  const { group, demo } = await getGroup(id);
  if (!group) notFound();
  const now = new Date();
  const [programs, teachers, assignable, past, upcoming] = await Promise.all([
    getPrograms(), getTeachers(), getAssignableEnrolments(group),
    getSessions({ groupId: id, from: new Date(now.getTime() - 56 * 864e5).toISOString(), to: now.toISOString() }),
    getSessions({ groupId: id, from: now.toISOString(), to: new Date(now.getTime() + 56 * 864e5).toISOString() }),
  ]);
  const att = await getAttendance(past.list.map((s) => s.id));
  const back = `/${locale}/admin/groupes/${id}`;
  const today = dayOf(now, group.timezone);
  const hidden = (<><input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={back} /><input type="hidden" name="group" value={id} /></>);
  const full = group.members.length >= group.capacity_max;

  return (
    <section>
      <Link href={`/${locale}/admin/groupes`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{d.back}</Link>
      <div className="mt-6"><Flash sp={sp} t={t} /></div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-emerald"><Seats format={group.format} /><span className="text-[.85rem] text-gold-600">{t.common.formats[group.format]} · <span dir="ltr">{t.common.ratio[group.format]}</span></span></p>
          <h1 className="mt-2 font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{group.name}</h1>
          <p className="mt-1 text-ink-600">{pick(programs.find((p) => p.slug === group.program_slug)?.title, locale)}{group.level_rank ? ` · ${t.common.levels[group.level_rank - 1]}` : ""} · {group.teacher_name ?? g.noTeacher}</p>
        </div>
        {demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <div className="space-y-6">
          {/* Apprenants */}
          <section className="rounded-[22px] bg-parchment p-6 hairline">
            <div className="flex items-center justify-between gap-3"><h2 className="font-display text-[1.3rem] text-ink">{g.members}</h2><div className="w-40"><SeatsBar used={group.members.length} max={group.capacity_max} t={t} /></div></div>
            <ul className="mt-4">
              {group.members.map((m) => {
                const rate = attendanceRate(att.filter((a) => a.learner_id === m.learner_id));
                return (
                  <li key={m.learner_id} className="flex items-center gap-3 py-2.5 hairline-b last:border-0">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald/[.08] font-display text-emerald">{m.name.slice(0, 1)}</span>
                    <span className="flex-1 text-ink">{m.name}</span>
                    {rate !== null && <span className={`text-[.8rem] ${rate >= 80 ? "text-emerald" : "text-gold-600"}`}>{t.sched.rate} <span dir="ltr">{rate} %</span></span>}
                    <form action={removeMember}>{hidden}<input type="hidden" name="learner" value={m.learner_id} />
                      <button aria-label={`${d.remove} — ${m.name}`} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-[#9B3B2E]/10 hover:text-[#9B3B2E]"><UserMinus className="h-4 w-4" /></button></form>
                  </li>
                );
              })}
            </ul>
            {!full && (
              assignable.length ? (
                <form action={addMember} className="mt-4 flex flex-wrap gap-2">{hidden}
                  <select name="enrolment" aria-label={d.addMember} className={`${fieldCls} flex-1`}>{assignable.map((e) => <option key={e.id} value={e.id}>{e.learner_name} · {t.mySpace.status[e.status as "active"]}</option>)}</select>
                  <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.88rem] font-medium text-parchment"><Plus className="h-4 w-4" />{d.add}</button>
                </form>
              ) : <p className="mt-4 text-[.84rem] text-ink-400">{d.noAssignable}</p>
            )}
          </section>

          {/* Séances à venir */}
          <section className="rounded-[22px] bg-parchment p-6 hairline">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-[1.3rem] text-ink">{d.upcoming}</h2>
              <form action={generateSessions}>{hidden}<button className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[.88rem] font-semibold text-ink hover:bg-gold-300"><CalendarPlus className="h-4 w-4" />{d.generate}</button></form>
            </div>
            <p className="mt-2 text-[.8rem] text-ink-400">{d.generateHint}</p>
            <ul className="mt-4 max-h-[460px] overflow-y-auto">
              {upcoming.list.map((s) => (
                <li key={s.id} className={`grid grid-cols-[1fr_auto] items-center gap-3 py-2.5 hairline-b last:border-0 ${s.status === "cancelled" ? "opacity-50" : ""}`}>
                  <span>
                    <span className="block text-[.9rem] text-ink">{formatDate(s.starts_at, locale, { weekday: "long", day: "numeric", month: "long", timeZone: group.timezone })} · <span dir="ltr">{formatTime(s.starts_at, locale, group.timezone)}</span></span>
                    <span className="text-[.78rem] text-ink-400">{s.status === "cancelled" ? `${t.sched.cancelled}${s.cancelled_reason ? ` — ${s.cancelled_reason}` : ""}` : s.topic ?? ""}</span>
                  </span>
                  {s.status !== "cancelled" && (
                    <form action={cancelSession} className="flex items-center gap-1.5">{hidden}<input type="hidden" name="session" value={s.id} />
                      <input name="reason" placeholder={d.reason} aria-label={d.reason} className="hidden w-32 rounded-lg bg-parchment-100 px-2 py-1 text-[16px] hairline sm:block sm:text-[.78rem]" />
                      <button aria-label={d.cancel} title={d.cancel} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-[#9B3B2E]/10 hover:text-[#9B3B2E]"><XCircle className="h-4 w-4" /></button>
                    </form>
                  )}
                </li>
              ))}
              {!upcoming.list.length && <li className="py-6 text-center text-[.88rem] text-ink-400">{t.sched.noSession}</li>}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          {/* Créneaux */}
          <section className="rounded-[22px] bg-parchment p-6 hairline">
            <h2 className="font-display text-[1.3rem] text-ink">{g.schedules}</h2>
            <ul className="mt-3">
              {group.schedules.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2.5 hairline-b last:border-0">
                  <span className="arch-sm grid h-10 w-9 place-items-center bg-emerald text-[.72rem] font-semibold text-gold-300">{t.sched.weekdaysShort[s.weekday - 1]}</span>
                  <span className="flex-1"><span className="block text-ink" dir="ltr" style={{ textAlign: "start" }}>{s.start_time} · {s.duration_min} {t.sched.minutes}</span>
                    <span className="text-[.76rem] text-ink-400">{formatDate(`${s.starts_on}T12:00:00Z`, locale, { day: "numeric", month: "short" })} → {formatDate(`${s.ends_on}T12:00:00Z`, locale, { day: "numeric", month: "short", year: "numeric" })}</span></span>
                  <form action={deleteSchedule}>{hidden}<input type="hidden" name="schedule" value={s.id} /><button aria-label={d.delete} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:text-[#9B3B2E]"><Trash2 className="h-4 w-4" /></button></form>
                </li>
              ))}
            </ul>
            <form action={addSchedule} className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-parchment-100/70 p-4">{hidden}
              <label><span className="mb-1 block text-[.76rem] text-ink-400">{d.weekday}</span><select name="weekday" className={fieldCls}>{t.sched.weekdays.map((w, i) => <option key={w} value={i + 1}>{w}</option>)}</select></label>
              <label><span className="mb-1 block text-[.76rem] text-ink-400">{d.time}</span><input name="time" type="time" defaultValue="18:30" required className={fieldCls} dir="ltr" /></label>
              <label><span className="mb-1 block text-[.76rem] text-ink-400">{d.duration}</span><input name="duration" type="number" min={15} max={240} step={15} defaultValue={60} className={fieldCls} dir="ltr" /></label>
              <span />
              <label><span className="mb-1 block text-[.76rem] text-ink-400">{d.from}</span><input name="from" type="date" defaultValue={today} required className={fieldCls} dir="ltr" /></label>
              <label><span className="mb-1 block text-[.76rem] text-ink-400">{d.to}</span><input name="to" type="date" defaultValue={addDays(today, 180)} required className={fieldCls} dir="ltr" /></label>
              <button className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.88rem] font-medium text-parchment"><Plus className="h-4 w-4" />{d.addSlot}</button>
            </form>
          </section>

          {/* Réglages */}
          <section className="rounded-[22px] bg-parchment p-6 hairline">
            <h2 className="font-display text-[1.3rem] text-ink">{d.settings}</h2>
            <form action={updateGroup} className="mt-4 space-y-3">{hidden}
              <label className="block"><span className="mb-1 block text-[.76rem] text-ink-400">{g.name}</span><input name="name" defaultValue={group.name} required className={fieldCls} /></label>
              <label className="block"><span className="mb-1 block text-[.76rem] text-ink-400">{g.teacher}</span>
                <select name="teacher" defaultValue={teachers.find((x) => x.slug === group.teacher_slug)?.id ?? ""} className={fieldCls}><option value="">{g.noTeacher}</option>{teachers.map((tc) => <option key={tc.id} value={tc.id}>{teacherName(tc, locale)}</option>)}</select></label>
              <label className="block"><span className="mb-1 block text-[.76rem] text-ink-400">{g.timezone}</span>
                <select name="timezone" defaultValue={group.timezone} className={fieldCls} dir="ltr">{[...new Set([group.timezone, ...TIMEZONES])].map((z) => <option key={z}>{z}</option>)}</select></label>
              <label className="block"><span className="mb-1 flex items-center gap-1.5 text-[.76rem] text-ink-400"><Video className="h-3.5 w-3.5" />{g.video}</span><input name="video" type="url" defaultValue={group.video_url ?? ""} className={fieldCls} dir="ltr" /></label>
              <label className="flex items-center gap-2 text-[.88rem] text-ink"><input name="open" type="checkbox" defaultChecked={group.is_open} className="h-4 w-4 accent-emerald" />{g.open}</label>
              <button className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[.88rem] font-medium text-emerald hairline hover:bg-emerald/5">{d.update}</button>
            </form>
          </section>
        </div>
      </div>
    </section>
  );
}
