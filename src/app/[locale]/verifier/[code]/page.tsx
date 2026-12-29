import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { formatDate, pick } from "@/lib/l10n";
import { verifyCertificate } from "@/lib/exams/queries";
import { rateLimit } from "@/lib/ratelimit";
import { PublicShell } from "@/components/site/PublicShell";
import { Flip } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").certs.verify.title, robots: { index: false } };
}

export default async function VerifyResult({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const k = t.certs, v = k.verify;
  // 30 vérifications / 10 min / IP : empêche de parcourir les codes au hasard
  const limited = !(await rateLimit("verify"));
  const c = limited ? null : await verifyCertificate(decodeURIComponent(code));
  const state = !c ? "invalid" : c.revoked ? "revoked" : "valid";
  const Icon = state === "valid" ? ShieldCheck : state === "revoked" ? ShieldAlert : ShieldX;
  const tone = state === "valid" ? "bg-emerald text-parchment" : state === "revoked" ? "bg-gold text-ink" : "bg-[#9B3B2E] text-parchment";

  return (
    <PublicShell locale={locale}>
      <section className="mx-auto max-w-[680px] px-5 pb-24 pt-14">
        <Link href={`/${locale}/verifier`} className="ink-link inline-flex items-center gap-2 text-[.88rem] text-ink-600"><ArrowLeft className={`h-4 w-4 ${Flip}`} />{v.title}</Link>
        <div className="relative mt-8 overflow-hidden rounded-[28px] bg-parchment shadow-leaf hairline">
          <div className={`flex items-center gap-4 px-7 py-6 ${tone}`}>
            <Icon className="h-9 w-9 shrink-0" />
            <div><p className="font-display text-[1.6rem] leading-tight">{state === "valid" ? v.valid : state === "revoked" ? v.revoked : limited ? v.tooMany : v.invalid}</p>
              <p className="mt-0.5 text-[.84rem] opacity-80 tabular-nums" dir="ltr">{decodeURIComponent(code).toUpperCase()}</p></div>
          </div>
          {c && (
            <dl className="grid gap-x-8 gap-y-4 p-7 sm:grid-cols-2">
              <div><dt className="text-[.78rem] text-ink-400">{v.holder}</dt><dd className="font-display text-[1.4rem] text-ink">{c.learner_name}</dd></div>
              <div><dt className="text-[.78rem] text-ink-400">{k.serial}</dt><dd className="text-ink" dir="ltr">{c.serial}</dd></div>
              <div className="sm:col-span-2"><dt className="text-[.78rem] text-ink-400">{k.kind[c.kind]}</dt>
                <dd className="text-[1.05rem] text-emerald">{[c.kind === "level" && c.level_rank ? t.common.levels[c.level_rank - 1] : "", c.program_title ? pick(c.program_title, locale) : ""].filter(Boolean).join(" — ")}</dd></div>
              {c.mention && <div><dt className="text-[.78rem] text-ink-400">{k.mentionLabel}</dt><dd className="text-ink">{k.mention[c.mention]}</dd></div>}
              <div><dt className="text-[.78rem] text-ink-400">{k.issued}</dt><dd className="text-ink">{formatDate(c.issued_at, locale)}</dd></div>
            </dl>
          )}
        </div>
        {c && "sample" in c && <p className="mt-4"><SampleNote>{v.sample}</SampleNote></p>}
      </section>
    </PublicShell>
  );
}
