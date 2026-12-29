import { notFound } from "next/navigation";
import { Check, X } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { createClient } from "@/lib/supabase/server";
import { formatPrice, pick, type L10n } from "@/lib/pricing";
import { decidePayment } from "./actions";

export const dynamic = "force-dynamic";

type Row = { id: string; reference: string; amount_cents: number; currency: string; created_at: string; profiles: { full_name: string | null } | null; price_plans: { label: L10n } | null };

export default async function AdminTransfers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale).admin.payments;
  const supabase = await createClient();
  const { data } = supabase
    ? await supabase.from("payments").select("id, reference, amount_cents, currency, created_at, profiles!payments_user_id_fkey(full_name), price_plans(label)")
        .eq("status", "awaiting_validation").order("created_at")
    : { data: [] };
  const rows = (data ?? []) as unknown as Row[];
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { dateStyle: "medium" });

  return (
    <section>
      <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{t.title}</h1>
      <p className="mt-1 text-ink-600">{t.lead}</p>
      <div className="mt-8 overflow-hidden rounded-[22px] bg-parchment hairline">
        {rows.length === 0 && <p className="p-10 text-center text-ink-400">{t.empty}</p>}
        <ul>
          {rows.map((r) => (
            <li key={r.id} className="grid items-center gap-3 px-5 py-4 hairline-b last:border-0 sm:grid-cols-[1.2fr_1fr_.8fr_.8fr_auto]">
              <span><span className="block font-medium text-ink">{r.profiles?.full_name ?? "—"}</span><span className="text-[.78rem] text-ink-400">{fmt.format(new Date(r.created_at))}</span></span>
              <span className="text-[.9rem] text-ink-600">{pick(r.price_plans?.label, locale)}</span>
              <span className="font-display text-[1.1rem] text-emerald" dir="ltr">{formatPrice(r, locale)}</span>
              <span className="font-mono text-[.85rem] text-ink" dir="ltr">{r.reference}</span>
              <form action={decidePayment} className="flex gap-2">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="locale" value={locale} />
                <button name="decision" value="validate" className="flex items-center gap-1.5 rounded-full bg-emerald px-4 py-2 text-[.82rem] font-medium text-parchment hover:bg-emerald-700"><Check className="h-3.5 w-3.5" />{t.validate}</button>
                <button name="decision" value="reject" className="flex items-center gap-1.5 rounded-full px-4 py-2 text-[.82rem] font-medium text-ink-600 hairline hover:bg-parchment-100"><X className="h-3.5 w-3.5" />{t.reject}</button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
