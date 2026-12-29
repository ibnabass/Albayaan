import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, Check, Landmark, MessageSquareText, Plus } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getPrograms } from "@/lib/content/queries";
import { getMyEnrolments } from "@/lib/enrolment/queries";
import { STATUS_TONE, type EnrolmentStatus } from "@/lib/enrolment/types";
import { formatDate, pick } from "@/lib/l10n";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Seats } from "@/components/site/Ornaments";
import { PageHero, SampleNote } from "@/components/ui";
import { SpaceTabs } from "@/components/scheduling/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").mySpace.title, robots: { index: false } };
}

const STEP: Record<EnrolmentStatus, number> = { pending_payment: 1, awaiting_validation: 2, active: 4, rejected: 2, cancelled: 0 };

export default async function MyEnrolments({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  if (hasSupabase() && !(await getSessionUser())) redirect(`/${locale}/connexion?next=/${locale}/espace/inscriptions`);
  const t = getMessages(locale);
  const m = t.mySpace;
  const [{ list, demo }, programs] = await Promise.all([getMyEnrolments(), getPrograms()]);

  return (
    <PublicShell locale={locale}>
      <PageHero kicker={m.kicker} title={m.title} lead={m.lead}>
        <div><SpaceTabs locale={locale} t={t} current="enrolments" /></div>
        <Link href={`/${locale}/inscription`} className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-3 font-medium text-parchment shadow-leaf hover:bg-emerald-700"><Plus className="h-4 w-4" />{m.new}</Link>
      </PageHero>
      <section className="mx-auto max-w-[1000px] space-y-6 px-5 pb-24">
        {demo && <SampleNote>{m.demo}</SampleNote>}
        {list.length === 0 && (
          <div className="rounded-[24px] bg-parchment-100 p-10 text-center">
            <p className="text-ink-600">{m.empty}</p>
            <Link href={`/${locale}/inscription`} className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-3 font-medium text-parchment">{m.start}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
          </div>
        )}
        {list.map((e) => {
          const program = programs.find((p) => p.slug === e.program_slug);
          const step = STEP[e.status];
          return (
            <article key={e.id} className="relative overflow-hidden rounded-[26px] bg-parchment p-6 shadow-leaf hairline sm:p-8">
              <span className="frame-gold" />
              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[.8rem] text-ink-400">{formatDate(e.created_at, locale)} · {e.learner_name}</p>
                    <h2 className="mt-1 font-display text-[1.6rem] text-ink">{pick(program?.title, locale) || e.program_slug}</h2>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[.8rem] font-semibold ${STATUS_TONE[e.status]}`}>{m.status[e.status]}</span>
                </div>
                <ol className="mt-6 grid grid-cols-4 gap-2" aria-label={m.title}>
                  {m.timeline.map((label, i) => (
                    <li key={label} className="text-[.76rem]">
                      <span className={`mb-2 block h-1 rounded-full ${i < step ? "bg-emerald" : i === step ? "bg-gold" : "bg-gold/20"}`} />
                      <span className={i <= step ? "text-ink" : "text-ink-400"}>{i < step && <Check className="me-1 inline h-3 w-3 text-emerald" />}{label}</span>
                    </li>
                  ))}
                </ol>
                <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[.9rem]">
                  <div><dt className="text-[.76rem] text-ink-400">{m.level}</dt><dd className="text-ink">{t.common.levels[(e.confirmed_level ?? e.requested_level) - 1]}</dd></div>
                  <div><dt className="text-[.76rem] text-ink-400">{t.enrol.format.formatTitle}</dt><dd className="flex items-center gap-2 text-emerald"><Seats format={e.format} /><span className="text-ink">{t.common.formats[e.format]}</span></dd></div>
                  {e.group_name && <div><dt className="text-[.76rem] text-ink-400">{m.group}</dt><dd className="text-ink">{e.group_name}</dd></div>}
                </dl>
                {e.status === "pending_payment" && e.payment_method === "bank_transfer" && e.payment_reference && (
                  <Link href={`/${locale}/paiement/virement?ref=${e.payment_reference}`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 text-[.9rem] font-medium text-ink hover:bg-gold-300">
                    <Landmark className="h-4 w-4" />{m.payNow} · <span dir="ltr">{e.payment_reference}</span>
                  </Link>
                )}
                {e.admin_note && <p className="mt-6 flex items-start gap-3 rounded-xl bg-parchment-100 p-4 text-[.9rem] text-ink-600"><MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" /><span><strong className="font-medium text-ink">{m.note} : </strong>{e.admin_note}</span></p>}
              </div>
            </article>
          );
        })}
      </section>
    </PublicShell>
  );
}
