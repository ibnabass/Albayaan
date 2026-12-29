import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Landmark } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/pricing";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ArchLine } from "@/components/site/Ornaments";

export const dynamic = "force-dynamic";

export default async function BankTransferPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ ref?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { ref } = await searchParams;
  const t = getMessages(locale);
  const supabase = await createClient();
  if (!supabase || !ref) redirect(`/${locale}/tarifs`);
  // RLS : l'utilisateur ne peut lire que ses propres paiements
  const { data: pay } = await supabase.from("payments").select("reference, amount_cents, currency, status").eq("reference", ref).single();
  if (!pay) redirect(`/${locale}/tarifs`);

  const rows: [string, string][] = [
    [t.payment.holder, env.bank.holder],
    [t.payment.iban, env.bank.iban || t.payment.toBeConfigured],
    [t.payment.bic, env.bank.bic || t.payment.toBeConfigured],
    [t.payment.amount, formatPrice(pay, locale)],
    [t.payment.reference, pay.reference],
  ];
  return (
    <>
      <SiteHeader locale={locale} t={t.site} />
      <main className="relative overflow-hidden px-5 py-16">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
        <div className="relative mx-auto max-w-lg">
          <div className="mx-auto grid h-[110px] w-[92px] place-items-center arch bg-emerald"><ArchLine className="text-gold/60" inset={6} /><Landmark className="h-9 w-9 text-gold" /></div>
          <h1 className="mt-6 text-center font-display text-[2.1rem] text-ink">{t.payment.transferTitle}</h1>
          <p className="mt-3 text-center text-ink-600">{t.payment.transferLead}</p>
          <dl className="relative mt-8 overflow-hidden rounded-[22px] bg-parchment shadow-leaf hairline">
            {rows.map(([k, v], i) => (
              <div key={k} className={`flex flex-wrap items-center justify-between gap-2 px-6 py-4 ${i < rows.length - 1 ? "hairline-b" : "bg-gold/10"}`}>
                <dt className="text-[.85rem] text-ink-400">{k}</dt>
                <dd className={`font-medium ${i === rows.length - 1 ? "font-display text-[1.3rem] text-emerald" : "text-ink"}`} dir="ltr">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-center"><Link href={`/${locale}/espace/inscriptions`} className="ink-link text-[.9rem] font-medium text-emerald">{t.mySpace.title}</Link></p>
        </div>
      </main>
      <SiteFooter locale={locale} t={t.site} />
    </>
  );
}
