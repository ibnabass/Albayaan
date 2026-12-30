import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { Messages } from "@/i18n/messages";
import type { Locale } from "@/i18n/config";
import { Logo } from "./Ornaments";

export function SiteFooter({ locale, t }: { locale: Locale; t: Messages["site"] }) {
  const L = (p: string) => `/${locale}${p}`;
  const cols: [string, [string, string][]][] = [
    [t.footer.academy, [[t.footer.about, L("#academie")], [t.nav.teachers, L("/enseignants")], [t.nav.news, L("/actualites")], [t.nav.contact, L("/contact")]]],
    [t.footer.learn, [[t.nav.programs, L("/formations")], [t.footer.placement, L("/inscription")], [t.nav.pricing, L("/tarifs")]]],
    [t.footer.resources, [[t.nav.library, L("/bibliotheque")], [t.nav.minbar, L("/al-minbar")], [t.nav.login, L("/connexion")], [t.footer.verify, L("/verifier")], [t.footer.fiqh, L("/fiqh")], [t.footer.heritage, L("/heritage")], [t.footer.zakat, L("/zakat")], [t.footer.app, L("/application")]]],
  ];
  return (
    <footer className="relative overflow-hidden bg-emerald-900 text-parchment">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
      <div className="relative mx-auto max-w-[1240px] px-5 pt-16">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo brand={t.brand} sub={t.subtitle} showLatin={locale !== "ar"} light />
            <p className="mt-6 max-w-xs font-display text-[1.3rem] italic leading-snug text-parchment/85">« {t.slogan} »</p>
            <p className="mt-3 max-w-xs text-[.82rem] text-parchment/60">{t.fullName}</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {cols.map(([h, links]) => (
              <div key={h}>
                <h2 className="font-display text-[1.05rem] text-gold-300">{h}</h2>
                <ul className="mt-4 space-y-2.5">
                  {links.map(([label, href]) => <li key={label + href}><Link href={href} className="ink-link text-[.9rem] text-parchment/65 hover:text-parchment">{label}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 py-6 text-[.82rem] text-parchment/55 hairline-t">
          <span>{t.rights}</span>
          <nav aria-label={t.legal.kicker} className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href={L("/mentions-legales")} className="hover:text-parchment">{t.legal.mentions}</Link>
            <Link href={L("/confidentialite")} className="hover:text-parchment">{t.legal.privacy}</Link>
            <Link href={L("/conditions")} className="hover:text-parchment">{t.legal.terms}</Link>
          </nav>
          <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold" />{t.secure}</span>
        </div>
      </div>
      <p aria-hidden="true" className="pointer-events-none relative -mb-[.28em] select-none text-center font-amiri text-[clamp(5rem,20vw,15rem)] leading-none text-gold/[.08]">القلم</p>
    </footer>
  );
}
