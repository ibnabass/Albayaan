import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getDisciplines, getPrograms } from "@/lib/content/queries";
import { getActivePlans } from "@/lib/pricing-server";
import { getPlacementQuestions } from "@/lib/enrolment/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero, SampleNote } from "@/components/ui";
import { EnrolmentWizard } from "@/components/enrolment/EnrolmentWizard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr");
  return { title: t.enrol.kicker, description: t.enrol.lead, robots: { index: false } };
}

export default async function EnrolPage({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ formule?: string; paiement?: string; programme?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const initial = await searchParams;
  const t = getMessages(locale);
  const [user, disciplines, programs, { plans, demo }, arabic, quran, sciences] = await Promise.all([
    getSessionUser(), getDisciplines(), getPrograms(), getActivePlans(),
    getPlacementQuestions("arabic"), getPlacementQuestions("quran"), getPlacementQuestions("islamic_sciences"),
  ]);

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={t.enrol.kicker} title={t.enrol.title} lead={t.enrol.lead} watermark="التسجيل">
        {demo && <p className="mt-4"><SampleNote>{t.site.demo}</SampleNote></p>}
      </PageHero>
      <div className="mx-auto max-w-[1240px] px-5 pb-24">
        <EnrolmentWizard
          locale={locale} t={t} authReady={hasSupabase()}
          user={user ? { email: user.email, fullName: user.fullName } : null}
          disciplines={disciplines} programs={programs}
          plans={plans.filter((p) => p.product === "course" && p.is_active)}
          questions={{ arabic, quran, islamic_sciences: sciences }}
          initial={initial}
        />
      </div>
    </PublicShell>
  );
}
