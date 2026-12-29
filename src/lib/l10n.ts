import type { Locale } from "@/i18n/config";

/** Texte trilingue stocké en base (jsonb) ou dans le contenu d'exemple */
export type L10n = { fr: string; ar: string; en: string };
export type L10nList = { fr: string[]; ar: string[]; en: string[] };

export const pick = (o: L10n | null | undefined, locale: Locale) => (o ? o[locale] || o.fr : "");
export const pickList = (o: L10nList | null | undefined, locale: Locale) => (o ? (o[locale]?.length ? o[locale] : o.fr) : []);

const TAG: Record<Locale, string> = { fr: "fr-FR", ar: "ar-u-nu-latn", en: "en-GB" };
export const localeTag = (l: Locale) => TAG[l];

/** Dates toujours affichées à l'heure de l'académie (Europe/Paris) : identiques côté serveur et client */
export const formatDate = (iso: string | Date, locale: Locale, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat(TAG[locale], { timeZone: "Europe/Paris", ...opts }).format(typeof iso === "string" ? new Date(iso) : iso);

export const formatTime = (iso: string, locale: Locale, tz = "Europe/Paris") =>
  new Intl.DateTimeFormat(TAG[locale], { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

export const formatDuration = (min: number, locale: Locale) => {
  const h = Math.floor(min / 60), m = min % 60;
  const u = locale === "ar" ? { h: "س", m: "د" } : { h: "h", m: "min" };
  return h ? `${h} ${u.h}${m ? ` ${String(m).padStart(2, "0")}` : ""}` : `${m} ${u.m}`;
};
