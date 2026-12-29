import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate, pick } from "@/lib/l10n";
import { getStats } from "@/lib/admin/stats";
import { getDisciplines } from "@/lib/content/queries";
import { SampleNote } from "@/components/ui";
import { Columns, HBars, Meter } from "@/components/admin/Charts";

export const dynamic = "force-dynamic";
const PERIODS = [6, 12, 24];

export default async function Statistics({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ mois?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const months = PERIODS.includes(Number(sp.mois)) ? Number(sp.mois) : 12;
  const t = getMessages(locale);
  const st = t.adm.stats;
  const [{ stats: s, demo }, disciplines] = await Promise.all([getStats(months), getDisciplines()]);
  const nf = new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : locale);
  const eur = (c: number) => new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(c / 100);
  const monthLabel = (m: string) => new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { month: "short", timeZone: "UTC" }).format(new Date(`${m}-15T00:00:00Z`));
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);
  const statusLabel = (k: string) => (t.mySpace.status as Record<string, string>)[k] ?? k;

  const kpis = [
    [nf.format(s.totals.learners_active), st.kpi.learners, `${nf.format(s.totals.teachers)} ${st.kpi.teachers.toLowerCase()} · ${nf.format(s.totals.groups)} ${st.kpi.groups.toLowerCase()}`],
    [eur(s.revenue.succeeded_cents), st.kpi.revenue, `${eur(s.revenue.pending_cents)} ${st.kpi.pending}`],
    [s.attendance.rate === null ? "—" : `${Math.round(s.attendance.rate)} %`, st.kpi.attendance, `${nf.format(s.totals.sessions_done_30d)} ${st.kpi.sessions.toLowerCase()} · ${nf.format(s.totals.sessions_cancelled_30d)} ${st.kpi.cancelled}`],
    [nf.format(s.totals.certificates), st.kpi.certificates, `${nf.format(s.totals.minbar_registrations)} · ${st.kpi.minbar}`],
  ] as const;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{st.title}</h1><p className="mt-1 text-ink-600">{st.lead}</p></div>
        <div className="flex flex-wrap items-center gap-3">
          {demo && <SampleNote>{t.site.sample}</SampleNote>}
          <nav aria-label={st.period} className="inline-flex rounded-full bg-parchment-100 p-1 hairline">
            {PERIODS.map((p) => <Link key={p} href={`?mois=${p}`} aria-current={p === months ? "page" : undefined}
              className={`rounded-full px-3.5 py-1.5 text-[.82rem] ${p === months ? "bg-emerald text-parchment" : "text-ink-600 hover:text-emerald"}`}>{st.months.replace("{n}", String(p))}</Link>)}
          </nav>
        </div>
      </div>

      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(([v, l, sub], i) => (
          <div key={l} className={`rounded-[22px] p-5 ${i === 0 ? "bg-emerald text-parchment" : "bg-parchment hairline"}`}>
            <dt className={`text-[.84rem] ${i === 0 ? "text-parchment/80" : "text-ink-600"}`}>{l}</dt>
            <dd className={`mt-3 font-display text-[2.2rem] leading-none ${i === 0 ? "text-gold-300" : "text-ink"}`} dir="ltr" style={{ textAlign: "start" }}>{v}</dd>
            <dd className={`mt-2 text-[.78rem] ${i === 0 ? "text-parchment/70" : "text-ink-400"}`}>{sub}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <article className="rounded-[22px] bg-parchment p-6 hairline">
          <h2 className="font-display text-[1.2rem] text-ink">{st.charts.enrolments}</h2>
          <div className="mt-4"><Columns title={st.charts.enrolments} data={s.months.map((m) => ({ label: monthLabel(m.month), value: m.enrolments, display: nf.format(m.enrolments) }))} /></div>
        </article>
        <article className="rounded-[22px] bg-parchment p-6 hairline">
          <h2 className="font-display text-[1.2rem] text-ink">{st.charts.revenue}</h2>
          <div className="mt-4"><Columns title={st.charts.revenue} data={s.months.map((m) => ({ label: monthLabel(m.month), value: m.revenue_cents, display: eur(m.revenue_cents) }))} /></div>
        </article>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <article className="space-y-6 rounded-[22px] bg-parchment p-6 hairline">
          <Meter label={st.kpi.attendance} value={s.attendance.rate} sub={`${nf.format(s.attendance.present + s.attendance.late)} / ${nf.format(s.attendance.present + s.attendance.late + s.attendance.absent + s.attendance.excused)}`} />
          <Meter label={st.kpi.passRate} value={pct(s.exams.passed, s.exams.graded)} sub={`${nf.format(s.exams.passed)} / ${nf.format(s.exams.graded)} · ${t.exams.teacher.average} ${s.exams.avg_percent ?? "—"} %`} />
          <Meter label={st.kpi.homework} value={pct(s.homework.submitted, s.homework.expected)} sub={`${nf.format(s.homework.submitted)} / ${nf.format(s.homework.expected)}`} />
        </article>
        <article className="rounded-[22px] bg-parchment p-6 hairline">
          <h2 className="mb-4 font-display text-[1.2rem] text-ink">{st.charts.discipline}</h2>
          <HBars title={st.charts.discipline} data={Object.entries(s.enrolments_by_discipline).map(([k, v]) => ({ label: pick(disciplines.find((d) => d.id === k)?.name, locale) || k, value: v, display: nf.format(v) }))} />
          <h2 className="mb-4 mt-7 font-display text-[1.2rem] text-ink">{st.charts.format}</h2>
          <HBars title={st.charts.format} data={(["individual", "pair", "group"] as const).map((k) => ({ label: t.common.formats[k], value: s.enrolments_by_format[k] ?? 0, display: nf.format(s.enrolments_by_format[k] ?? 0) }))} />
        </article>
        <article className="rounded-[22px] bg-parchment p-6 hairline">
          <h2 className="mb-4 font-display text-[1.2rem] text-ink">{st.charts.fill}</h2>
          <HBars title={st.charts.fill} data={s.fill.map((f) => ({ label: `${t.common.formats[f.format as "group"]} · ${f.groups}`, value: f.capacity ? f.members / f.capacity : 0, display: `${nf.format(f.members)} / ${nf.format(f.capacity)}` }))} />
          <h2 className="mb-4 mt-7 font-display text-[1.2rem] text-ink">{st.charts.status}</h2>
          <HBars title={st.charts.status} data={Object.entries(s.enrolments_by_status).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: statusLabel(k), value: v, display: nf.format(v) }))} />
        </article>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <article className="overflow-hidden rounded-[22px] bg-parchment hairline">
          <h2 className="px-6 pt-6 font-display text-[1.2rem] text-ink">{st.charts.minbar}</h2>
          <table className="mt-3 w-full text-[.86rem]">
            <thead className="text-[.74rem] text-ink-400"><tr><th className="px-6 py-2 text-start font-medium">{st.cols.conference}</th><th className="px-3 py-2 text-end font-medium">{st.cols.registrations}</th><th className="px-6 py-2 text-end font-medium">{st.cols.responses}</th></tr></thead>
            <tbody>{s.minbar.map((m, i) => (
              <tr key={i} className="hairline-t"><td className="px-6 py-2.5"><span className="block text-ink">{pick(m.title, locale)}</span><span className="text-[.74rem] text-ink-400">{formatDate(m.starts_at, locale)}</span></td>
                <td className="px-3 text-end tabular-nums" dir="ltr">{nf.format(m.registrations)}</td><td className="px-6 text-end tabular-nums" dir="ltr">{nf.format(m.responses)}</td></tr>))}
              {!s.minbar.length && <tr><td colSpan={3} className="px-6 py-6 text-center text-ink-400">{st.none}</td></tr>}</tbody>
          </table>
        </article>
        <article className="overflow-hidden rounded-[22px] bg-parchment hairline">
          <h2 className="px-6 pt-6 font-display text-[1.2rem] text-ink">{st.charts.teachers}</h2>
          <table className="mt-3 w-full text-[.86rem]">
            <thead className="text-[.74rem] text-ink-400"><tr><th className="px-6 py-2 text-start font-medium">{st.cols.teacher}</th><th className="px-3 py-2 text-end font-medium">{st.cols.groups}</th><th className="px-3 py-2 text-end font-medium">{st.cols.learners}</th><th className="px-6 py-2 text-end font-medium">{st.cols.sessions}</th></tr></thead>
            <tbody>{s.teachers.map((x) => (
              <tr key={x.name} className="hairline-t"><td className="px-6 py-2.5 text-ink">{x.name}</td><td className="px-3 text-end tabular-nums" dir="ltr">{x.groups}</td><td className="px-3 text-end tabular-nums" dir="ltr">{x.learners}</td><td className="px-6 text-end tabular-nums" dir="ltr">{x.sessions_30d}</td></tr>))}
              {!s.teachers.length && <tr><td colSpan={4} className="px-6 py-6 text-center text-ink-400">{st.none}</td></tr>}</tbody>
          </table>
        </article>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-[22px] bg-parchment-100/60 p-5 hairline">
        <span className="me-2 text-[.88rem] text-ink-600">{st.export}</span>
        {(["enrolments", "payments", "attendance", "accounts"] as const).map((k) => (
          <a key={k} href={`/api/admin/export/${k}?locale=${locale}&mois=${months}`} className="inline-flex items-center gap-1.5 rounded-full bg-parchment px-4 py-2 text-[.84rem] text-emerald hairline hover:bg-emerald/5"><Download className="h-4 w-4" />{st.exports[k]}</a>
        ))}
      </div>
    </section>
  );
}
