import "server-only";
import { env, hasStripe } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { pick, type PricePlan } from "@/lib/pricing";
import type { Locale } from "@/i18n/config";
import { stripe, stripeLocale, transferReference } from "./stripe";

type Payer = { id: string; email: string | null; fullName: string | null };

/**
 * Démarre le paiement d'une formule (montant relu en base, jamais fourni par le navigateur).
 * Renvoie l'URL vers laquelle rediriger : Stripe Checkout ou page des coordonnées de virement.
 */
export async function startPayment(opts: { plan: PricePlan; payer: Payer; locale: Locale; method: "stripe" | "bank_transfer"; enrolmentId?: string }) {
  const { plan, payer, locale, method, enrolmentId } = opts;
  const admin = createServiceClient();

  if (method === "bank_transfer") {
    if (!plan.allow_bank_transfer) throw new Error("bank transfer not allowed for this plan");
    const reference = transferReference();
    const { error } = await admin.from("payments").insert({
      user_id: payer.id, plan_id: plan.id, enrolment_id: enrolmentId ?? null, method: "bank_transfer", status: "awaiting_validation",
      amount_cents: plan.amount_cents, currency: plan.currency, reference,
    });
    if (error) throw error;
    return `/${locale}/paiement/virement?ref=${reference}`;
  }

  if (!hasStripe()) throw new Error("STRIPE_SECRET_KEY manquant");
  const s = stripe();

  // Un client Stripe par profil : factures et reçus regroupés
  const { data: profile } = await admin.from("profiles").select("stripe_customer_id").eq("id", payer.id).single();
  let customer = profile?.stripe_customer_id as string | null;
  if (!customer) {
    const c = await s.customers.create({ email: payer.email ?? undefined, name: payer.fullName ?? undefined, metadata: { user_id: payer.id }, preferred_locales: [locale] });
    customer = c.id;
    await admin.from("profiles").update({ stripe_customer_id: customer }).eq("id", payer.id);
  }

  const recurring = plan.billing === "monthly";
  const metadata: Record<string, string> = { user_id: payer.id, plan_id: plan.id, plan_code: plan.code, ...(enrolmentId ? { enrolment_id: enrolmentId } : {}) };
  const session = await s.checkout.sessions.create({
    mode: recurring ? "subscription" : "payment",
    customer,
    client_reference_id: payer.id,
    locale: stripeLocale(locale),
    line_items: [{
      quantity: 1,
      price_data: {
        currency: plan.currency.toLowerCase(),
        unit_amount: plan.amount_cents,
        product_data: { name: pick(plan.label, locale), metadata: { plan_code: plan.code } },
        ...(recurring ? { recurring: { interval: "month" as const } } : {}),
      },
    }],
    metadata,
    ...(recurring
      ? { subscription_data: { metadata } }
      : { payment_intent_data: { metadata }, invoice_creation: { enabled: true, invoice_data: { metadata } } }),
    success_url: `${env.siteUrl}/${locale}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.siteUrl}/${locale}/espace/inscriptions`,
  });
  return session.url!;
}
