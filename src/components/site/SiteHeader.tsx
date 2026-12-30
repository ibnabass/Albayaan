"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, LogIn, Menu, Settings, X } from "lucide-react";
import { locales, localeNames, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { Flip, Khatam, Logo } from "./Ornaments";
import { SignOutButton } from "@/components/app/SignOutButton";
import { CommIcons, type CommCounts } from "@/components/comm/CommIcons";
import { Bell, MessageSquare } from "lucide-react";

/** Remplace le segment de langue dans l'URL courante */
function swapLocale(path: string, to: Locale) {
  const parts = path.split("/");
  if (locales.includes(parts[1] as Locale)) parts[1] = to; else parts.splice(1, 0, to);
  return parts.join("/") || `/${to}`;
}

export function LangSwitch({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? `/${locale}`;
  const idx = locales.indexOf(locale);
  const remember = (l: Locale) => { document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; samesite=lax`; };
  return (
    <nav aria-label="Langue / اللغة / Language" className="relative flex rounded-full bg-parchment-100 p-1 hairline">
      <span aria-hidden="true" className="absolute bottom-1 top-1 rounded-full bg-emerald shadow-leaf transition-[inset-inline-start] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
        style={{ width: "calc((100% - 8px) / 3)", insetInlineStart: `calc(4px + ${idx} * (100% - 8px) / 3)` }} />
      {locales.map((l) => (
        <Link key={l} href={swapLocale(pathname, l)} onClick={() => remember(l)} hrefLang={l} title={localeNames[l].name} aria-current={l === locale ? "true" : undefined} scroll={false}
          className={`relative z-10 grid h-8 w-9 place-items-center rounded-full text-[.78rem] font-semibold transition-colors duration-300 sm:w-10 ${l === "ar" ? "font-amiri text-[1.05rem]" : ""} ${l === locale ? "text-parchment" : "text-ink-600 hover:text-emerald"}`}>
          {localeNames[l].label}
        </Link>
      ))}
    </nav>
  );
}

export type NavKey = "home" | "programs" | "teachers" | "minbar" | "library" | "news" | "pricing" | "contact" | "admin" | "login";
const PATHS: Record<Exclude<NavKey, "admin" | "login">, string> = {
  home: "", programs: "/formations", teachers: "/enseignants", minbar: "/al-minbar", library: "/bibliotheque", news: "/actualites", pricing: "/tarifs", contact: "/contact",
};
const MAIN: (keyof typeof PATHS)[] = ["programs", "teachers", "minbar", "library", "news", "pricing", "contact"];

export function SiteHeader({ locale, t, isAdmin = false, isAuthed = false, isTeacher = false, current, comm = null, commLabels }: { locale: Locale; t: Messages["site"]; isAdmin?: boolean; isAuthed?: boolean; isTeacher?: boolean; current?: NavKey; comm?: CommCounts | null; commLabels?: { bell: string; inbox: string } }) {
  const account = isTeacher ? `/${locale}/enseignant` : isAuthed ? `/${locale}/espace` : `/${locale}/connexion`;
  const accountLabel = isTeacher ? t.nav.teacher : isAuthed ? t.nav.mySpace : t.nav.login;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24); on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  const href = (k: keyof typeof PATHS) => `/${locale}${PATHS[k]}`;

  return (
    <header className={`sticky top-0 z-40 transition-all duration-500 ${scrolled ? "bg-page/85 backdrop-blur-md hairline-b" : "bg-page"}`}>
      <nav className={`mx-auto flex max-w-[1240px] items-center gap-4 px-4 transition-[height] duration-500 sm:px-5 lg:gap-6 ${scrolled ? "h-[68px]" : "h-[82px]"}`}>
        <Link href={href("home")} aria-label={t.brand} className="shrink-0 whitespace-nowrap"><Logo brand={t.brand} sub={t.subtitle} showLatin={locale !== "ar"} /></Link>
        <ul className="ms-auto hidden items-center gap-4 whitespace-nowrap xl:flex 2xl:gap-5">
          {MAIN.map((k) => (
            <li key={k}>
              <Link href={href(k)} aria-current={current === k ? "page" : undefined}
                className={`ink-link text-[.9rem] transition-colors ${current === k ? "text-emerald" : "text-ink-600 hover:text-emerald"}`}>{t.nav[k]}</Link>
            </li>
          ))}
          {isAdmin && <li><Link href={`/${locale}/admin/tarifs`} className="grid h-9 w-9 place-items-center rounded-full text-gold-600 hover:bg-gold/10" title={t.nav.admin}><Settings className="h-4 w-4" /></Link></li>}
        </ul>
        <div className="ms-auto flex items-center gap-2 sm:gap-3 xl:ms-0">
          <LangSwitch locale={locale} />
          {comm && commLabels && <CommIcons locale={locale} counts={comm} labels={commLabels} className="hidden sm:flex" />}
          <Link href={account} title={accountLabel} aria-label={accountLabel} className="hidden h-10 w-10 place-items-center rounded-full text-emerald hover:bg-emerald/5 lg:grid"><LogIn className={`h-4 w-4 ${Flip}`} /></Link>
          {isAuthed && <span className="hidden lg:block"><SignOutButton locale={locale} label={t.nav.logout} iconOnly className="grid h-10 w-10 place-items-center rounded-full text-ink-600 hover:bg-ink/5 hover:text-[#9B3B2E]" /></span>}
          <Link href={`/${locale}/inscription`} className="group hidden items-center gap-2 whitespace-nowrap rounded-full bg-emerald px-5 py-2.5 text-[.9rem] font-medium text-parchment shadow-leaf hover:bg-emerald-700 md:flex">
            {t.nav.signup}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 ${Flip}`} />
          </Link>
          <button onClick={() => setOpen(true)} className="relative grid h-11 w-11 place-items-center rounded-full text-emerald hairline xl:hidden" aria-label={t.nav.menu} aria-expanded={open}><Menu className="h-5 w-5" />
            {comm && (comm.notifications + comm.messages) > 0 && <span className="absolute end-1 top-1 h-2.5 w-2.5 rounded-full bg-gold ring-2 ring-parchment sm:hidden" />}</button>
        </div>
      </nav>

      <div className={`fixed inset-0 z-50 overflow-hidden xl:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-emerald-900/40 backdrop-blur-sm transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} />
        <aside className={`absolute inset-y-0 end-0 flex w-[min(380px,88vw)] flex-col overflow-y-auto bg-parchment transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${open ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full"}`}>
          <div className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
          <div className="relative flex items-center justify-between p-5 hairline-b">
            <Logo brand={t.brand} sub={t.subtitle} showLatin={locale !== "ar"} />
            <button onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full hairline" aria-label={t.nav.close}><X className="h-5 w-5" /></button>
          </div>
          <ul className="relative flex flex-col p-5">
            {(["home", ...MAIN] as (keyof typeof PATHS)[]).map((k, i) => (
              <li key={k} style={{ transitionDelay: open ? `${60 + i * 35}ms` : "0ms" }} className={`transition-all duration-500 ${open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}>
                <Link href={href(k)} onClick={() => setOpen(false)} className={`flex items-center justify-between py-3 font-display text-[1.4rem] hairline-b ${current === k ? "text-emerald" : "text-ink"}`}>
                  {t.nav[k]}{current === k ? <Khatam className="h-4 w-4 text-gold" sw={1.5} /> : <ArrowUpRight className={`h-4 w-4 text-gold ${Flip}`} />}
                </Link>
              </li>
            ))}
          </ul>
          <div className="relative mt-auto space-y-3 p-5">
            <Link href={`/${locale}/inscription`} onClick={() => setOpen(false)} className="flex items-center justify-center rounded-full bg-emerald py-3.5 font-medium text-parchment">{t.nav.signup}</Link>
            <Link href={account} onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 rounded-full py-3.5 font-medium text-emerald hairline"><LogIn className={`h-4 w-4 ${Flip}`} />{accountLabel}</Link>
            {comm && commLabels && (
              <div className="grid grid-cols-2 gap-2 sm:hidden">
                <Link href={`/${locale}/messages`} onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 rounded-full py-3 text-[.9rem] text-emerald hairline"><MessageSquare className="h-4 w-4" />{commLabels.inbox}{comm.messages > 0 && <span className="rounded-full bg-gold px-1.5 text-[.7rem] font-bold text-ink">{comm.messages}</span>}</Link>
                <Link href={`/${locale}/notifications`} onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 rounded-full py-3 text-[.9rem] text-emerald hairline"><Bell className="h-4 w-4" />{commLabels.bell}{comm.notifications > 0 && <span className="rounded-full bg-gold px-1.5 text-[.7rem] font-bold text-ink">{comm.notifications}</span>}</Link>
              </div>
            )}
            {isAuthed && <SignOutButton locale={locale} label={t.nav.logout} className="flex w-full items-center justify-center gap-2 py-2 text-[.9rem] text-ink-600" />}
            {isAdmin && <Link href={`/${locale}/admin/tarifs`} onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 py-2 text-[.9rem] text-gold-600"><Settings className="h-4 w-4" />{t.nav.admin}</Link>}
          </div>
        </aside>
      </div>
    </header>
  );
}
