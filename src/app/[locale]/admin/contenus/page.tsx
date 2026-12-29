import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, GraduationCap, HelpCircle, Library, Mic, Newspaper, UserRound } from "lucide-react";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { ENTITIES } from "@/lib/admin/cms";
import { listRows } from "@/lib/admin/content";
import { Flip } from "@/components/site/Ornaments";
import { SampleNote } from "@/components/ui";

export const dynamic = "force-dynamic";
const ICON = { teachers: UserRound, programs: GraduationCap, news: Newspaper, speakers: Mic, conferences: BookOpen, questions: HelpCircle, library: Library } as const;

export default async function ContentHub({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  const c = t.adm.content;
  const counts = await Promise.all(ENTITIES.map((e) => listRows(e)));
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] text-ink">{c.title}</h1><p className="mt-1 max-w-[70ch] text-ink-600">{c.lead}</p></div>
        {counts[0].demo && <SampleNote>{t.site.sample}</SampleNote>}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ENTITIES.map((e, i) => {
          const I = ICON[e.key as keyof typeof ICON];
          return (
            <Link key={e.key} href={`/${locale}/admin/contenus/${e.key}`} className="group rounded-[22px] bg-parchment p-5 transition-all hairline hover:-translate-y-0.5 hover:shadow-leaf">
              <span className="arch-sm grid h-12 w-11 place-items-center bg-emerald text-gold-300"><I className="h-5 w-5" /></span>
              <p className="mt-4 font-display text-[1.3rem] text-ink">{c.entities[e.key as keyof typeof c.entities]}</p>
              <p className="mt-1 flex items-center justify-between text-[.84rem] text-ink-600">{c.count.replace("{n}", String(counts[i].rows.length))}<ArrowRight className={`h-4 w-4 text-emerald transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} /></p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
