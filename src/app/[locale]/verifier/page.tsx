import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/ui";
import { fieldCls } from "@/components/scheduling/ui";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getMessages(isLocale(locale) ? locale : "fr").certs.verify.title };
}

async function go(form: FormData) {
  "use server";
  const l = String(form.get("locale") ?? "");
  const code = String(form.get("code") ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 12);
  redirect(`/${isLocale(l) ? l : "fr"}/verifier/${code || "-"}`);
}

export default async function Verify({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const v = getMessages(locale).certs.verify;
  return (
    <PublicShell locale={locale}>
      <PageHero kicker="Al-Bayan" title={v.title} lead={v.lead} />
      <section className="mx-auto max-w-[560px] px-5 pb-24">
        <form action={go} className="flex gap-2 rounded-[22px] bg-parchment p-3 hairline">
          <input type="hidden" name="locale" value={locale} />
          <input name="code" required minLength={6} maxLength={14} placeholder={v.placeholder} aria-label={v.placeholder} autoComplete="off" className={`${fieldCls} flex-1 uppercase tracking-[.2em]`} dir="ltr" />
          <button className="inline-flex items-center gap-2 rounded-full bg-emerald px-5 py-2.5 font-medium text-parchment"><ShieldCheck className="h-4 w-4" />{v.submit}</button>
        </form>
      </section>
    </PublicShell>
  );
}
