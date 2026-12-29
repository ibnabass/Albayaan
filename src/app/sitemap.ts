import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { env } from "@/lib/env";
import { getConferences, getNews, getPrograms, getTeachers } from "@/lib/content/queries";

/** Plan du site trilingue, avec alternates hreflang */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [programs, teachers, news, conferences] = await Promise.all([getPrograms(), getTeachers(), getNews(), getConferences()]);
  const paths = [
    "", "/formations", "/enseignants", "/al-minbar", "/bibliotheque", "/actualites", "/tarifs", "/contact", "/verifier", "/fiqh", "/heritage", "/zakat", "/application", "/mentions-legales", "/confidentialite", "/conditions",
    ...programs.map((p) => `/formations/${p.slug}`),
    ...teachers.map((t) => `/enseignants/${t.slug}`),
    ...news.map((n) => `/actualites/${n.slug}`),
    ...conferences.map((c) => `/al-minbar/${c.slug}`),
  ];
  return paths.map((p) => ({
    url: `${env.siteUrl}/fr${p}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${env.siteUrl}/${l}${p}`])) },
  }));
}
