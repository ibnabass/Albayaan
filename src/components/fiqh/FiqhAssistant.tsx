"use client";

import { Fragment, useRef, useState } from "react";
import { AlertTriangle, BookOpen, Check, ChevronDown, Copy, Loader2, MessageCircleQuestion, Search, Sparkles } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { BOOKS, BOOK_KEYS } from "@/lib/fiqh/books";
import type { BookKey } from "@/lib/fiqh/search";

type T = Messages["fiqh"];
type Source = { id: number; n?: number; book: BookKey; vol: number; page: number; printed: number | null; chapter: string | null; text: string; ref: string };
type AskResponse = { mode: "ai" | "search"; answer?: string; sources?: Source[]; hits?: Source[]; arabicQuery?: string; notice?: "assistant_off" | "assistant_error"; error?: string };

const THEMES = ["purification", "prayer", "fasting", "zakat", "hajj", "marriage", "divorce", "inheritance", "trade", "oaths", "food", "justice"] as const;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/** Mise en forme minimale de la réponse : paragraphes, listes « - », **gras**, renvois [n] cliquables */
function Answer({ text, onCite }: { text: string; onCite: (n: number) => void }) {
  const inline = (s: string, key: string) =>
    s.split(/(\*\*[^*]+\*\*|\[\d{1,2}\])/g).map((part, i) => {
      const k = `${key}-${i}`;
      if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={k} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
      const m = part.match(/^\[(\d{1,2})\]$/);
      if (m) return (
        <button key={k} type="button" onClick={() => onCite(Number(m[1]))} className="mx-0.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-emerald/10 px-1 align-[1px] text-[.72rem] font-semibold text-emerald hover:bg-emerald hover:text-parchment" aria-label={`source ${m[1]}`}>
          {m[1]}
        </button>
      );
      return <Fragment key={k}>{part}</Fragment>;
    });
  // Regroupe les lignes : listes « - » consécutives d'un côté, paragraphes de l'autre
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const l = raw.trimEnd();
    if (!l.trim()) { blocks.push({ list: false, lines: [] }); continue; }
    const isItem = /^\s*[-•*]\s+/.test(l);
    const last = blocks[blocks.length - 1];
    if (last && last.lines.length && last.list === isItem) last.lines.push(isItem ? l.replace(/^\s*[-•*]\s+/, "") : l);
    else blocks.push({ list: isItem, lines: [isItem ? l.replace(/^\s*[-•*]\s+/, "") : l] });
  }
  return (
    <div className="space-y-3 text-[.98rem] leading-relaxed text-ink-600">
      {blocks.filter((b) => b.lines.length).map((b, i) => b.list
        ? <ul key={i} className="list-disc space-y-1 ps-5">{b.lines.map((l, j) => <li key={j}>{inline(l, `${i}-${j}`)}</li>)}</ul>
        : <p key={i}>{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, `${i}-${j}`)}</Fragment>)}</p>)}
    </div>
  );
}

