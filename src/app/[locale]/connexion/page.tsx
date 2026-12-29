import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ArchLine, Khatam } from "@/components/site/Ornaments";
import { signIn, sendMagicLink, requestPasswordReset } from "./actions";

export default async function LoginPage({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; e?: string; sent?: string; reset?: string; limited?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { next = `/${locale}/espace`, e, sent, reset, limited } = await searchParams;
  const t = getMessages(locale);
  const field = "w-full rounded-xl bg-parchment px-4 py-3.5 text-[16px] outline-none transition-colors hairline focus:border-emerald";
  return (
    <>
      <SiteHeader locale={locale} t={t.site} current="login" />
      <main className="relative overflow-hidden px-5 py-16">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
        <div className="relative mx-auto max-w-md">
          <div className="mx-auto grid h-[110px] w-[92px] place-items-center arch bg-emerald">
            <ArchLine className="text-gold/60" inset={6} />
            <Khatam className="h-10 w-10 text-gold" sw={1.3} />
          </div>
          <h1 className="mt-6 text-center font-display text-[2.2rem] text-ink">{t.auth.title}</h1>
          <p className="mt-2 text-center text-ink-600">{t.auth.lead}</p>

          {!hasSupabase() ? (
            <p className="mt-8 rounded-2xl bg-gold/10 p-5 text-center text-[.9rem] text-gold-600 hairline">{t.auth.notConfigured}</p>
          ) : (
            <form action={signIn} className="relative mt-8 rounded-[24px] bg-parchment p-7 shadow-leaf hairline">
              <span className="frame-gold" />
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="next" value={next} />
              <label className="relative block"><span className="mb-1.5 block text-[.85rem] text-ink-600">{t.auth.email}</span><input id="email" name="email" type="email" autoComplete="email" required className={field} /></label>
              <label className="relative mt-4 block"><span className="mb-1.5 block text-[.85rem] text-ink-600">{t.auth.password}</span><input id="password" name="password" type="password" autoComplete="current-password" className={field} /></label>
              {(e || limited) && <p role="alert" className="relative mt-3 text-[.85rem] text-[#9B3B2E]">{limited ? t.auth.tooMany : e === "2" ? t.auth.emailInvalid : t.auth.error}</p>}
              {(sent || reset) && <p role="status" className="relative mt-3 text-[.85rem] text-emerald">{reset ? t.auth.resetSent : t.auth.magicSent}</p>}
              <button className="relative mt-6 w-full rounded-full bg-emerald py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700">{t.auth.submit}</button>
              <button formAction={sendMagicLink} formNoValidate className="relative mt-3 w-full rounded-full py-3 text-[.9rem] font-medium text-emerald hairline hover:bg-emerald/5">{t.auth.magic}</button>
              <button formAction={requestPasswordReset} formNoValidate className="relative mt-4 block w-full text-center text-[.85rem] text-ink-600 underline decoration-gold/50 underline-offset-4 hover:text-emerald">{t.auth.forgot}</button>
            </form>
          )}
        </div>
      </main>
      <SiteFooter locale={locale} t={t.site} />
    </>
  );
}
