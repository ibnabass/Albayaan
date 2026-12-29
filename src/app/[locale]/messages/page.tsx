import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MessagesSquare } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getConversations } from "@/lib/comm/queries";
import { PublicShell } from "@/components/site/PublicShell";
import { Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { Inbox } from "@/components/comm/Inbox";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").comm.msg.title, robots: { index: false } };
}

export default async function MessagesHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const user = await getSessionUser();
  if (hasSupabase() && !user) redirect(`/${locale}/connexion?next=/${locale}/messages`);
  const list = await getConversations();
  const tz = user?.timezone ?? "Europe/Paris";
  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[1240px] px-5 pb-20 pt-10">
        <Kicker>{t.comm.inbox}</Kicker>
        <h1 className="font-display text-[clamp(2rem,4vw,2.8rem)] text-ink">{t.comm.msg.title}</h1>
        <p className="mt-1 text-ink-600">{t.comm.msg.lead}</p>
        {!hasSupabase() && <p className="mt-3"><SampleNote>{t.sched.demo}</SampleNote></p>}
        <div className="mt-8 grid gap-6 lg:h-[calc(100vh-260px)] lg:min-h-[520px] lg:grid-cols-[380px_1fr]">
          <Inbox list={list} locale={locale} t={t} tz={tz} />
          <div className="hidden place-items-center rounded-[24px] bg-parchment-100/50 p-10 text-center hairline lg:grid">
            <div><MessagesSquare className="mx-auto h-10 w-10 text-gold" /><p className="mt-3 text-ink-600">{t.comm.msg.choose}</p><p className="mx-auto mt-4 max-w-[46ch] text-[.82rem] text-ink-400">{t.comm.msg.rules}</p></div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
