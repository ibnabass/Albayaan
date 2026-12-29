/** Liste des conversations (colonne de gauche de la messagerie) */
import Link from "next/link";
import { Headset, PenSquare, Users } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { formatDate, formatTime } from "@/lib/l10n";
import { conversationTitle, type ConversationSummary } from "@/lib/comm/types";

function when(iso: string, locale: Locale, tz: string) {
  const d = new Date(iso);
  return Date.now() - d.getTime() < 20 * 3600e3 ? formatTime(iso, locale, tz) : formatDate(iso, locale, { day: "numeric", month: "short", timeZone: tz });
}

export function Inbox({ list, current, locale, t, tz }: { list: ConversationSummary[]; current?: string; locale: Locale; t: Messages; tz: string }) {
  const m = t.comm.msg;
  return (
    <aside className="flex min-h-0 flex-col rounded-[24px] bg-parchment hairline">
      <div className="flex items-center justify-between gap-3 p-4 hairline-b">
        <h2 className="font-display text-[1.25rem] text-ink">{m.title}</h2>
        <Link href={`/${locale}/messages/nouveau`} className="inline-flex items-center gap-1.5 rounded-full bg-emerald px-3.5 py-2 text-[.82rem] font-medium text-parchment"><PenSquare className="h-4 w-4" />{m.new}</Link>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto p-2">
        {list.map((c) => {
          const title = conversationTitle(c, t);
          const active = c.id === current;
          return (
            <li key={c.id}>
              <Link href={`/${locale}/messages/${c.id}`} aria-current={active ? "page" : undefined}
                className={`flex gap-3 rounded-2xl p-3 transition-colors ${active ? "bg-emerald/[.07]" : "hover:bg-parchment-100/70"}`}>
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-[1.05rem] ${c.kind === "direct" ? "bg-emerald/[.09] text-emerald" : c.kind === "group" ? "bg-gold/[.12] text-gold-600" : "bg-ink text-gold-300"}`}>
                  {c.kind === "group" ? <Users className="h-5 w-5" /> : c.kind === "support" ? <Headset className="h-5 w-5" /> : title.replace(/^(Oustaza?|Pr\.?)\s+/i, "").slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`truncate text-[.93rem] ${c.unread ? "font-semibold text-ink" : "text-ink"}`}>{title}</span>
                    <span className={`shrink-0 text-[.72rem] ${c.unread ? "text-gold-600" : "text-ink-400"}`}>{when(c.last_message_at, locale, tz)}</span>
                  </span>
                  {c.subject && c.kind !== "support" && <span className="block truncate text-[.76rem] text-gold-600">{c.subject}</span>}
                  <span className="flex items-center gap-2">
                    <span dir="auto" className="min-w-0 flex-1 truncate text-[.82rem] text-ink-600">{c.last_sender ? `${c.last_sender.split(" ").slice(-2).join(" ")} : ` : `${m.you} : `}{c.last_body}</span>
                    {c.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[.68rem] font-bold text-ink" dir="ltr">{c.unread}</span>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
        {!list.length && <li className="p-6 text-center text-[.9rem] text-ink-400">{m.empty}</li>}
      </ul>
    </aside>
  );
}
