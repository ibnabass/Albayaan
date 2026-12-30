import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { getConferences, getDisciplines, getLibrary, getNews, getNotices, getPrograms, getSpeakers, getTeachers } from "@/lib/content/queries";
import { isUpcoming } from "@/lib/content/types";
import { PublicShell } from "@/components/site/PublicShell";
import { env } from "@/lib/env";
import { HomeAbout, HomeCta, HomeHero, HomeLibrary, HomeMinbar, HomeNews, HomePrograms, HomeTeachers } from "@/components/home/HomeSections";

export const dynamic = "force-dynamic";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const [disciplines, programs, teachers, conferences, speakers, library, news, notices] = await Promise.all([
    getDisciplines(), getPrograms(), getTeachers(), getConferences(), getSpeakers(), getLibrary(), getNews(), getNotices(),
  ]);
  const now = Date.now();
  const upcoming = conferences.filter((c) => isUpcoming(c, now)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const archives = conferences.filter((c) => !isUpcoming(c, now));

  return (
    <PublicShell locale={locale} current="home">
      {/* Données structurées (moteurs de recherche) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "EducationalOrganization",
        name: t.site.brand, legalName: t.site.fullName, alternateName: ["Academy Al Qalam", "أكاديمية القلم", "أكاديمية القلم للتربية والتعليم والتكوين"],
        slogan: t.site.slogan, url: `${env.siteUrl}/${locale}`, logo: `${env.siteUrl}/icon.svg`,
        ...(env.contact.email ? { email: env.contact.email } : {}), ...(env.contact.phone ? { telephone: env.contact.phone } : {}),
        knowsLanguage: ["ar", "fr", "en"],
        hasCourse: programs.slice(0, 12).map((p) => ({ "@type": "Course", name: p.title[locale] || p.title.fr, url: `${env.siteUrl}/${locale}/formations/${p.slug}`, provider: { "@type": "Organization", name: t.site.brand } })),
      }).replace(/</g, "\\u003c") }} />
      <HomeHero locale={locale} t={t} nextConference={upcoming[0]} />
      <HomeAbout locale={locale} t={t} />
      <HomePrograms locale={locale} t={t} disciplines={disciplines} programs={programs} />
      <HomeTeachers locale={locale} t={t} teachers={teachers} />
      <HomeMinbar locale={locale} t={t} next={upcoming[0]} archives={archives} speakers={speakers} />
      <HomeLibrary locale={locale} t={t} items={library} />
      <HomeNews locale={locale} t={t} posts={news} notices={notices} />
      <HomeCta locale={locale} t={t} />
    </PublicShell>
  );
}
