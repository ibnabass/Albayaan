import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ArchLine } from "@/components/site/Ornaments";

export default async function PaymentSuccess({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  return (
    <>
      <SiteHeader locale={locale} t={t.site} />
      <main className="relative overflow-hidden px-5 py-20 text-center">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
        <div className="relative mx-auto max-w-lg">
          <div className="mx-auto grid h-[110px] w-[92px] place-items-center arch bg-emerald"><ArchLine className="text-gold/60" inset={6} /><Check className="h-10 w-10 text-gold" /></div>
          <h1 className="mt-6 font-display text-[2.2rem] text-ink">{t.payment.successTitle}</h1>
          <p className="mt-3 text-ink-600">{t.payment.successLead}</p>
          <Link href={`/${locale}/espace/inscriptions`} className="mt-8 inline-flex rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700">{t.mySpace.title}</Link>
        </div>
      </main>
      <SiteFooter locale={locale} t={t.site} />
    </>
  );
}
