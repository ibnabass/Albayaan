export const locales = ["fr", "ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";
export const isLocale = (v: string | undefined | null): v is Locale => !!v && (locales as readonly string[]).includes(v);
export const dirOf = (l: Locale) => (l === "ar" ? "rtl" : "ltr");
export const localeNames: Record<Locale, { label: string; name: string }> = {
  fr: { label: "FR", name: "Français" },
  ar: { label: "ع", name: "العربية" },
  en: { label: "EN", name: "English" },
};
