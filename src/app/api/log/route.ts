import { NextResponse, type NextRequest } from "next/server";
import { logError } from "@/lib/errorlog";
import { rateLimit } from "@/lib/ratelimit";
import { env } from "@/lib/env";

export const runtime = "nodejs";

/** Erreurs du navigateur (écrans d'erreur) → journal. Limité en taille et en débit, même origine uniquement. */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin && origin !== env.siteUrl) return new NextResponse(null, { status: 403 });
  const raw = await req.text();
  if (raw.length > 16_000) return new NextResponse(null, { status: 413 });
  if (!(await rateLimit("clientError"))) return new NextResponse(null, { status: 429 });
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(raw); } catch { return new NextResponse(null, { status: 400 }); }
  const s = (k: string) => (typeof body[k] === "string" ? (body[k] as string) : null);
  await logError({ source: "client", message: s("message") ?? "(client)", digest: s("digest"), path: s("path"), stack: s("stack"),
    meta: { ua: (req.headers.get("user-agent") ?? "").slice(0, 200) } });
  return new NextResponse(null, { status: 204 });
}
