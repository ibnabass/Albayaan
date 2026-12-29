import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/ratelimit";
import { searchTexts } from "@/lib/fiqh/assistant";
import type { BookKey } from "@/lib/fiqh/search";
import { BOOK_KEYS } from "@/lib/fiqh/books";

export const runtime = "nodejs";

/** GET ?q=...&book=... → passages des livres, sans IA (gratuit) */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 300);
  const book = url.searchParams.get("book") as BookKey | null;
  if (q.length < 2) return NextResponse.json({ error: "length" }, { status: 400 });
  if (!(await rateLimit("fiqhSearch"))) return NextResponse.json({ error: "rate" }, { status: 429 });
  const r = await searchTexts(q, book && BOOK_KEYS.includes(book) ? [book] : undefined);
  return NextResponse.json(r, { headers: { "cache-control": "public, max-age=3600" } });
}
