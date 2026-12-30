/**
 * Page d'accueil — sections modulaires (composants serveur + îlots clients).
 * Chaque section reçoit la langue, les messages et les données issues de la base (ou du contenu d'exemple).
 */
import Link from "next/link";
import { ArrowRight, BadgeCheck, BookOpen, FileText, Headphones, Library, Mail, Mic, Play, Sparkles, Video } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { Conference, Discipline, LibraryItem, NewsPost, Notice, Program, Speaker, Teacher } from "@/lib/content/types";
import { formatDate, pick } from "@/lib/l10n";
import { Flip, Khatam, Kicker } from "@/components/site/Ornaments";
import { SampleNote, SectionHead } from "@/components/ui";
import { Countdown, DaysLeft, Reveal } from "@/components/ui/client";
import { DISCIPLINE_GLYPH, DISCIPLINE_ICON, LevelBar } from "@/components/programs/ProgramCard";
import { FormatsBlock } from "@/components/programs/FormatsBlock";
import { TeacherCard } from "@/components/teachers/TeacherCard";
import { ArchiveRow, speakerName } from "@/components/minbar/ConferenceItems";
import { NewsList, NoticeBoard } from "@/components/news/NewsList";

type Base = { locale: Locale; t: Messages };

/* ── Hero ─────────────────────────────────────────────────────────── */

function HeroArch({ verse }: { verse: string }) {
  return (
    <svg viewBox="0 0 440 560" className="relative w-full drop-shadow-[0_40px_60px_rgba(13,74,62,.28)]" role="img" aria-label="أكاديمية القلم">
      <defs>
        <pattern id="hz" width="44" height="44" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#A7B4AF" strokeWidth=".55" opacity=".5">
            <rect x="12.5" y="12.5" width="19" height="19" />
            <rect x="12.5" y="12.5" width="19" height="19" transform="rotate(45 22 22)" />
            <path d="M0 0l8.6 8.6M44 0l-8.6 8.6M0 44l8.6-8.6M44 44l-8.6-8.6M22 0v8.6M22 44v-8.6M0 22h8.6M44 22h-8.6" />
          </g>
        </pattern>
        <radialGradient id="hg" cx="50%" cy="38%" r="65%"><stop offset="0" stopColor="#13604F" /><stop offset="1" stopColor="#08302A" /></radialGradient>
        <linearGradient id="gl" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#DDE4E1" /><stop offset=".5" stopColor="#A7B4AF" /><stop offset="1" stopColor="#6E7D78" /></linearGradient>
        <clipPath id="ha"><path d="M20 560V230C20 120 110 52 220 16C330 52 420 120 420 230V560Z" /></clipPath>
      </defs>
      <path d="M6 560V228C6 112 100 38 220 0C340 38 434 112 434 228V560" fill="none" stroke="url(#gl)" strokeWidth="1" opacity=".7" />
      <g clipPath="url(#ha)">
        <rect width="440" height="560" fill="url(#hg)" />
        <rect width="440" height="560" fill="url(#hz)" className="animate-shimmer" />
        <ellipse cx="220" cy="80" rx="220" ry="160" fill="#F6F0E5" opacity=".07" />
      </g>
      <path d="M20 560V230C20 120 110 52 220 16C330 52 420 120 420 230V560" fill="none" stroke="url(#gl)" strokeWidth="1.2" />
      <path d="M38 560V236C38 136 118 76 220 42C322 76 402 136 402 236V560" fill="none" stroke="#A7B4AF" strokeWidth=".6" opacity=".45" />
      <g transform="translate(220 250)">
        <circle r="118" fill="none" stroke="#A7B4AF" strokeWidth=".6" opacity=".55" />
        <circle r="104" fill="#062520" opacity=".55" />
        <g fill="none" stroke="url(#gl)" strokeWidth="1">
          <rect x="-84" y="-84" width="168" height="168" />
          <rect x="-84" y="-84" width="168" height="168" transform="rotate(45)" />
        </g>
        <circle r="76" fill="none" stroke="#A7B4AF" strokeWidth=".5" strokeDasharray="1 4" />
        <text y="18" textAnchor="middle" style={{ fontFamily: "var(--font-amiri), Amiri, serif" }} fontSize="66" fill="url(#gl)" fontWeight="700">القلم</text>
        <text y="56" textAnchor="middle" style={{ fontFamily: "var(--font-amiri), Amiri, serif" }} fontSize="15" fill="#CBD5D1" opacity=".85">أكاديمية</text>
      </g>
      <g transform="translate(220 448)">
        <path d="M-150 0H-26M26 0H150" stroke="#A7B4AF" strokeWidth=".6" opacity=".6" />
        <rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="#A7B4AF" />
        <text y="44" textAnchor="middle" style={{ fontFamily: "var(--font-amiri), Amiri, serif" }} fontSize="25" fill="#F6F0E5">رَبِّ زِدْنِي عِلْمًا</text>
        {verse && <text y="72" textAnchor="middle" style={{ fontFamily: "var(--font-playfair), serif", fontStyle: "italic" }} fontSize="12.5" fill="#CBD5D1" opacity=".8">« {verse} » — Ṭā-Hā, 114</text>}
      </g>
    </svg>
  );
}

