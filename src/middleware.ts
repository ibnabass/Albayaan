import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, locales } from "@/i18n/config";
import { updateSession } from "@/lib/supabase/middleware";

/** 1) Préfixe de langue obligatoire (/fr, /ar, /en)  2) Rafraîchissement de la session Supabase */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const first = pathname.split("/")[1];

  if (!isLocale(first)) {
    const cookie = req.cookies.get("NEXT_LOCALE")?.value;
    const accepted = (req.headers.get("accept-language") ?? "").split(",").map((s) => s.trim().slice(0, 2).toLowerCase());
    const locale = isLocale(cookie) ? cookie : accepted.find((l) => isLocale(l)) ?? defaultLocale;
    const url = req.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  return updateSession(req, NextResponse.next({ request: req }));
}

export const config = {
  // Ni les API, ni les fichiers statiques
  matcher: ["/((?!api|auth|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};

