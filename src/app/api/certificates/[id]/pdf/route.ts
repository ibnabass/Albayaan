import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getCertificate } from "@/lib/exams/queries";
import { certificatePdfInput } from "@/lib/certificates/content";
import { renderCertificatePdf } from "@/lib/certificates/pdf";

export const runtime = "nodejs";

/** PDF d'une attestation : lisible par son titulaire, ses parents, l'enseignant du groupe et l'admin (RLS). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = req.nextUrl.searchParams.get("locale");
  const locale = isLocale(l) ? l : "fr";
  if (hasSupabase()) {
    const s = await createClient();
    const { data: { user } } = await s!.auth.getUser();
    if (!user) return NextResponse.redirect(new URL(`/${locale}/connexion?next=/${locale}/espace/attestations`, req.url));
  }
  const c = await getCertificate(id);
  if (!c) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (c.revoked) return NextResponse.json({ error: "revoked" }, { status: 410 });
  const bytes = await renderCertificatePdf(certificatePdfInput(c, locale, getMessages(locale)));
  const name = `attestation-${c.serial}-${locale}.pdf`;
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${req.nextUrl.searchParams.get("download") ? "attachment" : "inline"}; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
