import { NextResponse } from "next/server";
import { hasFiqhAssistant } from "@/lib/env";
import { isLocale } from "@/i18n/config";
import { rateLimit } from "@/lib/ratelimit";
import { ask, searchTexts } from "@/lib/fiqh/assistant";

export const runtime = "nodejs";
export const maxDuration = 60;

/** POST { question, locale } → réponse rédigée à partir des textes malikites, avec ses sources */
export async function POST(req: Request) {
  let body: { question?: unknown; locale?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const locale = typeof body.locale === "string" && isLocale(body.locale) ? body.locale : "fr";
  if (question.length < 3 || question.length > 1200) return NextResponse.json({ error: "length" }, { status: 400 });

  // Sans clé API : recherche dans les textes seulement
  if (!hasFiqhAssistant()) {
    if (!(await rateLimit("fiqhSearch"))) return NextResponse.json({ error: "rate" }, { status: 429 });
    const r = await searchTexts(question);
    return NextResponse.json({ mode: "search", ...r, notice: "assistant_off" });
  }
  if (!(await rateLimit("fiqhAsk")) || !(await rateLimit("fiqhGlobal", "global"))) {
    return NextResponse.json({ error: "rate" }, { status: 429 });
  }
  try {
    const r = await ask(question, locale);
    return NextResponse.json({ mode: "ai", ...r }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[fiqh] assistant", e);
    // L'API ne répond pas : on donne quand même les passages
    const r = await searchTexts(question).catch(() => ({ arabicQuery: "", hits: [] }));
    return NextResponse.json({ mode: "search", ...r, notice: "assistant_error" });
  }
}
