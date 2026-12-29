"use client";
/** Icônes Messages et Notifications de l'en-tête, avec compteurs mis à jour en direct (Supabase Realtime). */
import Link from "next/link";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Bell, MessageSquare } from "lucide-react";

export type CommCounts = { notifications: number; messages: number; userId: string | null };

export function useLiveCounts(initial: CommCounts) {
  const [c, setC] = useState(initial);
  useEffect(() => setC(initial), [initial.notifications, initial.messages]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key || !initial.userId) return;
    const sb = createBrowserClient(url, key);
    const ch = sb.channel(`comm-${initial.userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${initial.userId}` },
        (p) => { if ((p.new as { kind?: string }).kind !== "message") setC((x) => ({ ...x, notifications: x.notifications + 1 })); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" },
        (p) => { if ((p.new as { sender_id?: string }).sender_id !== initial.userId) setC((x) => ({ ...x, messages: x.messages + 1 })); })
      .subscribe();
    return () => { void sb.removeChannel(ch); };
  }, [initial.userId]);
  return c;
}

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return <span aria-hidden="true" className="absolute -end-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[.66rem] font-bold leading-none text-ink ring-2 ring-parchment" dir="ltr">{n > 99 ? "99+" : n}</span>;
}

export function CommIcons({ locale, counts, labels, className = "" }: { locale: string; counts: CommCounts; labels: { bell: string; inbox: string }; className?: string }) {
  const c = useLiveCounts(counts);
  return (
    <div className={`items-center gap-1 ${className}`}>
      <Link href={`/${locale}/messages`} title={labels.inbox}
        className="relative grid h-10 w-10 place-items-center rounded-full text-emerald hover:bg-emerald/5"><MessageSquare className="h-[18px] w-[18px]" aria-hidden="true" />
        <span className="sr-only">{labels.inbox}{c.messages ? ` (${c.messages})` : ""}</span><Badge n={c.messages} /></Link>
      <Link href={`/${locale}/notifications`} title={labels.bell}
        className="relative grid h-10 w-10 place-items-center rounded-full text-emerald hover:bg-emerald/5"><Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        <span className="sr-only">{labels.bell}{c.notifications ? ` (${c.notifications})` : ""}</span><Badge n={c.notifications} /></Link>
    </div>
  );
}
