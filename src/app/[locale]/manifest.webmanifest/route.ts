import { isLocale, locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";

export const dynamic = "force-static";
export function generateStaticParams() { return locales.map((locale) => ({ locale })); }

/** Manifeste de l'application installable, un par langue (nom, sens d'écriture, raccourcis) */
export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  const locale = isLocale(l) ? l : "fr";
  const t = getMessages(locale);
  const a = t.app.manifest;
  const icons = [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
    { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ];
  const short = [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }];
  const manifest = {
    id: `/${locale}/espace`,
    name: t.site.brand,
    short_name: a.shortName,
    description: t.site.slogan,
    lang: locale,
    dir: locale === "ar" ? "rtl" : "ltr",
    start_url: `/${locale}/espace?source=app`,
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#E9F0EB",
    theme_color: "#0D4A3E",
    categories: ["education", "books"],
    icons,
    shortcuts: [
      { name: a.schedule, url: `/${locale}/espace/emploi-du-temps?source=app`, icons: short },
      { name: a.courses, url: `/${locale}/espace/cours?source=app`, icons: short },
      { name: a.messages, url: `/${locale}/messages?source=app`, icons: short },
      { name: a.minbar, url: `/${locale}/al-minbar?source=app`, icons: short },
    ],
  };
  return new Response(JSON.stringify(manifest), { headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
