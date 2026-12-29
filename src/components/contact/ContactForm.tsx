"use client";
import { useActionState, useEffect, useRef } from "react";
import { ArrowRight, Check, ChevronDown, Info } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { sendContact, type ContactState } from "@/app/[locale]/contact/actions";
import { Flip } from "@/components/site/Ornaments";

const field = "w-full rounded-xl bg-parchment px-4 py-3.5 text-[16px] outline-none transition-colors hairline focus:border-emerald";

export function ContactForm({ locale, t, defaultSubject }: { locale: Locale; t: Messages["contactPage"]; defaultSubject?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, { status: "idle" });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.status === "ok") ref.current?.reset(); }, [state]);
  const v = state.fields ?? {};

  return (
    <form ref={ref} action={action} className="relative rounded-[26px] bg-parchment p-7 shadow-leaf hairline md:p-9" noValidate={false}>
      <span className="frame-gold" />
      <input type="hidden" name="locale" value={locale} />
      <div aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="relative grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-[.85rem] text-ink-600">{t.name}</span>
          <input id="c-name" name="name" required minLength={2} maxLength={120} autoComplete="name" defaultValue={v.name} className={field} /></label>
        <label className="block"><span className="mb-1.5 block text-[.85rem] text-ink-600">{t.email}</span>
          <input id="c-email" name="email" type="email" required autoComplete="email" defaultValue={v.email} className={field} dir="ltr" /></label>
      </div>
      <label className="relative mt-4 block">
        <span className="mb-1.5 block text-[.85rem] text-ink-600">{t.subject}</span>
        <span className="relative block">
          <select id="c-subject" name="subject" defaultValue={v.subject ?? defaultSubject ?? t.subjects[0]} className={`${field} appearance-none pe-10`}>
            {t.subjects.map((s) => <option key={s}>{s}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600" />
        </span>
      </label>
      <label className="relative mt-4 block"><span className="mb-1.5 block text-[.85rem] text-ink-600">{t.message}</span>
        <textarea id="c-message" name="message" rows={6} required minLength={10} maxLength={5000} defaultValue={v.message} className={`${field} resize-y`} /></label>

      <div className="relative mt-6 flex flex-wrap items-center gap-4">
        <button disabled={pending} className="group flex items-center gap-2 rounded-full bg-emerald px-7 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700 disabled:opacity-60">
          {pending ? t.sending : t.send}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} />
        </button>
        <p className="text-[.78rem] text-ink-400">{t.privacy}</p>
      </div>
      <div aria-live="polite" className="relative">
        {state.status === "ok" && <p className="mt-5 flex items-start gap-2 rounded-xl bg-emerald/[.07] p-4 text-[.9rem] text-emerald"><Check className="mt-0.5 h-4 w-4 shrink-0" />{t.success}</p>}
        {(state.status === "error" || state.status === "limited") && <p role="alert" className="mt-5 rounded-xl bg-[#9B3B2E]/[.07] p-4 text-[.9rem] text-[#9B3B2E]">{state.status === "limited" ? t.tooMany : t.error}</p>}
        {state.status === "demo" && <p className="mt-5 flex items-start gap-2 rounded-xl bg-gold/10 p-4 text-[.9rem] text-gold-600"><Info className="mt-0.5 h-4 w-4 shrink-0" />{t.demo}</p>}
      </div>
    </form>
  );
}
