/**
 * Construit data/fiqh/corpus.json.gz et data/fiqh/index.json.gz à partir d'un fichier de passages (JSON Lines).
 * Usage :
 *   npx esbuild scripts/build-fiqh-index.ts --bundle --platform=node --outfile=/tmp/fiqh-index.cjs
 *   node /tmp/fiqh-index.cjs passages.jsonl
 * Chaque ligne : { id, book, vol, page, printed, chapter, text }
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { buildIndex, serializeIndex, type Passage } from "../src/lib/fiqh/search";

const src = process.argv[2];
if (!src) { console.error("usage: node fiqh-index.cjs passages.jsonl"); process.exit(1); }
const passages: Passage[] = readFileSync(src, "utf8").trim().split("\n").map((l, i) => {
  const p = JSON.parse(l);
  return { id: i, book: p.book, vol: p.vol, page: p.page, printed: p.printed ?? null, chapter: p.chapter ?? null, text: p.text };
});
const t = Date.now();
const index = buildIndex(passages);
mkdirSync("data/fiqh", { recursive: true });
writeFileSync("data/fiqh/corpus.json.gz", gzipSync(JSON.stringify(passages), { level: 9 }));
writeFileSync("data/fiqh/index.json.gz", gzipSync(JSON.stringify(serializeIndex(index)), { level: 9 }));
console.log(`${passages.length} passages, ${index.postings.size} termes, ${Date.now() - t} ms`);
