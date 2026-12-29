import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { env } from "@/lib/env";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/ui";
import { ContactForm } from "@/components/contact/ContactForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr");
  return { title: t.site.nav.contact, description: t.contactPage.lead };
}

export default async function ContactPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ sujet?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { sujet } = await searchParams;
  const t = getMessages(locale);
  const c = t.contactPage;
  const rows: [typeof Mail, string, string, boolean][] = [
    [Mail, c.emailL, env.contact.email || c.toConfigure, Boolean(env.contact.email)],
    [Phone, c.phoneL, env.contact.phone || c.toConfigure, Boolean(env.contact.phone)],
    [MapPin, c.addressL, env.contact.address || c.toConfigure, Boolean(env.contact.address)],
    [Clock, c.hoursL, c.hours, true],
  ];

  return (
    <PublicShell locale={locale} current="contact">
      <PageHero kicker={c.kicker} title={c.title} lead={c.lead} watermark="تواصل" />
      <section className="mx-auto grid max-w-[1240px] gap-10 px-5 pb-24 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <h2 className="font-display text-[1.6rem] text-ink">{c.coordinates}</h2>
          <ul className="mt-6 space-y-4">
            {rows.map(([Icon, label, value, set]) => (
              <li key={label} className="flex items-center gap-4 rounded-2xl bg-parchment p-4 hairline">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald text-gold-300"><Icon className="h-4 w-4" /></span>
                <span className="min-w-0">
                  <span className="block text-[.78rem] text-ink-400">{label}</span>
                  {label === c.emailL && set
                    ? <a href={`mailto:${value}`} className="block truncate text-ink underline-offset-4 hover:underline" dir="ltr">{value}</a>
                    : <span className={`block ${set ? "text-ink" : "italic text-ink-400"}`} dir={label === c.phoneL && set ? "ltr" : undefined}>{value}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="arch relative mt-8 hidden h-64 w-52 bg-emerald lg:block" aria-hidden="true">
            <div className="zellige-light absolute inset-0 opacity-[.1]" />
            <span className="absolute inset-0 grid place-items-center font-amiri text-[3rem] text-gold/80">البيان</span>
          </div>
        </div>
        <ContactForm locale={locale} t={c} defaultSubject={sujet ? c.subjects.find((s) => s === sujet) : undefined} />
      </section>
    </PublicShell>
  );
}
