"use client";
/**
 * Bibliothèque numérique — filtres (type, discipline, niveau, langue), recherche, tri, fiche détaillée.
 * Les filtres sont reflétés dans l'URL (?type=audio&discipline=quran…) pour pouvoir partager une sélection.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronDown, Clock, FileText, Headphones, Lock, LogIn, Play, PlayCircle, Search, Unlock, Video, X } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { ContentLang, Discipline, LibraryItem, LibraryKind } from "@/lib/content/types";
import { formatDate, formatDuration, pick } from "@/lib/l10n";
import { Khatam } from "@/components/site/Ornaments";

type T = Messages["libraryPage"];
const KINDS: (LibraryKind | "all")[] = ["all", "book", "pdf", "course_material", "audio", "video"];
const KIND_ICON = { all: Khatam, book: BookOpen, pdf: FileText, course_material: FileText, audio: Headphones, video: Video } as const;
const sel = "w-full appearance-none rounded-full bg-parchment py-2.5 pe-9 ps-4 text-[16px] text-ink outline-none hairline focus:border-emerald sm:text-[.88rem]";

/* ── Couvertures générées (aucune image externe) ── */
function Cover({ item, locale }: { item: LibraryItem; locale: Locale }) {
  const arTitle = item.title.ar;
  if (item.kind === "book") {
    const palette = ["#0D4A3E", "#1E201D", "#0A3C32", "#13604F"][item.slug.length % 4];
    return (
      <div className="relative mx-auto h-full w-[62%] rounded-e-md rounded-s-sm shadow-[6px_10px_24px_-12px_rgba(13,74,62,.6)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[-1.5deg]" style={{ background: palette }}>
        <div className="spine absolute inset-y-0 start-0 w-3 rounded-s-sm" />
        <div className="absolute inset-2.5 border border-gold/50" />
        <div className="zellige-light absolute inset-0 opacity-[.07]" />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center">
          <Khatam className="h-6 w-6 text-gold/80" sw={1.2} />
          <span className="font-amiri text-[1.35rem] leading-snug text-gold-300" dir="rtl">{arTitle}</span>
          {item.author && <span className="font-amiri text-[.8rem] text-parchment/60" dir="rtl">{item.author.ar}</span>}
        </div>
      </div>
    );
  }
  if (item.kind === "pdf" || item.kind === "course_material") {
    return (
      <div className="relative mx-auto h-full w-[58%] bg-parchment shadow-[4px_8px_20px_-12px_rgba(30,32,29,.45)] transition-transform duration-500 group-hover:-translate-y-1 hairline [clip-path:polygon(0_0,78%_0,100%_16%,100%_100%,0_100%)]">
        <div className="absolute end-0 top-0 h-[16%] w-[22%] bg-gold/30" />
        <div className="absolute inset-x-4 top-7 space-y-2">
          <span className="block h-1.5 w-2/3 rounded bg-emerald/70" />
          {[90, 75, 85, 60, 80, 70].map((w, i) => <span key={i} className="block h-1 rounded bg-ink/10" style={{ width: `${w}%` }} />)}
        </div>
        <span className={`absolute bottom-3 start-3 rounded px-1.5 py-0.5 text-[.62rem] font-bold ${item.kind === "pdf" ? "bg-[#9B3B2E] text-parchment" : "bg-emerald text-gold-300"}`}>{item.kind === "pdf" ? "PDF" : "DOC"}</span>
      </div>
    );
  }
  if (item.kind === "audio") {
    return (
      <div className="relative grid h-full place-items-center">
        <div className="relative grid aspect-square h-[88%] place-items-center rounded-full bg-emerald shadow-leaf transition-transform duration-[2s] group-hover:rotate-45">
          <div className="absolute inset-3 rounded-full border border-gold/40" />
          <div className="absolute inset-7 rounded-full border border-gold/20" />
          <Khatam className="h-1/3 w-1/3 text-gold" sw={1} />
        </div>
        <span className="absolute bottom-1 flex h-6 items-end gap-[3px]" aria-hidden="true">
          {[40, 80, 55, 95, 35, 70, 50, 85, 45].map((h, i) => <i key={i} className="w-[3px] rounded-full bg-gold" style={{ height: `${h}%` }} />)}
        </span>
      </div>
    );
  }
  return (
    <div className="relative mx-auto grid h-[78%] w-[92%] place-items-center self-center overflow-hidden rounded-xl bg-ink">
      <div className="zellige absolute inset-0 opacity-[.12]" />
      <span className="arch relative grid h-[70%] w-[30%] place-items-center bg-emerald"><Play className="h-6 w-6 text-gold rtl:-scale-x-100" fill="currentColor" /></span>
      {item.duration_min && <span className="absolute bottom-2 end-2 rounded bg-parchment/90 px-1.5 py-0.5 text-[.68rem] font-semibold text-ink" dir="ltr">{formatDuration(item.duration_min, locale)}</span>}
    </div>
  );
}

