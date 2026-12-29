import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Check, ChevronDown, Mail, Phone, X } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getPrograms } from "@/lib/content/queries";
import { getEnrolments, getOpenGroups } from "@/lib/enrolment/queries";
import { STATUS_TONE, type EnrolmentStatus } from "@/lib/enrolment/types";
import { formatDate, pick } from "@/lib/l10n";
import { FilterLink, SampleNote } from "@/components/ui";
import { Seats } from "@/components/site/Ornaments";
import { decideEnrolment } from "./actions";

export const dynamic = "force-dynamic";
const STATUSES: EnrolmentStatus[] = ["awaiting_validation", "pending_payment", "active", "rejected"];
const field = "w-full appearance-none rounded-xl bg-parchment px-4 py-3 text-[16px] outline-none hairline focus:border-emerald sm:text-[.92rem]";

export default async function AdminEnrolments({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ statut?: string; id?: string; ok?: string; err?: string; demo?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const a = t.admin.enrolments;
  const status = STATUSES.find((s) => s === sp.statut);
  const [{ list, demo }, programs] = await Promise.all([getEnrolments(status), getPrograms()]);
  const selected = list.find((e) => e.id === sp.id) ?? (sp.id ? (await getEnrolments()).list.find((e) => e.id === sp.id) : undefined);
  const groups = selected ? await getOpenGroups(selected.discipline_id, selected.format) : [];
  const program = selected && programs.find((p) => p.slug === selected.program_slug);
  const url = (q: Record<string, string | undefined>) => {
    const s = new URLSearchParams(Object.entries({ statut: status, ...q }).filter(([, v]) => v) as [string, string][]).toString();
    return `/${locale}/admin/inscriptions${s ? `?${s}` : ""}`;
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{a.title}</h1>
          <p className="mt-1 max-w-2xl text-ink-600">{a.lead}</p>
        </div>
        {demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <FilterLink href={`/${locale}/admin/inscriptions`} active={!status}>{a.all}</FilterLink>
        {STATUSES.map((s) => <FilterLink key={s} href={`/${locale}/admin/inscriptions?statut=${s}`} active={status === s}>{t.mySpace.status[s]}</FilterLink>)}
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[.9fr_1.1fr]">
        {/* Liste */}
        <ul className="overflow-hidden rounded-[22px] bg-parchment hairline">
          {list.length === 0 && <li className="p-10 text-center text-ink-400">{a.empty}</li>}
          {list.map((e) => (
            <li key={e.id}>
              <Link href={url({ id: e.id })} scroll={false} aria-current={selected?.id === e.id ? "true" : undefined}
                className={`grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-5 py-4 transition-colors hairline-b last:border-0 ${selected?.id === e.id ? "bg-emerald/[.06]" : "hover:bg-parchment-100"}`}>
                <span className="font-medium text-ink">{e.learner_name}</span>
                <span className={`h-fit rounded-full px-2.5 py-0.5 text-[.72rem] font-semibold ${STATUS_TONE[e.status]}`}>{t.mySpace.status[e.status]}</span>
                <span className="text-[.82rem] text-ink-400">{pick(programs.find((p) => p.slug === e.program_slug)?.title, locale)} · {t.common.formats[e.format]}</span>
                <span className="text-[.76rem] text-ink-400">{formatDate(e.created_at, locale, { day: "numeric", month: "short" })}</span>
              </Link>
            </li>
          ))}
        </ul>

        {/* Détail */}
        <div className="lg:sticky lg:top-24">
          {!selected ? (
            <p className="rounded-[22px] bg-parchment-100 p-10 text-center text-ink-400">{a.select}</p>
          ) : (
            <article className="relative overflow-hidden rounded-[24px] bg-parchment p-6 shadow-leaf hairline sm:p-7">
              <span className="frame-gold" />
              <div className="relative">
                {sp.ok && <p className="mb-4 flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-2.5 text-[.88rem] text-emerald"><Check className="h-4 w-4" />{a.done}</p>}
                {sp.demo && <p className="mb-4 rounded-xl bg-gold/10 px-4 py-2.5 text-[.88rem] text-gold-600">{a.demo}</p>}
                {sp.err && <p role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-2.5 text-[.88rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{sp.err === "notpaid" ? a.notPaid : t.enrol.errors.generic}</p>}

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[1.6rem] text-ink">{selected.learner_name}</h2>
                    <p className="text-[.84rem] text-ink-400">{a.created} {formatDate(selected.created_at, locale)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[.78rem] font-semibold ${STATUS_TONE[selected.status]}`}>{t.mySpace.status[selected.status]}</span>
                </div>

                <dl className="mt-5 grid gap-px overflow-hidden rounded-2xl bg-gold/25 text-[.88rem] sm:grid-cols-2">
                  <div className="bg-parchment p-4 sm:col-span-2">
                    <dt className="text-[.76rem] text-ink-400">{a.contact}</dt>
                    <dd className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                      <a href={`mailto:${selected.contact_email}`} className="inline-flex items-center gap-1.5 text-emerald hover:underline" dir="ltr"><Mail className="h-3.5 w-3.5" />{selected.contact_email}</a>
                      {selected.contact_phone && <span className="inline-flex items-center gap-1.5 text-ink" dir="ltr"><Phone className="h-3.5 w-3.5 text-gold-600" />{selected.contact_phone}</span>}
                    </dd>
                  </div>
                  <div className="bg-parchment p-4"><dt className="text-[.76rem] text-ink-400">{a.program}</dt><dd className="mt-1 text-ink">{pick(program?.title, locale)}</dd></div>
                  <div className="bg-parchment p-4"><dt className="text-[.76rem] text-ink-400">{t.enrol.format.formatTitle}</dt><dd className="mt-1 flex items-center gap-2 text-emerald"><Seats format={selected.format} /><span className="text-ink">{t.common.formats[selected.format]}</span></dd></div>
                  <div className="bg-parchment p-4"><dt className="text-[.76rem] text-ink-400">{a.requested}</dt><dd className="mt-1 text-ink">{t.common.levels[selected.requested_level - 1]}</dd></div>
                  <div className="bg-parchment p-4"><dt className="text-[.76rem] text-ink-400">{a.recommended}</dt>
                    <dd className="mt-1 text-ink">{selected.placement ? <>{t.common.levels[selected.placement.recommended - 1]} <span className="text-ink-400" dir="ltr">({selected.placement.score}/{selected.placement.max})</span></> : <span className="text-ink-400">{a.noTest}</span>}</dd></div>
                  <div className="bg-parchment p-4"><dt className="text-[.76rem] text-ink-400">{a.slots}</dt><dd className="mt-1 text-ink">{selected.preferred_slots.map((s) => t.enrol.format.slots[s]).join(" · ") || "—"} <span className="text-[.78rem] text-ink-400" dir="ltr">({selected.timezone})</span></dd></div>
                  <div className="bg-parchment p-4"><dt className="text-[.76rem] text-ink-400">{a.payment}</dt>
                    <dd className="mt-1 text-ink">{selected.payment_method === "stripe" ? t.enrol.plan.stripe : t.enrol.plan.bank} · {selected.payment_status ? (a.paymentStatus as Record<string, string>)[selected.payment_status] ?? selected.payment_status : "—"}
                      {selected.payment_reference && <span className="ms-1 font-mono text-[.8rem] text-ink-400" dir="ltr">{selected.payment_reference}</span>}</dd></div>
                  {selected.notes && <div className="bg-parchment p-4 sm:col-span-2"><dt className="text-[.76rem] text-ink-400">{a.notes}</dt><dd className="mt-1 text-ink">{selected.notes}</dd></div>}
                </dl>

                {selected.placement && (
                  <ul className="mt-4 grid grid-cols-4 gap-2 text-[.74rem]">
                    {[1, 2, 3, 4].map((l) => {
                      const [ok, tot] = selected.placement!.by_level[String(l)] ?? [0, 0];
                      return (
                        <li key={l}>
                          <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-gold/20"><span className="block h-full bg-emerald" style={{ width: `${tot ? (ok / tot) * 100 : 0}%` }} /></span>
                          <span className="text-ink-400">{t.common.levels[l - 1]} <span dir="ltr">{ok}/{tot}</span></span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {selected.status === "awaiting_validation" || selected.status === "pending_payment" ? (
                  <form action={decideEnrolment} className="mt-6 space-y-4 pt-5 hairline-t">
                    <input type="hidden" name="id" value={selected.id} />
                    <input type="hidden" name="locale" value={locale} />
                    {selected.status === "pending_payment" && <p className="flex items-start gap-2 rounded-xl bg-gold/10 p-3 text-[.86rem] text-gold-600"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{a.notPaid}</p>}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="relative block"><span className="mb-1.5 block text-[.82rem] text-ink-600">{a.confirm}</span>
                        <select name="level" defaultValue={selected.confirmed_level ?? selected.placement?.recommended ?? selected.requested_level} className={field}>
                          {(program?.levels ?? [1, 2, 3, 4]).map((l) => <option key={l} value={l}>{t.common.levels[l - 1]}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute bottom-3.5 end-3.5 h-4 w-4 text-gold-600" />
                      </label>
                      <label className="relative block"><span className="mb-1.5 block text-[.82rem] text-ink-600">{a.group}</span>
                        <select name="group" defaultValue="" className={field}>
                          <option value="">{a.noGroup}</option>
                          {groups.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.free})</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute bottom-3.5 end-3.5 h-4 w-4 text-gold-600" />
                      </label>
                    </div>
                    {groups.length === 0 && <p className="text-[.78rem] text-ink-400">{a.noGroupHint}</p>}
                    <label className="block"><span className="mb-1.5 block text-[.82rem] text-ink-600">{a.note}</span>
                      <textarea name="note" rows={2} maxLength={1000} defaultValue={selected.admin_note ?? ""} className={`${field} resize-none`} /></label>
                    <div className="flex flex-wrap gap-3">
                      <button name="decision" value="validate" disabled={selected.status !== "awaiting_validation"} className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-3 font-medium text-parchment shadow-leaf hover:bg-emerald-700 disabled:opacity-40"><Check className="h-4 w-4" />{a.validate}</button>
                      <button name="decision" value="reject" className="inline-flex items-center gap-2 rounded-full px-5 py-3 font-medium text-ink-600 hairline hover:bg-parchment-100"><X className="h-4 w-4" />{a.reject}</button>
                    </div>
                  </form>
                ) : selected.admin_note ? (
                  <p className="mt-6 rounded-xl bg-parchment-100 p-4 text-[.9rem] text-ink-600">{selected.admin_note}</p>
                ) : null}
              </div>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