export function HomeHero({ locale, t, nextConference }: Base & { nextConference?: Conference }) {
  const h = t.home.hero;
  return (
    <section className="relative overflow-hidden">
      <div className="zellige pointer-events-none absolute inset-y-0 end-0 w-[55%] opacity-[.09] [mask-image:linear-gradient(to_left,black,transparent)] rtl:[mask-image:linear-gradient(to_right,black,transparent)]" />
      <div className="pointer-events-none absolute -top-40 end-[10%] h-[520px] w-[520px] rounded-full bg-gold/10 blur-3xl" />
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-5 pb-20 pt-10 lg:grid-cols-[1.08fr_.92fr] lg:gap-10 lg:pb-28 lg:pt-16">
        <div className="animate-fadeUp">
          <Kicker>{h.kicker}</Kicker>
          <h1 className="font-display text-[clamp(2.7rem,6vw,5rem)] font-medium leading-[1.02] tracking-[-.02em] text-ink rtl:leading-[1.4] rtl:tracking-normal">
            <span className="block">{h.t[0]}</span>
            <span className="relative inline-block italic text-emerald">
              {h.t[1]}
              <svg viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 start-0 h-3 w-full text-gold rtl:hidden" aria-hidden="true">
                <path d="M2 14C60 4 140 2 298 9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="[stroke-dasharray:320] [stroke-dashoffset:320] animate-[draw_1.6s_.6s_ease-out_forwards]" />
              </svg>
            </span>
            <span className="block">{h.t[2]}</span>
          </h1>
          <p className="mt-8 max-w-[34rem] text-[1.06rem] leading-relaxed text-ink-600">{h.lead}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href={`/${locale}/inscription`} className="group flex items-center gap-2.5 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf transition-all hover:-translate-y-0.5 hover:bg-emerald-700">
              <Sparkles className="h-4 w-4 text-gold-300" />{h.cta1}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} />
            </Link>
            <Link href={`/${locale}/formations`} className="flex items-center gap-2 rounded-full px-6 py-3.5 font-medium text-emerald hairline transition-colors hover:bg-emerald/5">{h.cta2}</Link>
          </div>
          <dl className="mt-12 grid max-w-[36rem] grid-cols-3 gap-4 pt-7 hairline-t">
            {h.facts.map(([v, l]) => (
              <div key={l}>
                <dt className="whitespace-nowrap font-display text-[clamp(.95rem,2.2vw,1.6rem)] text-emerald" dir="ltr" style={{ textAlign: "start" }}>{v}</dt>
                <dd className="mt-1 text-[.82rem] leading-snug text-ink-400">{l}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="animate-fadeUp px-6 [animation-delay:.15s] sm:px-10 lg:px-4">
          <div className="relative mx-auto w-full max-w-[460px] lg:max-w-none">
            <svg viewBox="0 0 200 200" className="pointer-events-none absolute -top-10 start-1/2 h-[120%] w-[120%] -translate-x-1/2 animate-spinSlow text-gold/25 rtl:translate-x-1/2" aria-hidden="true">
              {Array.from({ length: 16 }).map((_, i) => <ellipse key={i} cx="100" cy="100" rx="96" ry="34" fill="none" stroke="currentColor" strokeWidth=".25" transform={`rotate(${i * 11.25} 100 100)`} />)}
            </svg>
            <HeroArch verse={h.verse} />
            <Link href={`/${locale}/inscription`} className="absolute -start-4 top-[3%] w-[210px] animate-float rounded-2xl bg-parchment/95 p-3.5 shadow-leaf backdrop-blur hairline sm:-start-12 sm:w-[230px] sm:p-4">
              <span className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald/10 text-emerald"><BadgeCheck className="h-5 w-5" /></span>
                <span>
                  <span className="block text-[.76rem] text-ink-400">{h.testCard}</span>
                  <span className="block font-display text-[1.02rem] text-ink">{h.testCardVal}</span>
                </span>
              </span>
            </Link>
            {nextConference && (
              <Link href={`/${locale}/al-minbar`} className="absolute -bottom-6 -end-4 animate-float-late rounded-2xl bg-ink p-3.5 text-parchment shadow-leaf sm:-end-10 sm:p-4">
                <span className="flex items-center gap-3">
                  <span className="relative grid h-10 w-10 place-items-center rounded-full bg-gold/15 text-gold">
                    <Mic className="h-5 w-5" />
                    <span className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-gold ring-2 ring-ink"><span className="absolute inset-0 animate-ping rounded-full bg-gold" /></span>
                  </span>
                  <span>
                    <span className="block text-[.76rem] text-parchment/60">{h.minbarCard}</span>
                    <span className="block font-display text-[1.02rem]">{h.in} <span className="text-gold-300"><DaysLeft target={nextConference.starts_at} /></span> {h.days}</span>
                  </span>
                </span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Présentation ─────────────────────────────────────────────────── */

export function HomeAbout({ locale, t }: Base) {
  const a = t.home.about;
  return (
    <section id="academie" className="relative bg-parchment-100/60 py-24 hairline-t">
      <div className="mx-auto grid max-w-[1240px] gap-14 px-5 lg:grid-cols-[.9fr_1.1fr]">
        <Reveal>
          <Kicker>{a.k}</Kicker>
          <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] text-ink">{a.title}</h2>
          <span aria-hidden="true" className="mt-10 hidden font-amiri text-[9rem] leading-none text-emerald/10 lg:block">القلم</span>
        </Reveal>
        <div>
          <Reveal as="p" className={`text-[1.12rem] leading-[1.8] text-ink-600 ${locale === "ar" ? "" : "first-letter:float-start first-letter:me-3 first-letter:font-display first-letter:text-[4.2rem] first-letter:leading-[.85] first-letter:text-gold-600"}`}>{a.body}</Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl bg-gold/25 sm:grid-cols-2">
            {a.pillars.map(([title, alt, d], i) => (
              <Reveal key={title} delay={i * 120} className="group bg-parchment p-6 transition-colors duration-500 hover:bg-emerald">
                <span className="font-display text-[.85rem] text-gold-600 group-hover:text-gold-300" dir="ltr">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-display text-[1.5rem] text-ink transition-colors group-hover:text-parchment">{title}</h3>
                <p className={`mt-1 text-gold-600 group-hover:text-gold-300 ${locale === "ar" ? "font-display text-[.95rem] italic" : "font-amiri text-[1.25rem]"}`}>{alt}</p>
                <p className="mt-4 text-[.92rem] leading-relaxed text-ink-600 transition-colors group-hover:text-parchment/75">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Formations & formats ─────────────────────────────────────────── */

export function HomePrograms({ locale, t, disciplines, programs }: Base & { disciplines: Discipline[]; programs: Program[] }) {
  const p = t.home.programs;
  return (
    <section className="py-24">
      <div className="mx-auto max-w-[1240px] px-5">
        <Reveal><SectionHead kicker={p.k} title={p.title} lead={p.lead} href={`/${locale}/formations`} action={p.explore} /></Reveal>
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {disciplines.map((d, i) => {
            const Icon = DISCIPLINE_ICON[d.id];
            const list = programs.filter((pr) => pr.discipline_id === d.id);
            const levels = [...new Set(list.flatMap((pr) => pr.levels))];
            return (
              <Reveal key={d.id} delay={i * 110}>
                <article className="group arch-card relative h-full overflow-hidden bg-parchment px-7 pb-7 pt-14 transition-all duration-500 hairline hover:-translate-y-1 hover:bg-emerald hover:text-parchment hover:shadow-leaf">
                  <span className="arch-frame group-hover:!border-gold/60" />
                  <div className="zellige-light pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-[.08]" />
                  <span aria-hidden="true" className="pointer-events-none absolute -end-2 top-10 font-amiri text-[9rem] leading-none text-emerald/[.06] transition-colors duration-500 group-hover:text-gold/20">{DISCIPLINE_GLYPH[d.id]}</span>
                  <div className="relative">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald/[.07] text-emerald transition-colors group-hover:bg-gold/15 group-hover:text-gold-300"><Icon className="h-5 w-5" /></span>
                    <h3 className="mt-6 font-display text-[1.7rem]">{pick(d.name, locale)}</h3>
                    <ul className="mt-4 space-y-2">
                      {list.map((pr) => (
                        <li key={pr.slug}><Link href={`/${locale}/formations/${pr.slug}`} className="text-[.94rem] text-ink-600 underline-offset-4 transition-colors hover:underline group-hover:text-parchment/80">{pick(pr.title, locale)}</Link></li>
                      ))}
                    </ul>
                    <div className="mt-7">
                      <p className="mb-2 text-[.76rem] text-ink-400 group-hover:text-parchment/55">{t.common.levelsLabel}</p>
                      <div className="group-hover:hidden"><LevelBar levels={levels} names={t.common.levels} /></div>
                      <div className="hidden group-hover:block"><LevelBar levels={levels} names={t.common.levels} dark /></div>
                    </div>
                    <Link href={`/${locale}/formations?discipline=${d.id}`} className="mt-7 inline-flex items-center gap-2 text-[.9rem] font-medium text-emerald group-hover:text-gold-300">
                      <span dir="ltr">{list.length}</span> {p.count}<ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${Flip}`} />
                    </Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
        <div className="mt-20"><FormatsBlock locale={locale} t={t} /></div>
      </div>
    </section>
  );
}

/* ── Enseignants ──────────────────────────────────────────────────── */

export function HomeTeachers({ locale, t, teachers }: Base & { teachers: Teacher[] }) {
  const h = t.home.teachers;
  return (
    <section className="py-24 hairline-t">
      <div className="mx-auto max-w-[1240px] px-5">
        <Reveal><SectionHead kicker={h.k} title={h.title} lead={h.lead} href={`/${locale}/enseignants`} action={h.all} sample={teachers.some((x) => x.is_sample) ? t.site.sample : undefined} /></Reveal>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {teachers.slice(0, 4).map((tc, i) => <Reveal key={tc.slug} delay={i * 100}><TeacherCard teacher={tc} locale={locale} t={t} /></Reveal>)}
        </div>
      </div>
    </section>
  );
}

/* ── Al-Minbar ────────────────────────────────────────────────────── */

export function HomeMinbar({ locale, t, next, archives, speakers }: Base & { next?: Conference; archives: Conference[]; speakers: Speaker[] }) {
  const m = t.home.minbar;
  const sp = (slug: string | null) => speakers.find((s) => s.slug === slug);
  return (
    <section className="relative overflow-hidden bg-emerald py-24 text-parchment">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.12]" />
      <div className="pointer-events-none absolute -bottom-24 start-1/2 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-gold/10 blur-3xl rtl:translate-x-1/2" />
      <span aria-hidden="true" className="pointer-events-none absolute -top-6 end-6 font-amiri text-[clamp(8rem,18vw,15rem)] leading-none text-parchment/[.05]">المنبر</span>
      <div className="relative mx-auto max-w-[1240px] px-5">
        <Reveal><SectionHead light kicker={m.k} title={m.title} lead={m.lead} href={`/${locale}/al-minbar`} action={m.all} sample={next?.is_sample ? t.site.sample : undefined} /></Reveal>
        <div className="mt-14 grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
          {next && (
            <Reveal className="relative grid overflow-hidden rounded-[28px] bg-emerald-800/70 hairline md:grid-cols-[.8fr_1.2fr]">
              <span className="frame-gold" />
              <div className="relative min-h-[240px] p-6">
                <div className="arch relative mx-auto h-full max-w-[220px] overflow-hidden bg-gradient-to-b from-gold/25 to-transparent">
                  <span className="absolute inset-0 grid place-items-center"><span className="grid h-20 w-20 place-items-center rounded-full bg-gold text-ink shadow-leaf"><Mic className="h-7 w-7" /></span></span>
                  <span className="absolute inset-x-0 bottom-6 text-center font-amiri text-[1.6rem] text-gold-300">المنبر</span>
                </div>
              </div>
              <div className="relative flex flex-col justify-center p-7 md:ps-2">
                <p className="text-[.85rem] text-gold-300">{m.next} · {formatDate(next.starts_at, locale)}</p>
                <h3 className="mt-3 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight">{pick(next.title, locale)}</h3>
                <p className="mt-2 text-parchment/70">{speakerName(sp(next.speaker_slug), locale)}</p>
                <div className="mt-6"><Countdown target={next.starts_at} units={t.common.units} dark /></div>
                <Link href={`/${locale}/al-minbar#inscription`} className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink hover:bg-gold-300">{m.register}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
              </div>
            </Reveal>
          )}
          <Reveal delay={120} className="rounded-[28px] bg-parchment/[.04] p-7 hairline">
            <h3 className="flex items-center gap-2 font-display text-[1.35rem]"><Khatam className="h-5 w-5 text-gold" sw={1.4} />{m.archive}</h3>
            <div className="mt-3">{archives.slice(0, 3).map((c) => <ArchiveRow key={c.slug} c={c} speaker={sp(c.speaker_slug)} locale={locale} t={t} />)}</div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── Bibliothèque ─────────────────────────────────────────────────── */

const SPINES: [string, string, number][] = [
  ["النحو", "#0D4A3E", 92], ["التجويد", "#A7B4AF", 78], ["السيرة", "#1E201D", 100], ["الفقه", "#5E8C81", 84], ["البلاغة", "#0A3C32", 96],
  ["العقيدة", "#7E8D88", 72], ["الصرف", "#2E3A35", 88], ["التفسير", "#0D4A3E", 100], ["الأدب", "#CBD5D1", 80], ["الحديث", "#13604F", 94],
];

export function HomeLibrary({ locale, t, items }: Base & { items: LibraryItem[] }) {
  const l = t.home.library;
  const kinds = [["book", BookOpen], ["pdf", FileText], ["audio", Headphones], ["video", Video]] as const;
  return (
    <section className="py-24">
      <div className="mx-auto grid max-w-[1240px] items-center gap-14 px-5 lg:grid-cols-2">
        <Reveal>
          <Kicker>{l.k}</Kicker>
          <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08]">{l.title}</h2>
          <p className="mt-4 text-ink-600">{l.lead}</p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {kinds.map(([k, Icon]) => (
              <Link key={k} href={`/${locale}/bibliotheque?type=${k}`} className="group rounded-2xl p-4 transition-all hairline hover:-translate-y-0.5 hover:bg-emerald hover:text-parchment">
                <Icon className="h-5 w-5 text-gold-600 group-hover:text-gold-300" />
                <span className="mt-3 block text-[.88rem] font-medium">{t.libraryPage.kinds[k]}</span>
                <span className="text-[.76rem] text-ink-400 group-hover:text-parchment/60" dir="ltr">{items.filter((i) => i.kind === k).length}</span>
              </Link>
            ))}
          </div>
          <Link href={`/${locale}/bibliotheque`} className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700"><Library className="h-4 w-4" />{l.open}</Link>
        </Reveal>
        <Reveal delay={120} className="relative">
          <div className="relative overflow-hidden rounded-b-[28px] rounded-t-[200px] bg-parchment-100 px-8 pt-24 hairline">
            <div className="zellige pointer-events-none absolute inset-0 opacity-[.08]" />
            <Khatam className="absolute start-1/2 top-8 h-12 w-12 -translate-x-1/2 text-gold rtl:translate-x-1/2" sw={1} />
            <div className="relative flex h-[300px] items-end justify-center gap-[6px]" dir="rtl" aria-hidden="true">
              {SPINES.map(([label, c, h], i) => (
                <div key={label} className="spine relative flex w-[clamp(26px,6vw,44px)] items-center justify-center rounded-t-[4px] transition-transform duration-500 hover:-translate-y-4"
                  style={{ height: `${h}%`, background: c, transform: i === 6 ? "rotate(-6deg)" : undefined, transformOrigin: "bottom left" }}>
                  <span className="absolute inset-x-1 top-3 h-px bg-gold/60" /><span className="absolute inset-x-1 bottom-3 h-px bg-gold/60" />
                  <span className={`font-amiri text-[1rem] [writing-mode:vertical-rl] ${["#A7B4AF", "#CBD5D1"].includes(c) ? "text-ink" : "text-gold-300"}`}>{label}</span>
                </div>
              ))}
            </div>
            <div className="relative -mx-8 h-4 bg-gradient-to-b from-[#7E8D88] to-[#55635E]" />
          </div>
          <Link href={`/${locale}/bibliotheque?type=audio`} aria-label={t.libraryPage.kinds.audio} className="absolute -bottom-5 end-6 flex items-center gap-3 rounded-2xl bg-parchment p-3.5 pe-5 shadow-leaf hairline">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald text-gold-300"><Play className={`h-5 w-5 ${Flip}`} /></span>
            <span className="flex h-8 items-end gap-[3px]" aria-hidden="true">
              {[40, 70, 55, 90, 35, 75, 60, 85, 45, 65, 30, 80].map((h, i) => <i key={i} className="w-[3px] animate-[float_1.6s_ease-in-out_infinite] rounded-full bg-gold" style={{ height: `${h}%`, animationDelay: `${i * 0.12}s` }} />)}
            </span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/* ── Actualités ───────────────────────────────────────────────────── */

export function HomeNews({ locale, t, posts, notices }: Base & { posts: NewsPost[]; notices: Notice[] }) {
  const n = t.home.news;
  return (
    <section className="bg-parchment-100/60 py-24 hairline-t">
      <div className="mx-auto max-w-[1240px] px-5">
        <Reveal><SectionHead kicker={n.k} title={n.title} href={`/${locale}/actualites`} action={n.all} sample={posts.some((p) => p.is_sample) ? t.site.sample : undefined} /></Reveal>
        <div className="mt-12 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <Reveal><NewsList posts={posts.slice(0, 3)} locale={locale} t={t} /></Reveal>
          <Reveal delay={150}><NoticeBoard notices={notices} locale={locale} t={t} /></Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── Appel à l'action ─────────────────────────────────────────────── */

export function HomeCta({ locale, t }: Base) {
  const c = t.home.cta;
  return (
    <section className="px-5 py-24">
      <Reveal className="relative mx-auto max-w-[1100px] overflow-hidden rounded-[32px] bg-emerald px-7 py-16 text-center text-parchment shadow-leaf md:px-16">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.12]" />
        <span className="frame-gold" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-8 start-1/2 -translate-x-1/2 font-amiri text-[9rem] leading-none text-gold/10 rtl:translate-x-1/2">اقرأ</span>
        <div className="relative">
          <Khatam className="mx-auto h-10 w-10 text-gold" sw={1.2} />
          <h2 className="mt-5 font-display text-[clamp(2rem,4vw,3rem)] leading-tight">{c.title}</h2>
          <p className="mx-auto mt-4 max-w-xl text-parchment/75">{c.lead}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={`/${locale}/tarifs`} className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 font-medium text-ink hover:bg-gold-300">{c.primary}<ArrowRight className={`h-4 w-4 ${Flip}`} /></Link>
            <Link href={`/${locale}/contact`} className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-medium text-parchment ring-1 ring-gold/50 hover:bg-parchment/5"><Mail className="h-4 w-4" />{c.secondary}</Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export { SampleNote };
