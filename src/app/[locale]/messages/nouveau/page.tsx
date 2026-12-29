import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertTriangle, ArrowLeft, Send } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getContacts } from "@/lib/comm/queries";
import { getGroups } from "@/lib/scheduling/queries";
import { DEMO_TEACHER_SLUG } from "@/lib/scheduling/sample";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip, Kicker } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";
import { startConversation } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewMessage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ to?: string; err?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getMessages(locale);
  const m = t.comm.msg;
  const user = await getSessionUser();
  if (hasSupabase() && !user) redirect(`/${locale}/connexion?next=/${locale}/messages/nouveau`);
  const contacts = await getContacts();
  // Groupes dont on est l'enseignant (ou tous pour l'admin) : message à tout le groupe
  const { list: groups, demo } = await getGroups();
  const teachGroups = !user ? [] : user.role === "admin" ? groups : user.role === "teacher" ? groups.filter((g) => g.teacher_id === user.id) : [];
  const demoGroups = demo && sp.to?.startsWith("group:") ? groups.filter((g) => g.teacher_slug === DEMO_TEACHER_SLUG) : [];
  const allGroups = [...teachGroups, ...demoGroups];
  const roleLabel = (r: string) => (r === "teacher" ? t.site.nav.teacher : r === "parent" ? t.comm.admin.audiences.parents : t.comm.admin.audiences.learners);
  const label = "mb-1.5 block text-[.8rem] text-ink-600";

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[760px] px-5 pb-24 pt-10">
        <Link href={`/${locale}/messages`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{m.back}</Link>
        <div className="mt-6"><Kicker>{t.comm.inbox}</Kicker></div>
        <h1 className="font-display text-[clamp(2rem,4vw,2.6rem)] text-ink">{m.new}</h1>
        {!hasSupabase() && <p className="mt-3"><SampleNote>{t.sched.demo}</SampleNote></p>}
        <form action={startConversation} className="mt-8 space-y-4 rounded-[24px] bg-parchment p-7 hairline">
          {sp.err && <p role="alert" className="flex items-center gap-2 rounded-xl bg-[#9B3B2E]/[.07] px-4 py-3 text-[.9rem] text-[#9B3B2E]"><AlertTriangle className="h-4 w-4" />{m.errors[sp.err as keyof typeof m.errors] ?? m.errors.generic}</p>}
          <input type="hidden" name="locale" value={locale} />
          <label className="block"><span className={label}>{m.to}</span>
            <select name="to" defaultValue={sp.to ?? (contacts[0] ? `user:${contacts[0].user_id}` : "admin")} className={fieldCls}>
              {contacts.length > 0 && <optgroup label={t.comm.admin.audience}>{contacts.map((c) => <option key={c.user_id} value={`user:${c.user_id}`}>{c.name} — {roleLabel(c.role)}{c.context ? ` · ${c.context}` : ""}</option>)}</optgroup>}
              {allGroups.length > 0 && <optgroup label={m.toGroup}>{allGroups.map((g) => <option key={g.id} value={`group:${g.id}`}>{m.toGroup} · {g.name}</option>)}</optgroup>}
              <option value="admin">{m.toAdmin}</option>
            </select></label>
          {!contacts.length && user?.role === "learner" && <p className="text-[.8rem] text-ink-400">{m.noContacts}</p>}
          <label className="block"><span className={label}>{m.subject}</span><input dir="auto" name="subject" maxLength={160} className={fieldCls} /></label>
          <label className="block"><span className={label}>{m.body}</span><textarea dir="auto" name="body" required rows={6} maxLength={4000} className={fieldCls} /></label>
          <p className="text-[.78rem] text-ink-400">{m.rules}</p>
          <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-medium text-parchment"><Send className="h-4 w-4 rtl:-scale-x-100" />{m.send}</button>
        </form>
      </section>
    </PublicShell>
  );
}
