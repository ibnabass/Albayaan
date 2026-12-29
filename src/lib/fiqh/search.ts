/**
 * Recherche plein texte BM25 dans le corpus malikite.
 * L'index est construit en mémoire au premier appel (côté serveur uniquement).
 */
import { tokens } from "./arabic";

export type BookKey = "mudawwana" | "tahdhib" | "nawadir" | "bayan" | "tafri" | "talqin" | "uyun" | "bughya";
export type Passage = { id: number; book: BookKey; vol: number; page: number; printed: number | null; chapter: string | null; text: string };
export type Hit = Passage & { score: number };

export type Index = {
  passages: Passage[];
  postings: Map<string, { ids: Int32Array; tf: Uint16Array }>;
  len: Uint16Array;
  avgLen: number;
};

export function buildIndex(passages: Passage[]): Index {
  const tmp = new Map<string, { ids: number[]; tf: number[] }>();
  const len = new Uint16Array(passages.length);
  let total = 0;
  passages.forEach((p, i) => {
    const counts = new Map<string, number>();
    const toks = tokens(p.text + " " + (p.chapter ?? ""));
    for (const t of toks) counts.set(t, (counts.get(t) ?? 0) + 1);
    len[i] = Math.min(65535, toks.length); total += toks.length;
    for (const [t, c] of counts) {
      let e = tmp.get(t);
      if (!e) tmp.set(t, (e = { ids: [], tf: [] }));
      e.ids.push(i); e.tf.push(Math.min(65535, c));
    }
  });
  const postings = new Map<string, { ids: Int32Array; tf: Uint16Array }>();
  for (const [t, e] of tmp) postings.set(t, { ids: Int32Array.from(e.ids), tf: Uint16Array.from(e.tf) });
  return { passages, postings, len, avgLen: total / Math.max(1, passages.length) };
}

export type SearchOptions = { limit?: number; books?: BookKey[]; perBook?: number };

export function search(index: Index, query: string, opts: SearchOptions = {}): Hit[] {
  const { limit = 10, books, perBook = limit } = opts;
  const qt = [...new Set(tokens(query))];
  if (!qt.length) return [];
  const N = index.passages.length, k1 = 1.4, b = 0.75;
  const scores = new Map<number, number>();
  const matched = new Map<number, number>();
  for (const t of qt) {
    const e = index.postings.get(t);
    if (!e) continue;
    const idf = Math.log(1 + (N - e.ids.length + 0.5) / (e.ids.length + 0.5));
    for (let j = 0; j < e.ids.length; j++) {
      const i = e.ids[j], tf = e.tf[j];
      const s = idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * index.len[i] / index.avgLen));
      scores.set(i, (scores.get(i) ?? 0) + s);
      matched.set(i, (matched.get(i) ?? 0) + 1);
    }
  }
  // Bonus aux passages qui contiennent plusieurs termes de la question
  const ranked = [...scores.entries()]
    .map(([i, s]) => [i, s * (1 + 0.35 * ((matched.get(i) ?? 1) - 1))] as const)
    .sort((a, b2) => b2[1] - a[1]);
  const out: Hit[] = []; const count = new Map<BookKey, number>();
  for (const [i, s] of ranked) {
    const p = index.passages[i];
    if (books && !books.includes(p.book)) continue;
    const c = count.get(p.book) ?? 0;
    if (c >= perBook) continue;
    count.set(p.book, c + 1);
    out.push({ ...p, score: Math.round(s * 100) / 100 });
    if (out.length >= limit) break;
  }
  return out;
}

/** Termes de la question présents dans un passage (pour le surlignage) */
export function matchedTerms(query: string, text: string): string[] {
  const q = new Set(tokens(query));
  const words = text.split(/\s+/);
  return [...new Set(words.filter((w) => tokens(w).some((t) => q.has(t))))].slice(0, 30);
}

/** Index sérialisé (fichier data/fiqh/index.json.gz), pour éviter de le reconstruire à chaque démarrage */
export type SerializedIndex = { v: 1; avgLen: number; len: string; terms: string[]; offsets: number[]; ids: string; tf: string };

const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64");
const fromB64 = <T>(s: string, C: { new (buf: ArrayBuffer): T }) => { const b = Buffer.from(s, "base64"); const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); return new C(ab); };

export function serializeIndex(ix: Index): SerializedIndex {
  const terms = [...ix.postings.keys()];
  const offsets: number[] = []; let n = 0;
  for (const t of terms) { offsets.push(n); n += ix.postings.get(t)!.ids.length; }
  offsets.push(n);
  const ids = new Int32Array(n), tf = new Uint16Array(n);
  terms.forEach((t, k) => { const e = ix.postings.get(t)!; ids.set(e.ids, offsets[k]); tf.set(e.tf, offsets[k]); });
  return { v: 1, avgLen: ix.avgLen, len: b64(ix.len), terms, offsets, ids: b64(ids), tf: b64(tf) };
}

export function deserializeIndex(passages: Passage[], s: SerializedIndex): Index {
  const ids = fromB64(s.ids, Int32Array), tf = fromB64(s.tf, Uint16Array);
  const postings = new Map<string, { ids: Int32Array; tf: Uint16Array }>();
  s.terms.forEach((t, k) => postings.set(t, { ids: ids.subarray(s.offsets[k], s.offsets[k + 1]), tf: tf.subarray(s.offsets[k], s.offsets[k + 1]) }));
  return { passages, postings, len: fromB64(s.len, Uint16Array), avgLen: s.avgLen };
}
