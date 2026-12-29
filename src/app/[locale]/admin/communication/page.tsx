import { notFound } from "next/navigation";
import { AlertTriangle, Check, Info, Mail, Megaphone, Play, Send, Trash2, Users } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasEmail } from "@/lib/env";
import { formatDate, pick } from "@/lib/l10n";
import { getGroups } from "@/lib/scheduling/queries";
import { getBoard, getCommuniques, getOutboxStats } from "@/lib/comm/admin";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { SectionTabs } from "@/components/teaching/ui";
import { ConfirmButton } from "@/components/comm/ConfirmButton";
import { addNotice, deleteNotice, runDispatch, sendCommunique } from "./actions";

export const dynamic = "force-dynamic";
type Tab = "communiques" | "board" | "outbox";

export default async function AdminCommunication({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ onglet?: string; sent?: string; ok?: string; err?: string; demo?: string; ran?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const tab: Tab = (["communiques", "board", "outbox"] as Tab[]).includes(sp.onglet as Tab) ? (sp.onglet as Tab) : "communiques";
  const t = getMessages(locale);
  const a = t.comm.admin;
  const [{ list, demo }, board, stats, { list: groups }] = await Promise.all([getCommuniques(), getBoard(), getOutboxStats(), getGroups()]);
  const base = `/${locale}/admin/communication`;
  const now = Date.now();
  const label = "mb-1 block text-[.76rem] text-ink-400";
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{a.tab}</h1></div>
        {demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <div className="mt-6"><SectionTabs base={base} current={tab} items={[
        { key: "communiques", label: a.communiques, count: list.length }, { key: "board", label: a.board, count: board.length }, { key: "outbox", label: a.outbox },
      ]} /></div>
      <div className="mt-6">
        {sp.demo && <p className="mb-5 flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.9rem] text-gold-600"><Info className="h-4 w-4" />{t.sched.demo}</p>}
        {sp.sent && <p role="status" className="mb-5 flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.9rem] text-emerald"><Check className="h-4 w-4" />{a.sentTo.replace("{n}", sp.sent)}</p>}
        {sp.ok && <p role="status" className="mb-5 flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.9rem] text-emerald"><Check className="h-4 w-4" />{t.teach.flash.ok}</p>}
        {sp.err && <p role="alert" className="mb-5 flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.9rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{t.teach.flash.errors[sp.err as "fields" | "save"] ?? t.teach.flash.errors.save}</p>}
      </div>

      {tab === "communiques" && (
        <div className="grid items-start gap-6 lg:grid-cols-[.9fr_1.1fr]">
          <ul className="space-y-3">
            {list.map((c) => (
              <li key={c.id} className="rounded-[20px] bg-parchment p-5 hairline">
                <p className="flex flex-wrap items-center gap-2 text-[.74rem]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald/10 px-2.5 py-0.5 text-emerald"><Users className="h-3 w-3" />{a.audiences[c.audience]}{c.audience === "group" && c.group_id ? ` · ${groups.find((g) => g.id === c.group_id)?.name ?? ""}` : ""}</span>
                  {c.send_email && <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-0.5 text-gold-600"><Mail className="h-3 w-3" />e-mail</span>}
                  <span className="text-ink-400">{c.sent_at ? `${formatDate(c.sent_at, locale)} · ${a.sentTo.replace("{n}", String(c.recipients_count ?? 0))}` : a.draft}</span>
                </p>
                <p dir="auto" className="mt-2 font-medium text-ink">{pick(c.subject, locale)}</p>
                <p dir="auto" className="mt-1 line-clamp-2 text-[.88rem] text-ink-600">{pick(c.body, locale)}</p>
              </li>
            ))}
            {!list.length && <li className="rounded-[20px] bg-parchment-100 p-8 text-center text-ink-400">{a.none}</li>}
          </ul>
          <form action={sendCommunique} className="space-y-3 rounded-[22px] bg-parchment p-6 hairline">
            <h2 className="flex items-center gap-2 font-display text-[1.3rem] text-ink"><Megaphone className="h-5 w-5 text-gold-600" />{a.compose}</h2>
            <input type="hidden" name="locale" value={locale} />
            <div className="grid gap-2 sm:grid-cols-2">
              <label><span className={label}>{a.audience}</span>
                <select name="audience" className={fieldCls}>{(["all", "learners", "teachers", "parents", "group"] as const).map((k) => <option key={k} value={k}>{a.audiences[k]}</option>)}</select></label>
              <label><span className={label}>{a.group}</span>
                <select name="group" className={fieldCls}><option value="">—</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
            </div>
            <label className="block"><span className={label}>{a.subjectFr}</span><input name="subject_fr" required maxLength={160} className={fieldCls} /></label>
            <label className="block"><span className={label}>{a.bodyFr}</span><textarea name="body_fr" required rows={4} maxLength={5000} className={fieldCls} /></label>
            <details className="rounded-xl bg-parchment-100/60 p-3 hairline">
              <summary className="cursor-pointer text-[.84rem] text-emerald">العربية · English</summary>
              <div className="mt-3 space-y-3">
                <label className="block"><span className={label}>{a.subjectAr}</span><input name="subject_ar" dir="rtl" lang="ar" maxLength={160} className={`${fieldCls} font-amiri text-[1.05rem]`} /></label>
                <label className="block"><span className={label}>{a.bodyAr}</span><textarea name="body_ar" dir="rtl" lang="ar" rows={3} maxLength={5000} className={`${fieldCls} font-amiri text-[1.05rem]`} /></label>
                <label className="block"><span className={label}>{a.subjectEn}</span><input name="subject_en" lang="en" maxLength={160} className={fieldCls} /></label>
                <label className="block"><span className={label}>{a.bodyEn}</span><textarea name="body_en" lang="en" rows={3} maxLength={5000} className={fieldCls} /></label>
              </div>
            </details>
            <label className="flex items-center gap-2 text-[.88rem] text-ink"><input name="send_email" type="checkbox" defaultChecked className="h-4 w-4 accent-emerald" />{a.sendEmail}</label>
            <ConfirmButton message={a.confirm} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment"><Send className="h-4 w-4 rtl:-scale-x-100" />{a.send}</ConfirmButton>
          </form>
        </div>
      )}

      {tab === "board" && (
        <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <p className="mb-4 text-[.9rem] text-ink-600">{a.boardLead}</p>
            <ul className="space-y-3">
              {board.map((n) => {
                const st = new Date(n.starts_at).getTime() > now ? "scheduled" : n.ends_at && new Date(n.ends_at).getTime() < now ? "expired" : "active";
                return (
                  <li key={n.id} className={`flex items-start gap-3 rounded-[20px] bg-parchment p-5 hairline ${st === "expired" ? "opacity-60" : ""}`}>
                    <div className="min-w-0 flex-1">
                      <p className="text-[.74rem]"><span className={`rounded-full px-2.5 py-0.5 ${st === "active" ? "bg-emerald/10 text-emerald" : st === "scheduled" ? "bg-gold/15 text-gold-600" : "bg-ink/5 text-ink-400"}`}>{a[st]}</span>
                        <span className="ms-2 text-ink-400">{formatDate(n.starts_at, locale, { day: "numeric", month: "short" })}{n.ends_at ? ` → ${formatDate(n.ends_at, locale, { day: "numeric", month: "short" })}` : ""}</span></p>
                      <p className="mt-2 text-ink">{n.text.fr}</p>
                      {n.text.ar && <p dir="rtl" lang="ar" className="mt-1 font-amiri text-[1.05rem] text-ink-600">{n.text.ar}</p>}
                      {n.text.en && <p lang="en" className="mt-1 text-[.88rem] text-ink-400">{n.text.en}</p>}
                    </div>
                    <form action={deleteNotice}><input type="hidden" name="locale" value={locale} /><input type="hidden" name="notice" value={n.id} />
                      <button aria-label={a.delete} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-[#9B3B2E]/10 hover:text-[#9B3B2E]"><Trash2 className="h-4 w-4" /></button></form>
                  </li>
                );
              })}
            </ul>
          </div>
          <form action={addNotice} className="space-y-3 rounded-[22px] bg-parchment p-6 hairline">
            <h2 className="font-display text-[1.3rem] text-ink">{a.addNotice}</h2>
            <input type="hidden" name="locale" value={locale} />
            <label className="block"><span className={label}>{a.boardText} (FR)</span><input name="text_fr" required maxLength={300} className={fieldCls} /></label>
            <label className="block"><span className={label}>{a.boardText} (AR)</span><input name="text_ar" dir="rtl" lang="ar" maxLength={300} className={`${fieldCls} font-amiri text-[1.05rem]`} /></label>
            <label className="block"><span className={label}>{a.boardText} (EN)</span><input name="text_en" lang="en" maxLength={300} className={fieldCls} /></label>
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <label><span className={label}>{a.starts}</span><input name="starts" type="date" required defaultValue={today} className={fieldCls} dir="ltr" /></label>
              <label><span className={label}>{a.ends}</span><input name="ends" type="date" className={fieldCls} dir="ltr" /></label>
              <label><span className={label}>#</span><input name="order" type="number" min={0} max={99} defaultValue={0} className={`${fieldCls} w-16`} dir="ltr" /></label>
            </div>
            <button className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment">{a.addNotice}</button>
          </form>
        </div>
      )}

      {tab === "outbox" && (
        <div className="space-y-6">
          {sp.ran && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.9rem] text-emerald"><Check className="h-4 w-4" />{sp.ran.split("-")[0]} ✓ · {sp.ran.split("-")[1]} ✗ · {sp.ran.split("-")[2]} ⏰</p>}
          <dl className="grid gap-3 sm:grid-cols-3">
            {([[stats.sent7, a.sentLabel, "text-emerald"], [stats.pending, a.pending, "text-gold-600"], [stats.failed, a.failed, stats.failed ? "text-[#9B3B2E]" : "text-ink-400"]] as const).map(([n, l, tone]) => (
              <div key={l} className="rounded-[20px] bg-parchment p-5 hairline"><dd className={`font-display text-[2.2rem] leading-none ${tone}`} dir="ltr">{n}</dd><dt className="mt-2 text-[.84rem] text-ink-600">{l}</dt></div>
            ))}
          </dl>
          <div className="rounded-[22px] bg-parchment p-6 hairline">
            <h2 className="font-display text-[1.2rem] text-ink">{a.provider}</h2>
            <p className={`mt-2 text-[.9rem] ${hasEmail() ? "text-emerald" : "text-gold-600"}`}>{hasEmail() ? a.configured : a.notConfigured}</p>
            <p className="mt-2 text-[.84rem] text-ink-600">{a.cron}</p>
            <form action={runDispatch} className="mt-4"><input type="hidden" name="locale" value={locale} />
              <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 text-[.88rem] font-medium text-parchment"><Play className="h-4 w-4 rtl:-scale-x-100" />{a.runNow}</button></form>
          </div>
          {stats.errors.length > 0 && (
            <div className="rounded-[22px] bg-parchment p-6 hairline">
              <h2 className="font-display text-[1.2rem] text-ink">{a.lastErrors}</h2>
              <ul className="mt-3">{stats.errors.map((e, i) => (
                <li key={i} className="grid gap-1 py-2.5 text-[.84rem] hairline-b last:border-0 sm:grid-cols-[1fr_1fr_2fr]">
                  <span className="text-ink" dir="ltr">{e.to_email}</span><span className="text-ink-600">{t.comm.kinds[e.kind as keyof typeof t.comm.kinds]?.title.replace(/\{\w+\}/g, "…") ?? e.kind}</span><span className="text-[#9B3B2E]" dir="ltr">{e.last_error}</span>
                </li>))}</ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