function SourceCard({ s, t, bookName, open, onToggle }: { s: Source; t: T; bookName: string; open: boolean; onToggle: () => void }) {
  const long = s.text.length > 420;
  return (
    <article id={s.n ? `src-${s.n}` : undefined} className="scroll-mt-28 rounded-2xl bg-parchment p-4 hairline transition-shadow target:shadow-leaf">
      <header className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        {s.n && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-emerald px-1.5 text-[.76rem] font-semibold text-parchment">{s.n}</span>}
        <span className="font-medium text-ink">{bookName}</span>
        <span className="text-[.8rem] text-ink-400">{BOOKS[s.book]?.multiVol && <>{fill(t.vol, { v: s.vol })} · </>}{fill(t.page, { p: s.printed ?? s.page })}</span>
        {s.chapter && <span lang="ar" dir="rtl" className="rounded-full bg-gold/[.12] px-2 py-0.5 text-[.74rem] text-gold-600">{s.chapter}</span>}
      </header>
      <p lang="ar" dir="rtl" className="font-amiri text-[1.08rem] leading-[1.95] text-ink">
        {open || !long ? s.text : `${s.text.slice(0, 420)}…`}
      </p>
      {long && (
        <button type="button" onClick={onToggle} className="mt-1 inline-flex items-center gap-1 text-[.8rem] font-medium text-emerald hover:underline">
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />{open ? t.showLess : t.showMore}
        </button>
      )}
    </article>
  );
}

export function FiqhAssistant({ locale, t, bookNames, contactHref }: { locale: Locale; t: T; bookNames: Record<BookKey, string>; contactHref: string }) {
  const [tab, setTab] = useState<"ask" | "search">("ask");
  const [theme, setTheme] = useState<(typeof THEMES)[number]>("divorce");
  const [question, setQuestion] = useState("");
  const [query, setQuery] = useState("");
  const [book, setBook] = useState<BookKey | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<AskResponse | null>(null);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const run = async (kind: "ask" | "search", text: string) => {
    const q = text.trim();
    if (q.length < 3) { setError(t.errors.length); return; }
    setBusy(true); setError(null); setRes(null); setOpen({});
    try {
      const r = kind === "ask"
        ? await fetch("/api/fiqh/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, locale }) })
        : await fetch(`/api/fiqh/search?q=${encodeURIComponent(q)}${book ? `&book=${book}` : ""}`);
      const data = (await r.json()) as AskResponse;
      if (!r.ok) setError(data.error === "rate" ? t.errors.rate : data.error === "length" ? t.errors.length : t.errors.network);
      else { setRes({ ...data, mode: kind === "search" ? "search" : data.mode }); setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }
    } catch {
      setError(t.errors.network);
    } finally {
      setBusy(false);
    }
  };

  const cite = (n: number) => {
    const el = document.getElementById(`src-${n}`);
    if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); history.replaceState(null, "", `#src-${n}`); }
  };
  const list = res?.mode === "ai" ? res.sources ?? [] : res?.hits ?? [];

  return (
    <div className="space-y-8">
      <div className="rounded-[26px] bg-parchment p-5 shadow-leaf hairline sm:p-7">
        <div role="tablist" aria-label={t.title} className="mb-5 inline-flex rounded-full bg-parchment-100 p-1">
          {(["ask", "search"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} id={`fq-tab-${k}`} aria-controls={`fq-panel-${k}`} onClick={() => { setTab(k); setError(null); }}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.9rem] font-medium transition-colors ${tab === k ? "bg-emerald text-parchment" : "text-ink-600 hover:text-emerald"}`}>
              {k === "ask" ? <Sparkles className="h-4 w-4" /> : <Search className="h-4 w-4" />}{t.tabs[k]}
            </button>
          ))}
        </div>

        {tab === "ask" ? (
          <form id="fq-panel-ask" role="tabpanel" aria-labelledby="fq-tab-ask" onSubmit={(e) => { e.preventDefault(); run("ask", question); }}>
            <label htmlFor="fq-question" className="sr-only">{t.tabs.ask}</label>
            <textarea id="fq-question" value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} maxLength={1200} placeholder={t.placeholder}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run("ask", question); }}
              className="w-full resize-y rounded-2xl bg-white/80 px-4 py-3 text-[1rem] leading-relaxed hairline focus:bg-white" />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[.8rem] text-ink-400">{question.length}/1200</p>
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3 font-medium text-parchment shadow-leaf transition hover:bg-emerald/90 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircleQuestion className="h-4 w-4" />}{t.askButton}
              </button>
            </div>

            <div className="mt-6">
              <p id="fq-themes" className="mb-2 text-[.78rem] font-semibold uppercase tracking-[.08em] text-gold-600">{t.themesTitle}</p>
              <div role="radiogroup" aria-labelledby="fq-themes" className="flex flex-wrap gap-1.5">
                {THEMES.map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={theme === k} onClick={() => setTheme(k)}
                    className={`rounded-full px-3 py-1.5 text-[.84rem] transition-colors ${theme === k ? "bg-emerald/10 font-medium text-emerald ring-1 ring-emerald/30" : "bg-parchment-100 text-ink-600 hover:text-emerald"}`}>{t.themes[k]}</button>
                ))}
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {t.examples[theme].map((ex) => (
                  <li key={ex}>
                    <button type="button" onClick={() => { setQuestion(ex); run("ask", ex); }} className="w-full rounded-xl bg-white/60 px-3.5 py-2.5 text-start text-[.88rem] text-ink-600 hairline transition hover:bg-white hover:text-emerald">{ex}</button>
                  </li>
                ))}
              </ul>
            </div>
          </form>
        ) : (
          <form id="fq-panel-search" role="tabpanel" aria-labelledby="fq-tab-search" onSubmit={(e) => { e.preventDefault(); run("search", query); }} className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="fq-query" className="sr-only">{t.tabs.search}</label>
              <input id="fq-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} dir="auto"
                className="h-12 flex-1 rounded-xl bg-white/80 px-4 hairline focus:bg-white" />
              <label htmlFor="fq-book" className="sr-only">{t.booksTitle}</label>
              <select id="fq-book" value={book} onChange={(e) => setBook(e.target.value as BookKey | "")} className="h-12 rounded-xl bg-white/80 px-3 hairline">
                <option value="">{t.allBooks}</option>
                {BOOK_KEYS.map((b) => <option key={b} value={b}>{bookNames[b]}</option>)}
              </select>
              <button type="submit" disabled={busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald px-5 font-medium text-parchment disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}{t.searchButton}
              </button>
            </div>
          </form>
        )}
        {error && <p role="alert" className="mt-4 rounded-xl bg-[#FBF3EF] px-4 py-2.5 text-[.88rem] text-[#8A3428]">{error}</p>}
      </div>

      <div ref={resultRef} aria-live="polite" className="scroll-mt-24">
        {busy && (
          <p className="flex items-center gap-3 rounded-2xl bg-parchment px-5 py-6 text-ink-600 hairline"><Loader2 className="h-5 w-5 animate-spin text-emerald" />{t.asking}</p>
        )}
        {res && !busy && (
          <div className="space-y-6">
            {res.notice && <p className="flex gap-2 rounded-2xl bg-gold/[.12] px-4 py-3 text-[.88rem] text-ink"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />{res.notice === "assistant_off" ? t.assistantOff : t.assistantError}</p>}
            {res.mode === "ai" && res.answer && (
              <section aria-labelledby="fq-answer" className="rounded-[22px] bg-parchment p-5 shadow-leaf hairline sm:p-7">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 id="fq-answer" className="flex items-center gap-2.5 font-display text-[1.5rem] text-ink"><BookOpen className="h-5 w-5 text-gold-600" />{t.answerTitle}</h2>
                  <button type="button" onClick={async () => { await navigator.clipboard?.writeText(res.answer ?? ""); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[.8rem] text-ink-600 hairline hover:text-emerald">
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? t.copied : t.copy}
                  </button>
                </div>
                <div dir={locale === "ar" ? "rtl" : "ltr"}><Answer text={res.answer} onCite={cite} /></div>
                <p className="mt-4 border-t border-[rgba(120,138,132,.25)] pt-3 text-[.78rem] text-ink-400">{t.disclaimer} <a href={contactHref} className="font-medium text-emerald hover:underline">{t.askTeacher}</a></p>
              </section>
            )}
            <section aria-labelledby="fq-sources">
              <h2 id="fq-sources" className="mb-1 font-display text-[1.3rem] text-ink">{res.mode === "ai" ? t.sourcesTitle : fill(t.searchResults, { n: list.length })}</h2>
              {res.mode === "ai" ? <p className="mb-3 text-[.84rem] text-ink-600">{t.sourcesLead}</p> : res.arabicQuery && <p className="mb-3 text-[.8rem] text-ink-400">{fill(t.searchedFor, { q: "" })}<span lang="ar" dir="rtl" className="font-amiri text-[.95rem]">{res.arabicQuery}</span></p>}
              {list.length === 0 ? <p className="rounded-2xl bg-parchment px-5 py-6 text-ink-600 hairline">{t.noResult}</p> : (
                <div className="space-y-3">
                  {list.map((s) => <SourceCard key={s.id} s={s} t={t} bookName={bookNames[s.book]} open={!!open[s.id]} onToggle={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))} />)}
                </div>
              )}
              <p className="mt-3 text-[.76rem] text-ink-400">{t.ocrNote}</p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
