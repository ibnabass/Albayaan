import { notFound } from "next/navigation";
import { AlertTriangle, Ban, Check, History, Info, Search, Send, ShieldCheck, Trash2, UserPlus, UserX } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate } from "@/lib/l10n";
import { getAccounts, getAudit, getPendingRequests } from "@/lib/admin/accounts";
import { ConfirmButton } from "@/components/comm/ConfirmButton";
import { getTeachers } from "@/lib/content/queries";
import { teacherName } from "@/components/teachers/TeacherCard";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { anonymizeAccount, inviteUser, linkChild, linkTeacherCard, setRole, toggleSuspend } from "./actions";

export const dynamic = "force-dynamic";
const ROLES = ["learner", "parent", "teacher", "admin"] as const;
const ROLE_TONE = { learner: "bg-parchment-100 text-ink-600 hairline", parent: "bg-gold/15 text-gold-600", teacher: "bg-emerald/10 text-emerald", admin: "bg-ink text-gold-300" } as const;

export default async function Accounts({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; role?: string; ok?: string; err?: string; demo?: string; invited?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const a = t.adm.accounts;
  const role = ROLES.includes(sp.role as never) ? sp.role : undefined;
  const [{ list, demo }, audit, teachers, requests] = await Promise.all([getAccounts(sp.q, role), getAudit(), getTeachers(), getPendingRequests()]);
  const back = `/${locale}/admin/comptes?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(role ? { role } : {}) })}`;
  const hidden = (id: string) => (<><input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={back} /><input type="hidden" name="user" value={id} /></>);
  const names = new Map(list.map((u) => [u.id, u.full_name ?? u.email ?? "—"]));

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{a.title}</h1><p className="mt-1 text-ink-600">{a.lead}</p></div>
        {demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <div className="mt-5 space-y-3">
        {sp.demo && <p className="flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.9rem] text-gold-600"><Info className="h-4 w-4" />{t.sched.demo}</p>}
        {(sp.ok || sp.invited) && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.9rem] text-emerald"><Check className="h-4 w-4" />{sp.invited ? a.invited : sp.ok === "anonymized" ? a.anonymized : a.done}</p>}
        {sp.err && <p role="alert" className="flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.9rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{a.errors[sp.err as keyof typeof a.errors] ?? a.errors.generic}</p>}
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1fr_340px]">
        <div>
          <form className="flex flex-wrap gap-2">
            <label className="relative min-w-[240px] flex-1"><Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input name="q" defaultValue={sp.q ?? ""} placeholder={a.search} aria-label={a.search} className={`${fieldCls} ps-10`} /></label>
            <select name="role" defaultValue={role ?? ""} aria-label={a.cols.role} className={`${fieldCls} w-auto`}><option value="">{a.allRoles}</option>{ROLES.map((r) => <option key={r} value={r}>{a.roles[r]}</option>)}</select>
            <button className="rounded-full px-5 py-2.5 text-[.88rem] text-emerald hairline hover:bg-emerald/5">{a.filter}</button>
          </form>
          <p className="mt-3 text-[.84rem] text-ink-600">{a.count.replace("{n}", String(list.length))}</p>
          <ul className="mt-3 space-y-2">
            {list.map((u) => (
              <li key={u.id} className={`rounded-[18px] bg-parchment hairline ${u.banned ? "opacity-70" : ""}`}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald/[.08] font-display text-emerald">{(u.full_name ?? u.email ?? "?").slice(0, 1).toUpperCase()}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2"><span className="truncate text-[.95rem] text-ink">{u.full_name || "—"}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[.72rem] font-medium ${ROLE_TONE[u.role]}`}>{a.roles[u.role]}</span>
                        {u.banned && <span className="inline-flex items-center gap-1 rounded-full bg-[#9B3B2E]/10 px-2.5 py-0.5 text-[.72rem] text-[#9B3B2E]"><Ban className="h-3 w-3" />{a.suspended}</span>}</span>
                      <span className="block truncate text-[.8rem] text-ink-400" dir="ltr" style={{ textAlign: "start" }}>{u.email}</span>
                    </span>
                    <span className="hidden text-end text-[.76rem] text-ink-400 md:block">
                      <span className="block">{u.groups} {a.groups} · {u.enrolments} {a.enrolments}</span>
                      <span className="block">{u.last_sign_in_at ? `${a.lastSeen} ${formatDate(u.last_sign_in_at, locale, { day: "numeric", month: "short" })}` : a.never}</span>
                    </span>
                    <span className="rounded-full px-3 py-1.5 text-[.78rem] text-emerald hairline group-open:bg-emerald group-open:text-parchment">{a.manage}</span>
                  </summary>
                  <div className="grid gap-4 border-t border-gold/20 p-4 md:grid-cols-2">
                    <form action={setRole} className="flex items-end gap-2">{hidden(u.id)}
                      <label className="flex-1"><span className="mb-1 block text-[.76rem] text-ink-400">{a.cols.role}</span>
                        <select name="role" defaultValue={u.role} className={fieldCls}>{ROLES.map((r) => <option key={r} value={r}>{a.roles[r]}</option>)}</select></label>
                      <button className="rounded-full bg-emerald px-4 py-2.5 text-[.84rem] font-medium text-parchment">{a.apply}</button>
                    </form>
                    <form action={toggleSuspend} className="flex items-end">{hidden(u.id)}<input type="hidden" name="suspend" value={u.banned ? "0" : "1"} />
                      <button className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[.84rem] hairline ${u.banned ? "text-emerald hover:bg-emerald/5" : "text-[#9B3B2E] hover:bg-[#9B3B2E]/5"}`}>
                        {u.banned ? <ShieldCheck className="h-4 w-4" /> : <Ban className="h-4 w-4" />}{u.banned ? a.reactivate : a.suspend}</button>
                    </form>
                    {(u.role === "teacher" || u.teacher_slug) && (
                      <form action={linkTeacherCard} className="flex items-end gap-2">{hidden(u.id)}
                        <label className="flex-1"><span className="mb-1 block text-[.76rem] text-ink-400">{a.teacherCard}</span>
                          <select name="teacher" defaultValue={teachers.find((x) => x.slug === u.teacher_slug)?.id ?? ""} className={fieldCls}>
                            <option value="">{a.noCard}</option>{teachers.map((x) => <option key={x.id} value={x.id}>{teacherName(x, locale)}</option>)}</select></label>
                        <button className="rounded-full px-4 py-2.5 text-[.84rem] text-emerald hairline hover:bg-emerald/5">{a.link}</button>
                      </form>
                    )}
                    {(u.role === "parent" || u.children) && (
                      <form action={linkChild} className="space-y-1">{hidden(u.id)}
                        <span className="block text-[.76rem] text-ink-400">{a.children}{u.children ? ` : ${u.children}` : ""}</span>
                        <div className="flex gap-2"><input name="email" type="email" required placeholder={a.addChild} aria-label={a.addChild} className={fieldCls} dir="ltr" />
                          <button className="rounded-full px-4 py-2.5 text-[.84rem] text-emerald hairline hover:bg-emerald/5">{a.link}</button></div>
                      </form>
                    )}
                    {u.role !== "admin" && (
                      <form action={anonymizeAccount} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#9B3B2E]/[.04] p-3 md:col-span-2">{hidden(u.id)}
                        <span className="text-[.8rem] text-ink-600"><strong className="font-medium text-[#9B3B2E]">{a.erase}</strong> — {a.eraseLead}</span>
                        <ConfirmButton message={a.eraseConfirm} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.82rem] text-[#9B3B2E] hairline hover:bg-[#9B3B2E]/5"><Trash2 className="h-4 w-4" />{a.eraseBtn}</ConfirmButton>
                      </form>
                    )}
                    <p className="text-[.76rem] text-ink-400 md:col-span-2">{a.cols.created} {formatDate(u.created_at, locale)} · {t.adm.values[u.locale as "fr"] ?? u.locale}</p>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24">
          {requests.length > 0 && (
            <section id="demandes" className="rounded-[22px] bg-[#9B3B2E]/[.05] p-6 hairline">
              <h2 className="flex items-center gap-2 font-display text-[1.25rem] text-ink"><UserX className="h-5 w-5 text-[#9B3B2E]" />{a.requests}</h2>
              <p className="mt-1 text-[.8rem] text-ink-600">{a.requestsLead}</p>
              <ul className="mt-4 space-y-3">
                {requests.map((r) => (
                  <li key={r.id} className="rounded-xl bg-parchment p-3 hairline">
                    <p className="text-[.9rem] text-ink">{r.name ?? "—"}</p>
                    <p className="text-[.74rem] text-ink-400">{formatDate(r.created_at, locale, { day: "numeric", month: "short", year: "numeric" })}</p>
                    {r.reason && <p className="mt-1 text-[.82rem] italic text-ink-600">« {r.reason} »</p>}
                    <form action={anonymizeAccount} className="mt-2">{hidden(r.user_id)}
                      <ConfirmButton message={a.eraseConfirm} className="inline-flex items-center gap-2 rounded-full bg-[#9B3B2E] px-4 py-2 text-[.8rem] font-medium text-parchment"><Trash2 className="h-4 w-4" />{a.eraseBtn}</ConfirmButton>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <form action={inviteUser} className="space-y-3 rounded-[22px] bg-parchment p-6 hairline">
            <h2 className="flex items-center gap-2 font-display text-[1.25rem] text-ink"><UserPlus className="h-5 w-5 text-gold-600" />{a.invite}</h2>
            <p className="text-[.82rem] text-ink-600">{a.inviteLead}</p>
            <input type="hidden" name="locale" value={locale} /><input type="hidden" name="back" value={back} />
            <label className="block"><span className="mb-1 block text-[.76rem] text-ink-400">{a.name}</span><input name="name" maxLength={120} className={fieldCls} /></label>
            <label className="block"><span className="mb-1 block text-[.76rem] text-ink-400">{a.email}</span><input name="email" type="email" required className={fieldCls} dir="ltr" /></label>
            <label className="block"><span className="mb-1 block text-[.76rem] text-ink-400">{a.cols.role}</span>
              <select name="role" defaultValue="teacher" className={fieldCls}>{ROLES.map((r) => <option key={r} value={r}>{a.roles[r]}</option>)}</select></label>
            <button className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald px-5 py-3 text-[.9rem] font-medium text-parchment"><Send className="h-4 w-4 rtl:-scale-x-100" />{a.send}</button>
          </form>
          <section className="rounded-[22px] bg-parchment p-6 hairline">
            <h2 className="flex items-center gap-2 font-display text-[1.25rem] text-ink"><History className="h-5 w-5 text-gold-600" />{a.journal}</h2>
            <p className="mt-1 text-[.8rem] text-ink-600">{a.journalLead}</p>
            <ol className="mt-4 space-y-3">
              {audit.map((x) => (
                <li key={x.id} className="border-s-2 border-gold/40 ps-3">
                  <p className="text-[.86rem] text-ink">{a.actions[x.action as keyof typeof a.actions] ?? x.action}
                    {x.action === "role_change" && <span className="text-ink-600"> · {a.roles[x.details.from as "learner"]} → {a.roles[x.details.to as "learner"]}</span>}
                    {typeof x.details.slug === "string" && <span className="text-ink-600" dir="ltr"> · {x.details.slug}</span>}</p>
                  <p className="text-[.74rem] text-ink-400">{formatDate(x.created_at, locale, { day: "numeric", month: "short", year: "numeric" })}{x.actor_id && names.get(x.actor_id) ? ` · ${names.get(x.actor_id)}` : ""}{x.target_type === "profile" && x.target_id && names.get(x.target_id) ? ` → ${names.get(x.target_id)}` : ""}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </section>
  );
}
