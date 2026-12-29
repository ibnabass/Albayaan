"use client";
/** Zone de réponse + rafraîchissement en direct du fil (Supabase Realtime, filtré par la RLS) */
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { Info, Loader2, Send } from "lucide-react";
import { sendMessage } from "@/app/[locale]/messages/actions";

export function Composer({ conversationId, locale, t }: { conversationId: string; locale: string; t: { placeholder: string; send: string; demo: string; empty: string; generic: string } }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    const sb = createBrowserClient(url, key);
    const ch = sb.channel(`conv-${conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, () => router.refresh())
      .subscribe();
    return () => { void sb.removeChannel(ch); };
  }, [conversationId, router]);

  function submit() {
    if (!text.trim()) { setNote(t.empty); return; }
    start(async () => {
      const r = await sendMessage(conversationId, text, locale);
      if (r.status === "ok") { setText(""); setNote(""); router.refresh(); }
      else setNote(r.status === "demo" ? t.demo : r.status === "empty" ? t.empty : t.generic);
    });
  }

  return (
    <div className="bg-parchment/95 p-3 backdrop-blur hairline-t sm:p-4">
      {note && <p role="status" className="mb-2 flex items-center gap-2 text-[.82rem] text-gold-600"><Info className="h-4 w-4" />{note}</p>}
      <div className="flex items-end gap-2">
        <textarea ref={area} dir="auto" rows={1} value={text} maxLength={4000} placeholder={t.placeholder} aria-label={t.placeholder}
          onChange={(e) => { setText(e.target.value); e.target.style.height = "auto"; e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`; }}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); } }}
          className="max-h-[180px] min-h-[46px] flex-1 resize-none rounded-2xl bg-parchment-100/70 px-4 py-3 text-[16px] leading-snug outline-none hairline focus:border-emerald sm:text-[.95rem]" />
        <button type="button" onClick={submit} disabled={pending} aria-label={t.send}
          className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-emerald text-parchment disabled:opacity-60">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}</button>
      </div>
    </div>
  );
}
