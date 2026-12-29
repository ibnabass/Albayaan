import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ClipboardCheck, Hourglass, Landmark, Mail, Users } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { createClient } from "@/lib/supabase/server";
import { getEnrolments } from "@/lib/enrolment/queries";
import { STATUS_TONE } from "@/lib/enrolment/types";
import { formatDate } from "@/lib/l10n";
import { Flip } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminDashboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const a = t.admin.dashboard;
  const { list, demo } = await getEnrolments();
  const s = await createClient();
  const [transfers, messages] = s
    ? await Promise.all([
        s.from("payments").select("id", { count: "exact", head: true }).eq("status", "awaiting_validation").then((r) => r.count ?? 0),
        s.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new").then((r) => r.count ?? 0),
      ])
    : [list.filter((e) => e.payment_status === "awaiting_validation").length, 0];

  const cards = [
    { label: a.toValidate, value: list.filter((e) => e.status === "awaiting_validation").length, href: `/${locale}/admin/inscriptions?statut=awaiting_validation`, icon: ClipboardCheck, hi: true },
    { label: a.awaitingPay, value: list.filter((e) => e.status === "pending_payment").length, href: `/${locale}/admin/inscriptions?statut=pending_payment`, icon: Hourglass },
    { label: a.transfers, value: transfers, href: `/${locale}/admin/paiements`, icon: Landmark },
    { label: a.active, value: list.filter((e) => e.status === "active").length, href: `/${locale}/admin/inscriptions?statut=active`, icon: Users },
    { label: a.messages, value: messages, href: `/${locale}/admin/messages`, icon: Mail },
  ];

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{a.title}</h1>
          <p className="mt-1 text-ink-600">{a.lead}</p>
        </div>
        {demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(({ label, value, href, icon: Icon, hi }) => (
          <Link key={label} href={href} className={`group relative overflow-hidden rounded-[22px] p-5 transition-all hover:-translate-y-0.5 hover:shadow-leaf ${hi ? "bg-emerald text-parchment" : "bg-parchment hairline"}`}>
            {hi && <div className="zellige-light pointer-events-none absolute inset-0 opacity-[.08]" />}
            <Icon className={`relative h-5 w-5 ${hi ? "text-gold-300" : "text-gold-600"}`} />
            <p className="relative mt-5 font-display text-[2.4rem] leading-none" dir="ltr" style={{ textAlign: "start" }}>{value}</p>
            <p className={`relative mt-2 text-[.86rem] ${hi ? "text-parchment/80" : "text-ink-600"}`}>{label}</p>
          </Link>
        ))}
      </div>
      <div className="mt-10 overflow-hidden rounded-[22px] bg-parchment hairline">
        <div className="flex items-center justify-between px-5 py-4 hairline-b">
          <h2 className="font-display text-[1.3rem] text-ink">{a.latest}</h2>
          <Link href={`/${locale}/admin/inscriptions`} className="inline-flex items-center gap-1.5 text-[.86rem] font-medium text-emerald">{a.open}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
        </div>
        <ul>
          {list.slice(0, 6).map((e) => (
            <li key={e.id}>
              <Link href={`/${locale}/admin/inscriptions?id=${e.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5 hairline-b last:border-0 hover:bg-parchment-100 sm:grid-cols-[1.2fr_1fr_auto]">
                <span className="font-medium text-ink">{e.learner_name}</span>
                <span className="hidden text-[.84rem] text-ink-400 sm:block">{formatDate(e.created_at, locale)}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[.74rem] font-semibold ${STATUS_TONE[e.status]}`}>{t.mySpace.status[e.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
