import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { dirOf, isLocale, locales, type Locale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { env } from "@/lib/env";
import { PwaProvider } from "@/components/app/PwaProvider";
// Polices auto-hébergées (Fontsource) : aucun appel à Google, conforme RGPD, fonctionne hors ligne
import "@fontsource-variable/playfair-display/wght.css";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@fontsource-variable/plus-jakarta-sans/wght.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "../globals.css";


export const viewport: Viewport = { themeColor: "#0D4A3E", viewportFit: "cover" };

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getMessages(isLocale(locale) ? locale : "fr").site;
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: t.brand, template: `%s · ${t.brand}` },
    description: `${t.fullName}. ${t.slogan}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])) },
    openGraph: { type: "website", siteName: t.brand, locale: { fr: "fr_FR", ar: "ar_AR", en: "en_GB" }[isLocale(locale) ? locale : "fr"], description: `${t.fullName}. ${t.slogan}` },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
    // Application installable (PWA) : manifeste par langue, icônes, mode plein écran sur iPhone
    manifest: `/${isLocale(locale) ? locale : "fr"}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: getMessages(isLocale(locale) ? locale : "fr").app.manifest.shortName, statusBarStyle: "default" },
    icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} dir={dirOf(locale as Locale)}>
      <body className="min-h-screen bg-page text-ink">
        {children}
        <PwaProvider labels={getMessages(locale as Locale).app.update} />
      </body>
    </html>
  );
}
