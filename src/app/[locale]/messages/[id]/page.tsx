import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Info, Radio } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/l10n";
import { dayOf } from "@/lib/scheduling/time";
import { getConversations, getThread } from "@/lib/comm/queries";
import { DEMO_ME } from "@/lib/comm/sample";
import { conversationTitle } from "@/lib/comm/types";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { Inbox } from "@/components/comm/Inbox";
import { Composer } from "@/components/comm/Composer";

export const dynamic = "force-dynamic";

export default async function ThreadPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ demo?: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const m = t.comm.msg;
  const user = await getSessionUser();
  if (hasSupabase() && !user) redirect(`/${locale}/connexion?next=/${locale}/messages/${id}`);
  const thread = await getThread(id);           // marque aussi la conversation comme lue
  if (!thread) notFound();
  const list = await getConversations();
  const me = user?.id ?? DEMO_ME;
  const tz = user?.timezone ?? "Europe/Paris";
  const summary = list.find((c) => c.id === id);
  const title = conversationTitle(summary ?? { kind: thread.kind, subject: thread.subject, group_name: thread.group_name, participants: thread.members.filter((x) => x.id !== me).map((x) => x.name).join(", ") }, t);

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[1240px] px-5 pb-16 pt-8">
        {!hasSupabase() && <p className="mb-4"><SampleNote>{t.sched.demo}</SampleNote></p>}
        {sp.demo && <p className="mb-4 flex items-center gap-2 rounded-xl bg-gold/10 px-4 py-3 text-[.9rem] text-gold-600"><Info className="h-4 w-4" />{t.sched.demo}</p>}
        <div className="grid gap-6 lg:h-[calc(100vh-150px)] lg:min-h-[560px] lg:grid-cols-[380px_1fr]">
          <div className="hidden min-h-0 lg:flex"><Inbox list={list} current={id} locale={locale} t={t} tz={tz} /></div>
          <article className="flex min-h-[70vh] flex-col overflow-hidden rounded-[24px] bg-parchment hairline lg:min-h-0">
            <header className="flex items-center gap-3 p-4 hairline-b">
              <Link href={`/${locale}/messages`} className="grid h-9 w-9 place-items-center rounded-full hairline lg:hidden" aria-label={m.back}><ArrowLeft className={`h-4 w-4 ${Flip}`} /></Link>
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-[1.3rem] text-ink">{title}</h1>
                <p className="truncate text-[.78rem] text-ink-400">{m.kinds[thread.kind]}{thread.subject && thread.kind !== "support" ? ` · ${thread.subject}` : ""} · {thread.members.map((x) => (x.id === me ? m.you : x.name)).join(", ")}</p>
              </div>
              {hasSupabase() && <span className="hidden items-center gap-1.5 text-[.72rem] text-emerald sm:inline-flex"><Radio className="h-3.5 w-3.5" />{m.live}</span>}
            </header>
            <ol className="flex min-h-0 flex-1 flex-col-reverse gap-1 overflow-y-auto p-4 sm:p-6" aria-live="polite">
              {[...thread.messages].reverse().map((msg, i, arr) => {
                const mine = msg.sender_id === me;
                const prev = arr[i + 1];
                const newDay = !prev || dayOf(new Date(prev.created_at), tz) !== dayOf(new Date(msg.created_at), tz);
                const sameAuthor = prev && prev.sender_id === msg.sender_id && !newDay;
                return (
                  <li key={msg.id} className="flex flex-col">
                    {newDay && <p className="my-3 self-center rounded-full bg-parchment-100 px-3 py-1 text-[.72rem] text-ink-400">{formatDate(msg.created_at, locale, { weekday: "long", day: "numeric", month: "long", timeZone: tz })}</p>}
                    <div className={`flex max-w-[85%] flex-col ${mine ? "items-end self-end" : "items-start self-start"} ${sameAuthor ? "" : "mt-2"}`}>
                      {!mine && !sameAuthor && thread.members.length > 2 && <span className="mb-1 px-2 text-[.74rem] font-medium text-gold-600">{msg.sender}</span>}
                      <p dir="auto" className={`whitespace-pre-line rounded-[20px] px-4 py-2.5 text-[.95rem] leading-relaxed ${mine ? "rounded-ee-md bg-emerald text-parchment" : "rounded-es-md bg-parchment-100 text-ink hairline"}`}>{msg.body}</p>
                      <span className="mt-0.5 px-2 text-[.68rem] text-ink-400" dir="ltr">{formatTime(msg.created_at, locale, tz)}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
            <Composer conversationId={id} locale={locale} t={{ placeholder: m.placeholder, send: m.send, demo: t.sched.demo, empty: m.errors.empty, generic: m.errors.generic }} />
          </article>
        </div>
      </section>
    </PublicShell>
  );
}
