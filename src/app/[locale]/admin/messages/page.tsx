import { notFound } from "next/navigation";
import { Archive, Check, Reply } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/l10n";
import { SampleNote } from "@/components/ui";
import { setMessageStatus } from "../inscriptions/actions";

export const dynamic = "force-dynamic";
type Msg = { id: string; name: string; email: string; subject: string; message: string; locale: string; status: "new" | "answered" | "archived" | "spam"; created_at: string };

const SAMPLE: Msg[] = [
  { id: "s1", name: "Awa Ndiaye", email: "awa.ndiaye@example.com", subject: "Formations", message: "Bonjour, proposez-vous des cours collectifs le samedi matin pour le niveau Initiation ?", locale: "fr", status: "new", created_at: "2026-12-16T10:20:00Z" },
  { id: "s2", name: "عبد الرحمن", email: "a.rahman@example.com", subject: "المنبر", message: "هل تُسجَّل محاضرات المنبر ويمكن مشاهدتها لاحقًا؟", locale: "ar", status: "answered", created_at: "2026-12-14T17:05:00Z" },
];

export default async function AdminMessages({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const m = t.admin.messages;
  const s = await createClient();
  const list: Msg[] = s ? ((await s.from("contact_messages").select("*").neq("status", "spam").order("created_at", { ascending: false }).limit(100)).data as Msg[] ?? []) : SAMPLE;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{m.title}</h1><p className="mt-1 text-ink-600">{m.lead}</p></div>
        {!s && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <ul className="mt-8 space-y-4">
        {list.length === 0 && <li className="rounded-[22px] bg-parchment-100 p-10 text-center text-ink-400">{m.empty}</li>}
        {list.map((msg) => (
          <li key={msg.id} className={`rounded-[22px] bg-parchment p-6 hairline ${msg.status === "new" ? "ring-1 ring-gold/50" : "opacity-80"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium text-ink">{msg.name} <span className="text-[.84rem] font-normal text-ink-400" dir="ltr">· {msg.email}</span></p>
                <p className="text-[.8rem] text-ink-400">{formatDate(msg.created_at, locale)} · {msg.subject} · {msg.locale.toUpperCase()}</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-[.74rem] font-semibold ${msg.status === "new" ? "bg-gold/15 text-gold-600" : "bg-emerald/10 text-emerald"}`}>{m.statuses[msg.status]}</span>
            </div>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-ink" dir="auto">{msg.message}</p>
            <form action={setMessageStatus} className="mt-5 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={msg.id} /><input type="hidden" name="locale" value={locale} />
              <a href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`} className="inline-flex items-center gap-1.5 rounded-full bg-emerald px-4 py-2 text-[.84rem] font-medium text-parchment"><Reply className="h-3.5 w-3.5 rtl:-scale-x-100" />{m.reply}</a>
              {msg.status === "new" && <button name="status" value="answered" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[.84rem] font-medium text-emerald hairline"><Check className="h-3.5 w-3.5" />{m.markAnswered}</button>}
              <button name="status" value="archived" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[.84rem] text-ink-600 hairline"><Archive className="h-3.5 w-3.5" />{m.archive}</button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
