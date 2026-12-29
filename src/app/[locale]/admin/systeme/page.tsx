import { notFound } from "next/navigation";
import { Activity, AlertTriangle, Check, CircleAlert, CircleCheck, CircleDashed, Clock, CreditCard, Database, Info, Mail, Server, Trash2, Webhook } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate } from "@/lib/l10n";
import { getSystemReport, type CheckState } from "@/lib/admin/system";
import { SampleNote } from "@/components/ui";
import { ConfirmButton } from "@/components/comm/ConfirmButton";
import { clearErrors, purgeSample } from "./actions";

export const dynamic = "force-dynamic";

const TONE: Record<CheckState, string> = { ok: "text-emerald", warn: "text-gold-600", missing: "text-[#9B3B2E]" };
const ICON = { ok: CircleCheck, warn: CircleAlert, missing: CircleDashed } as const;

export default async function SystemPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ ok?: string; err?: string; demo?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const y = t.adm.system;
  const r = await getSystemReport();
  const all = r.checks.flatMap((g) => g.items);
  const ready = all.filter((c) => c.state === "ok").length;
  const when = (iso: string) => formatDate(iso, locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const hidden = <input type="hidden" name="locale" value={locale} />;
  const sampleTotal = r.sample ? Object.entries(r.sample).filter(([k]) => k !== "placement_questions").reduce((n, [, v]) => n + v, 0) : 0;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{y.title}</h1><p className="mt-1 max-w-2xl text-ink-600">{y.lead}</p></div>
        {r.demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <div className="mt-5 space-y-3">
        {sp.demo && <p className="flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.9rem] text-gold-600"><Info className="h-4 w-4" />{t.sched.demo}</p>}
        {sp.ok && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.9rem] text-emerald"><Check className="h-4 w-4" />{sp.ok === "purged" ? y.purged : y.cleared}</p>}
        {sp.err && <p role="alert" className="flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.9rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{y.error}</p>}
      </div>

      {/* Synthèse */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-[22px] bg-emerald p-5 text-parchment">
          <p className="text-[.82rem] text-parchment/75">{y.readiness}</p>
          <p className="mt-2 font-display text-[2.2rem] leading-none text-gold-300 tabular-nums">{ready}<span className="text-[1.2rem] text-parchment/60"> / {all.length}</span></p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-parchment/15"><div className="h-full rounded-full bg-gold" style={{ width: `${(ready / all.length) * 100}%` }} /></div>
        </div>
        <Tile icon={Clock} label={y.cronLast} value={r.cron ? when(r.cron.at) : y.never} tone={!r.cron ? "missing" : r.cron.ok ? "ok" : "missing"} sub={r.cron ? (r.cron.ok ? y.cronOk.replace("{sent}", String(r.cron.sent ?? 0)).replace("{rem}", String(r.cron.reminders ?? 0)) : y.cronFail) : y.cronNever} />
        <Tile icon={Webhook} label={y.webhookLast} value={r.webhook ? when(r.webhook.at) : y.never} tone={r.webhook ? "ok" : "warn"} sub={r.webhook ? `${r.webhook.type} · ${r.webhook.livemode ? y.live : y.test}` : y.webhookNever} />
        <Tile icon={Mail} label={y.outbox} value={String(r.outbox.pending)} tone={r.outbox.failed ? "missing" : "ok"} sub={y.outboxSub.replace("{n}", String(r.outbox.failed))} />
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.25fr_1fr]">
        {/* Liste de contrôle */}
        <div className="space-y-5">
          {r.checks.map((g) => (
            <section key={g.group} className="rounded-[22px] bg-parchment p-6 hairline">
              <h2 className="flex items-center gap-2 font-display text-[1.25rem] text-ink">
                {g.group === "core" ? <Server className="h-5 w-5 text-gold-600" /> : g.group === "payments" ? <CreditCard className="h-5 w-5 text-gold-600" /> : g.group === "comm" ? <Mail className="h-5 w-5 text-gold-600" /> : <Database className="h-5 w-5 text-gold-600" />}
                {y.groups[g.group]}</h2>
              <ul className="mt-3 divide-y divide-gold/15">
                {g.items.map((c) => {
                  const Icon = ICON[c.state];
                  const item = y.checks[c.key as keyof typeof y.checks];
                  return (
                    <li key={c.key} className="flex gap-3 py-3">
                      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${TONE[c.state]}`} aria-label={y.states[c.state]} />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-[.94rem] text-ink">{item.label}<span className={`text-[.76rem] ${TONE[c.state]}`}>{y.states[c.state]}</span></p>
                        <p className="mt-0.5 text-[.82rem] leading-relaxed text-ink-600">{c.state === "ok" ? item.ok : item.todo}</p>
                        {c.detail && <p className="mt-1 text-[.76rem] text-ink-400" dir="ltr" style={{ textAlign: "start" }}>{c.detail}</p>}
                        {c.vars.length > 0 && c.state !== "ok" && <p className="mt-1.5 flex flex-wrap gap-1.5" dir="ltr">{c.vars.map((v) => <code key={v} className="rounded-md bg-parchment-100 px-1.5 py-0.5 text-[.72rem] text-ink-600">{v}</code>)}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <div className="space-y-6">
          {/* Contenu d'exemple */}
          <section className="rounded-[22px] bg-parchment p-6 hairline">
            <h2 className="flex items-center gap-2 font-display text-[1.25rem] text-ink"><Database className="h-5 w-5 text-gold-600" />{y.sample}</h2>
            <p className="mt-1 text-[.84rem] text-ink-600">{y.sampleLead}</p>
            {r.sample && (
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[.86rem]">
                {Object.entries(r.sample).map(([k, n]) => (
                  <div key={k} className="flex justify-between border-b border-gold/10 py-1"><dt className="text-ink-600">{y.sampleKinds[k as keyof typeof y.sampleKinds] ?? k}</dt><dd className="tabular-nums text-ink">{n}</dd></div>
                ))}
              </dl>
            )}
            <form action={purgeSample} className="mt-5 space-y-3">{hidden}
              <label className="flex items-start gap-2 text-[.84rem] text-ink-600"><input type="checkbox" name="placement" className="mt-1 accent-emerald" />{y.includePlacement}</label>
              <ConfirmButton message={y.purgeConfirm} className="inline-flex items-center gap-2 rounded-full bg-[#9B3B2E] px-5 py-2.5 text-[.86rem] font-medium text-parchment disabled:opacity-50">
                <Trash2 className="h-4 w-4" />{y.purge.replace("{n}", String(sampleTotal))}</ConfirmButton>
            </form>
          </section>

          {/* Journal des erreurs */}
          <section id="erreurs" className="rounded-[22px] bg-parchment p-6 hairline">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="flex items-center gap-2 font-display text-[1.25rem] text-ink"><Activity className="h-5 w-5 text-gold-600" />{y.errors}</h2>
                <p className="mt-1 text-[.82rem] text-ink-600">{y.errorsLead.replace("{n}", String(r.errorCount24h))}</p></div>
              {r.errors.length > 0 && (
                <form action={clearErrors}>{hidden}<ConfirmButton message={y.clearConfirm} className="rounded-full px-3 py-1.5 text-[.78rem] text-ink-600 hairline hover:bg-ink/5">{y.clear}</ConfirmButton></form>
              )}
            </div>
            {r.errors.length === 0 ? <p className="mt-4 flex items-center gap-2 text-[.88rem] text-emerald"><CircleCheck className="h-4 w-4" />{y.noErrors}</p> : (
              <ol className="mt-4 max-h-[520px] space-y-2.5 overflow-y-auto pe-1">
                {r.errors.map((e) => (
                  <li key={e.id} className="rounded-xl bg-parchment-100/60 p-3">
                    <p className="flex flex-wrap items-center gap-2 text-[.72rem] text-ink-400">
                      <span className="rounded-full bg-ink/[.06] px-2 py-0.5 text-ink-600">{y.sources[e.source as keyof typeof y.sources] ?? e.source}</span>{when(e.created_at)}
                      {e.digest && <span dir="ltr" className="font-mono">#{e.digest}</span>}</p>
                    <p className="mt-1 break-words text-[.84rem] text-ink" dir="ltr" style={{ textAlign: "start" }}>{e.message}</p>
                    {e.path && <p className="mt-0.5 truncate text-[.74rem] text-ink-400" dir="ltr" style={{ textAlign: "start" }}>{e.path}</p>}
                  </li>
                ))}
              </ol>
            )}
            <p className="mt-4 text-[.76rem] text-ink-400">{y.health} <a href="/api/health" className="ink-link" dir="ltr">/api/health</a></p>
          </section>
        </div>
      </div>
    </section>
  );
}

function Tile({ icon: Icon, label, value, sub, tone }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; sub: string; tone: CheckState }) {
  return (
    <div className="rounded-[22px] bg-parchment p-5 hairline">
      <p className="flex items-center gap-2 text-[.82rem] text-ink-600"><Icon className={`h-4 w-4 ${TONE[tone]}`} />{label}</p>
      <p className="mt-2 font-display text-[1.5rem] leading-tight text-ink">{value}</p>
      <p className="mt-1 text-[.76rem] text-ink-400">{sub}</p>
    </div>
  );
}
