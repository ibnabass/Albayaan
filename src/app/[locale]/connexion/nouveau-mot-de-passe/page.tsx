import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, KeyRound } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ArchLine, Khatam } from "@/components/site/Ornaments";
import { updatePassword } from "../actions";

export const metadata: Metadata = { robots: { index: false } };

export default async function NewPassword({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ ok?: string; err?: string; demo?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { ok, err, demo } = await searchParams;
  const t = getMessages(locale);
  const a = t.auth;
  const live = hasSupabase();
  const user = live ? await getSessionUser() : null;
  const field = "w-full rounded-xl bg-parchment px-4 py-3.5 text-[16px] outline-none transition-colors hairline focus:border-emerald";
  const errMsg = err === "short" ? a.errShort : err === "match" ? a.errMatch : err === "same" ? a.errSame : err ? a.errGeneric : null;

  return (
    <>
      <SiteHeader locale={locale} t={t.site} current="login" />
      <main id="contenu" className="relative overflow-hidden px-5 py-16">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
        <div className="relative mx-auto max-w-md">
          <div className="mx-auto grid h-[110px] w-[92px] place-items-center arch bg-emerald">
            <ArchLine className="text-gold/60" inset={6} />
            <Khatam className="h-10 w-10 text-gold" sw={1.3} />
          </div>
          <h1 className="mt-6 text-center font-display text-[2.1rem] text-ink">{a.newTitle}</h1>
          <p className="mt-2 text-center text-ink-600">{a.newLead}</p>

          {ok ? (
            <div className="mt-8 rounded-[24px] bg-emerald/[.06] p-6 text-center hairline">
              <p className="flex items-center justify-center gap-2 text-emerald"><Check className="h-5 w-5" />{a.changed}</p>
              <Link href={`/${locale}/espace`} className="mt-5 inline-flex rounded-full bg-emerald px-6 py-3 font-medium text-parchment">{a.toSpace}</Link>
            </div>
          ) : live && !user ? (
            <div className="mt-8 rounded-[24px] bg-gold/10 p-6 text-center text-[.92rem] text-gold-600 hairline">
              <p>{a.linkExpired}</p>
              <Link href={`/${locale}/connexion`} className="mt-4 inline-flex rounded-full px-5 py-2.5 font-medium text-emerald hairline">{a.backToLogin}</Link>
            </div>
          ) : (
            <form action={updatePassword} className="relative mt-8 rounded-[24px] bg-parchment p-7 shadow-leaf hairline">
              <span className="frame-gold" />
              <input type="hidden" name="locale" value={locale} />
              {user?.email && <input type="email" name="username" autoComplete="username" value={user.email} readOnly hidden />}
              <label className="relative block"><span className="mb-1.5 block text-[.85rem] text-ink-600">{a.newPassword}</span>
                <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={field} /></label>
              <label className="relative mt-4 block"><span className="mb-1.5 block text-[.85rem] text-ink-600">{a.confirm}</span>
                <input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={field} /></label>
              <p className="relative mt-2 text-[.8rem] text-ink-400">{a.rule}</p>
              {errMsg && <p role="alert" className="relative mt-3 text-[.85rem] text-[#9B3B2E]">{errMsg}</p>}
              {(demo || !live) && <p className="relative mt-3 text-[.85rem] text-gold-600">{a.notConfigured}</p>}
              <button className="relative mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700"><KeyRound className="h-4 w-4" />{a.save}</button>
            </form>
          )}
        </div>
      </main>
      <SiteFooter locale={locale} t={t.site} />
    </>
  );
}
