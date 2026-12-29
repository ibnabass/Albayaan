import { NextResponse } from "next/server";

/**
 * Ancienne route de paiement direct (étape 0), remplacée par l'assistant d'inscription :
 * le paiement est désormais lancé par submitEnrolment (src/app/[locale]/inscription/actions.ts).
 * Conservée pour répondre proprement aux anciens liens. Ce fichier peut être supprimé.
 */
export function POST() {
  return NextResponse.json({ error: "gone: use /inscription" }, { status: 410 });
}
