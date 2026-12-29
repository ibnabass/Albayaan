import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getActivePlans } from "@/lib/pricing-server";
import { getSessionUser } from "@/lib/auth";
import { PricingGrid } from "@/components/pricing/PricingGrid";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

// Les tarifs changent depuis l'administration : rendu à chaque requête (revalidatePath après modification)
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr");
  return { title: t.site.nav.pricing, description: t.pricing.lead };
}

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const [{ plans, demo }, user] = await Promise.all([getActivePlans(), getSessionUser()]);
  return (
    <>
      <SiteHeader locale={locale} t={t.site} isAdmin={user?.role === "admin"} isAuthed={Boolean(user)} current="pricing" />
      <main><PricingGrid plans={plans} locale={locale} t={t.pricing} demoNote={demo ? t.site.demo : undefined} /></main>
      <SiteFooter locale={locale} t={t.site} />
    </>
  );
}
