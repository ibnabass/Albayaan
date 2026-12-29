import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getAllPlans } from "@/lib/pricing-server";
import { PricingEditor } from "@/components/admin/PricingEditor";
import { savePlan } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const { plans, demo } = await getAllPlans();
  return <PricingEditor plans={plans} t={t.admin.pricing} locale={locale} onSave={savePlan} demoNote={demo ? t.site.demo : undefined} />;
}