function Meta({ item, locale, t }: { item: LibraryItem; locale: Locale; t: T }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[.76rem] text-ink-400">
      {item.pages ? <span dir="ltr">{item.pages} {t.pages}</span> : null}
      {item.duration_min ? <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /><span dir="ltr">{formatDuration(item.duration_min, locale)}</span></span> : null}
      <span className={`inline-flex items-center gap-1 ${item.access === "public" ? "text-emerald" : "text-gold-600"}`}>
        {item.access === "public" ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}{t.access[item.access]}
      </span>
    </span>
  );
}

export function LibraryExplorer({ items, disciplines, locale, t, common, initial }: {
  items: LibraryItem[]; disciplines: Discipline[]; locale: Locale; t: T; common: Messages["common"];
  initial: { type?: string; discipline?: string; niveau?: string; langue?: string; q?: string };
}) {
  const [kind, setKind] = useState<LibraryKind | "all">((KINDS as string[]).includes(initial.type ?? "") ? (initial.type as LibraryKind) : "all");
  const [disc, setDisc] = useState(initial.discipline ?? "");
  const [level, setLevel] = useState(initial.niveau ?? "");
  const [lang, setLang] = useState(initial.langue ?? "");
  const [q, setQ] = useState(initial.q ?? "");
  const [sort, setSort] = useState<"recent" | "title">("recent");
  const [open, setOpen] = useState<LibraryItem | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Synchronise les filtres avec l'URL (sans recharger la page)
  useEffect(() => {
    const p = new URLSearchParams();
    if (kind !== "all") p.set("type", kind);
    if (disc) p.set("discipline", disc);
    if (level) p.set("niveau", level);
    if (lang) p.set("langue", lang);
    if (q.trim()) p.set("q", q.trim());
    const s = p.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${s ? `?${s}` : ""}`);
  }, [kind, disc, level, lang, q]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);

  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064B-\u0652]/g, "");
  const base = useMemo(() => items.filter((i) =>
    (!disc || i.discipline_id === disc) && (!level || String(i.level_rank) === level) && (!lang || i.language === lang) &&
    (!q.trim() || norm([i.title.fr, i.title.ar, i.title.en, i.author?.fr ?? "", i.author?.ar ?? "", pick(i.description, locale)].join(" ")).includes(norm(q.trim())))
  ), [items, disc, level, lang, q, locale]);
  const list = useMemo(() => {
    const l = base.filter((i) => kind === "all" || i.kind === kind);
    return sort === "title" ? [...l].sort((a, b) => pick(a.title, locale).localeCompare(pick(b.title, locale), locale)) : [...l].sort((a, b) => b.published_at.localeCompare(a.published_at));
  }, [base, kind, sort, locale]);
  const count = (k: LibraryKind | "all") => (k === "all" ? base.length : base.filter((i) => i.kind === k).length);
  const reset = () => { setKind("all"); setDisc(""); setLevel(""); setLang(""); setQ(""); };
  const discName = (id: string | null) => pick(disciplines.find((d) => d.id === id)?.name, locale);

  return (
    <div>
      {/* Types */}
      <div className="-mx-5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        <div className="flex w-max gap-2">
          {KINDS.map((k) => {
            const Icon = KIND_ICON[k];
            return (
              <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
                className={`flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-[.88rem] font-medium transition-all ${kind === k ? "bg-emerald text-parchment shadow-leaf" : "bg-parchment text-ink-600 hairline hover:bg-parchment-100"}`}>
                <Icon className={`h-4 w-4 ${kind === k ? "text-gold-300" : "text-gold-600"}`} />{t.kinds[k]}
                <span className={`rounded-full px-1.5 text-[.72rem] ${kind === k ? "bg-parchment/15" : "bg-parchment-100"}`} dir="ltr">{count(k)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtres */}
      <div className="mt-4 grid gap-3 rounded-[22px] bg-parchment-100/70 p-4 hairline md:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <label className="relative">
          <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600" />
          <input id="lib-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} className="w-full rounded-full bg-parchment py-2.5 pe-4 ps-11 text-[16px] outline-none hairline focus:border-emerald sm:text-[.9rem]" />
        </label>
        {[
          { id: "lib-disc", label: t.discipline, value: disc, set: setDisc, opts: [["", t.allDisciplines], ...disciplines.map((d) => [d.id, pick(d.name, locale)])] },
          { id: "lib-level", label: t.level, value: level, set: setLevel, opts: [["", t.anyLevel], ...common.levels.map((n, i) => [String(i + 1), n])] },
          { id: "lib-lang", label: t.language, value: lang, set: setLang, opts: [["", t.anyLanguage], ...(["ar", "fr", "en"] as ContentLang[]).map((l) => [l, common.languages[l]])] },
          { id: "lib-sort", label: t.sortLabel, value: sort, set: (v: string) => setSort(v as "recent" | "title"), opts: [["recent", t.sort.recent], ["title", t.sort.title]] },
        ].map((f) => (
          <label key={f.id} className="relative">
            <span className="sr-only">{f.label}</span>
            <select id={f.id} value={f.value} onChange={(e) => f.set(e.target.value)} className={sel}>{f.opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600" />
          </label>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between text-[.85rem] text-ink-400">
        <span aria-live="polite"><span dir="ltr">{list.length}</span> {t.results}</span>
        {(kind !== "all" || disc || level || lang || q) && <button onClick={reset} className="text-emerald underline-offset-4 hover:underline">{t.reset}</button>}
      </div>

      {list.length === 0 ? (
        <p className="mt-8 rounded-[22px] bg-parchment-100 p-12 text-center text-ink-400">{t.empty}</p>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((item) => (
            <li key={item.slug}>
              <button onClick={() => setOpen(item)} className="group flex h-full w-full flex-col overflow-hidden rounded-[22px] bg-parchment text-start transition-all hairline hover:-translate-y-1 hover:shadow-leaf">
                <div className="relative flex h-48 items-stretch justify-center bg-parchment-100/80 px-4 pt-5">
                  <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
                  <Cover item={item} locale={locale} />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[.74rem] text-gold-600">{t.kinds[item.kind]}{item.discipline_id ? ` · ${discName(item.discipline_id)}` : ""}</span>
                  <span className="mt-1.5 font-display text-[1.12rem] leading-snug text-ink transition-colors group-hover:text-emerald">{pick(item.title, locale)}</span>
                  {item.author && <span className="mt-1 text-[.82rem] text-ink-600">{pick(item.author, locale)}</span>}
                  <span className="mt-auto pt-4"><Meta item={item} locale={locale} t={t} /></span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Fiche détaillée */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={pick(open.title, locale)}>
          <div className="absolute inset-0 bg-emerald-900/55 backdrop-blur-sm" onClick={() => setOpen(null)} />
          <div className="relative max-h-[92vh] w-full max-w-3xl animate-fadeUp overflow-y-auto rounded-t-[28px] bg-parchment sm:rounded-[28px]">
            <span className="frame-gold" />
            <button ref={closeRef} onClick={() => setOpen(null)} aria-label={t.close} className="absolute end-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-parchment hairline"><X className="h-5 w-5" /></button>
            <div className="relative grid gap-6 p-6 sm:grid-cols-[220px_1fr] sm:p-8">
              <div className="relative flex h-60 items-stretch justify-center rounded-2xl bg-parchment-100 px-4 pt-6"><div className="zellige pointer-events-none absolute inset-0 rounded-2xl opacity-[.07]" /><Cover item={open} locale={locale} /></div>
              <div>
                <p className="text-[.8rem] text-gold-600">{t.kinds[open.kind]}{open.discipline_id ? ` · ${discName(open.discipline_id)}` : ""}{open.level_rank ? ` · ${common.levels[open.level_rank - 1]}` : ` · ${t.allLevels}`}</p>
                <h2 className="mt-2 font-display text-[1.8rem] leading-tight text-ink">{pick(open.title, locale)}</h2>
                {locale !== "ar" && <p className="mt-1 font-amiri text-[1.2rem] text-emerald" dir="rtl">{open.title.ar}</p>}
                {open.author && <p className="mt-2 text-ink-600">{t.author} : {pick(open.author, locale)}</p>}
                <p className="mt-4 leading-relaxed text-ink-600">{pick(open.description, locale)}</p>
                <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[.84rem]">
                  <div><dt className="inline text-ink-400">{t.language} : </dt><dd className="inline text-ink">{common.languages[open.language]}</dd></div>
                  <div><dt className="inline text-ink-400">{t.published} : </dt><dd className="inline text-ink">{formatDate(open.published_at, locale)}</dd></div>
                </dl>
                <div className="mt-4"><Meta item={open} locale={locale} t={t} /></div>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {open.has_file ? (
                    <a href={`/api/library/${open.slug}?locale=${locale}`} className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700">
                      {open.kind === "audio" || open.kind === "video" ? <PlayCircle className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}{t.open[open.kind]}
                    </a>
                  ) : (
                    <p className="rounded-xl bg-gold/10 px-4 py-3 text-[.86rem] text-gold-600">{t.fileSoon}</p>
                  )}
                  {open.access === "members" && (
                    <a href={`/${locale}/connexion?next=/${locale}/bibliotheque`} className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[.9rem] font-medium text-emerald hairline hover:bg-emerald/5">
                      <LogIn className="h-4 w-4 rtl:-scale-x-100" />{t.signIn}
                    </a>
                  )}
                </div>
                {open.access === "members" && <p className="mt-3 flex items-center gap-1.5 text-[.8rem] text-ink-400"><Lock className="h-3.5 w-3.5" />{t.membersOnly}</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
