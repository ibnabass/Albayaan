import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Check, Download, Info, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { isLocale, locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { learnerScope } from "@/lib/teaching/guard";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero, SampleNote } from "@/components/ui";
import { SpaceTabs, TIMEZONES, fieldCls } from "@/components/scheduling/ui";
import { cancelDeletion, requestDeletion, updateProfile } from "./actions";
import { ConfirmButton } from "@/components/comm/ConfirmButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").profile.title, robots: { index: false } };
}

const LANG_NAME = { fr: "Français", ar: "العربية", en: "English" } as const;

export default async function Profile({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ ok?: string; err?: string; demo?: string; req?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const p = t.profile;
  const { user, demo } = await learnerScope(locale, `/${locale}/espace/profil`);
  let profile = { full_name: "Fatou Sow", phone: "+33 6 12 34 56 78", locale, timezone: "Europe/Paris", email: "fatou.sow@example.com" };
  if (hasSupabase() && user) {
    const s = (await createClient())!;
    const { data } = await s.from("profiles").select("full_name, phone, locale, timezone").eq("id", user.id).single();
    profile = { full_name: data?.full_name ?? "", phone: data?.phone ?? "", locale: (data?.locale ?? locale) as typeof locale, timezone: data?.timezone ?? "Europe/Paris", email: user.email ?? "" };
  }
  let pending: { created_at: string } | null = null;
  if (hasSupabase() && user) {
    const { data } = await (await createClient())!.from("account_requests").select("created_at").eq("user_id", user.id).eq("status", "pending").maybeSingle();
    pending = data;
  }
  const label = "mb-1.5 block text-[.8rem] text-ink-600";
  const g = p.gdpr;

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={t.learnerSchedule.kicker} title={p.title} lead={p.lead}>
        <SpaceTabs locale={locale} t={t} current="profile" />
        {demo && <p className="mt-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
      </PageHero>
      <section className="mx-auto grid max-w-[1000px] items-start gap-6 px-5 pb-24 md:grid-cols-[1.4fr_.6fr]">
        <form action={updateProfile} className="space-y-4 rounded-[24px] bg-parchment p-7 hairline">
          {sp.ok && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald/[.08] px-4 py-3 text-[.9rem] text-emerald"><Check className="h-4 w-4" />{p.saved}</p>}
          {sp.err && <p role="alert" className="flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.9rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{p.error}</p>}
          {sp.demo && <p className="flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.9rem] text-gold-600"><Info className="h-4 w-4" />{t.sched.demo}</p>}
          <input type="hidden" name="locale" value={locale} />
          <label className="block"><span className={label}>{p.email}</span><input value={profile.email} readOnly disabled className={`${fieldCls} opacity-70`} dir="ltr" /></label>
          <label className="block"><span className={label}>{p.name}</span><input name="full_name" required minLength={2} maxLength={120} defaultValue={profile.full_name} autoComplete="name" className={fieldCls} /></label>
          <label className="block"><span className={label}>{p.phone}</span><input name="phone" type="tel" maxLength={30} defaultValue={profile.phone} autoComplete="tel" className={fieldCls} dir="ltr" /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className={label}>{p.language}</span>
              <select name="language" defaultValue={profile.locale} className={fieldCls}>{locales.map((l) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}</select></label>
            <label className="block"><span className={label}>{p.timezone}</span>
              <select name="timezone" defaultValue={profile.timezone} className={fieldCls} dir="ltr">{[...new Set([profile.timezone, ...TIMEZONES])].map((z) => <option key={z}>{z}</option>)}</select></label>
          </div>
          <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-medium text-parchment">{p.save}</button>
        </form>
        <aside className="space-y-6">
          <div className="rounded-[24px] bg-parchment-100/70 p-6 hairline">
            <h2 className="flex items-center gap-2 font-display text-[1.2rem] text-ink"><KeyRound className="h-5 w-5 text-gold-600" />{p.security}</h2>
            <p className="mt-2 text-[.9rem] leading-relaxed text-ink-600">{p.password}</p>
            <Link href={`/${locale}/connexion/nouveau-mot-de-passe`} className="mt-4 inline-flex rounded-full px-4 py-2 text-[.86rem] text-emerald hairline hover:bg-emerald/5">{p.changePassword}</Link>
          </div>
          <div id="donnees" className="rounded-[24px] bg-parchment p-6 hairline">
            <h2 className="flex items-center gap-2 font-display text-[1.2rem] text-ink"><ShieldCheck className="h-5 w-5 text-gold-600" />{g.title}</h2>
            <p className="mt-2 text-[.88rem] leading-relaxed text-ink-600">{g.lead}</p>
            {sp.req && <p role="status" className="mt-3 rounded-xl bg-emerald/[.08] px-3 py-2 text-[.84rem] text-emerald">{sp.req === "cancelled" ? g.cancelled : g.requested}</p>}
            <a href="/api/me/export" download className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald px-4 py-2.5 text-[.86rem] font-medium text-parchment"><Download className="h-4 w-4" />{g.export}</a>
            <p className="mt-1.5 text-[.76rem] text-ink-400">{g.exportHint}</p>
            <div className="mt-5 border-t border-gold/20 pt-4">
              {pending ? (
                <form action={cancelDeletion}>
                  <input type="hidden" name="locale" value={locale} />
                  <p className="text-[.85rem] text-[#9B3B2E]">{g.pending}</p>
                  <button className="mt-2 rounded-full px-4 py-2 text-[.84rem] text-emerald hairline hover:bg-emerald/5">{g.cancel}</button>
                </form>
              ) : (
                <form action={requestDeletion} className="space-y-2">
                  <input type="hidden" name="locale" value={locale} />
                  <p className="text-[.84rem] text-ink-600">{g.deleteLead}</p>
                  <textarea name="reason" maxLength={1000} rows={2} placeholder={g.reason} aria-label={g.reason} className={fieldCls} />
                  <ConfirmButton message={g.confirm} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.84rem] text-[#9B3B2E] hairline hover:bg-[#9B3B2E]/5"><Trash2 className="h-4 w-4" />{g.delete}</ConfirmButton>
                </form>
              )}
              <Link href={`/${locale}/confidentialite`} className="ink-link mt-4 inline-block text-[.8rem] text-ink-600">{g.policy}</Link>
            </div>
          </div>
        </aside>
      </section>
    </PublicShell>
  );
}
