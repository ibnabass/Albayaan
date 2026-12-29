import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { env } from "@/lib/env";
import { stripe } from "@/lib/payments/stripe";
import { createServiceClient } from "@/lib/supabase/server";
import { logError } from "@/lib/errorlog";

/** Lève l'erreur Supabase pour que Stripe renvoie l'événement plus tard (réponse 500) */
const ok = <T extends { error: unknown }>(r: T): T => { if (r.error) throw r.error; return r; };

export const runtime = "nodejs";

/**
 * Webhook Stripe → base Supabase.
 * Événements à activer dans Stripe : checkout.session.completed, invoice.paid,
 * customer.subscription.updated, customer.subscription.deleted, charge.refunded.
 * Les e-mails de reçus/factures sont envoyés par Stripe (Paramètres › E-mails clients).
 */
export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  if (!signature || !env.stripeWebhookSecret) return NextResponse.json({ error: "missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), signature, env.stripeWebhookSecret);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  const db = createServiceClient();

  try {
  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session;
      const userId = s.metadata?.user_id; const planId = s.metadata?.plan_id; const enrolmentId = s.metadata?.enrolment_id ?? null;
      if (!userId) break;
      if (s.mode === "payment" && s.payment_status === "paid") {
        ok(await db.from("payments").upsert({
          user_id: userId, plan_id: planId, method: "stripe", status: "succeeded",
          amount_cents: s.amount_total ?? 0, currency: (s.currency ?? "eur").toUpperCase(),
          stripe_checkout_session_id: s.id,
          stripe_payment_intent_id: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id,
          stripe_invoice_id: typeof s.invoice === "string" ? s.invoice : s.invoice?.id ?? null,
          enrolment_id: enrolmentId,   // le trigger payments_enrolment fait passer l'inscription « à valider »
        }, { onConflict: "stripe_checkout_session_id" }));
      }
      if (s.mode === "subscription" && s.subscription) {
        const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
        ok(await db.from("subscriptions").upsert({ user_id: userId, plan_id: planId, status: "active", stripe_subscription_id: subId, enrolment_id: enrolmentId }, { onConflict: "stripe_subscription_id" }));
        if (enrolmentId) await db.from("enrolments").update({ status: "awaiting_validation" }).eq("id", enrolmentId).eq("status", "pending_payment");
      }
      break;
    }

    case "invoice.paid": {
      const inv = event.data.object as Stripe.Invoice & { subscription?: string | { id: string } | null };
      const customerId = typeof inv.customer === "string" ? inv.customer : inv.customer?.id;
      const { data: profile } = await db.from("profiles").select("id").eq("stripe_customer_id", customerId).single();
      if (!profile) break;
      const subId = typeof inv.subscription === "string" ? inv.subscription : inv.subscription?.id ?? null;
      let paymentId: string | null = null;
      if (subId) {
        // Chaque échéance d'abonnement = un paiement
        // Les métadonnées de l'abonnement (plan, inscription) sont recopiées sur la facture par Stripe
        const subMeta = (inv as any).subscription_details?.metadata ?? (inv as any).parent?.subscription_details?.metadata ?? {};
        const { data: sub } = await db.from("subscriptions").select("plan_id, enrolment_id").eq("stripe_subscription_id", subId).maybeSingle();
        const { data: pay } = await db.from("payments").upsert({
          user_id: profile.id, plan_id: sub?.plan_id ?? subMeta.plan_id ?? null, method: "stripe", status: "succeeded",
          amount_cents: inv.amount_paid, currency: inv.currency.toUpperCase(), stripe_invoice_id: inv.id,
          enrolment_id: sub?.enrolment_id ?? subMeta.enrolment_id ?? null,
        }, { onConflict: "stripe_invoice_id" }).select("id").single().then(ok);
        paymentId = pay?.id ?? null;
      } else {
        const { data: pay } = await db.from("payments").select("id").eq("stripe_invoice_id", inv.id).maybeSingle();
        paymentId = pay?.id ?? null;
      }
      ok(await db.from("invoices").upsert({
        user_id: profile.id, payment_id: paymentId, stripe_invoice_id: inv.id, number: inv.number,
        hosted_invoice_url: inv.hosted_invoice_url, pdf_url: inv.invoice_pdf,
        amount_cents: inv.amount_paid, currency: inv.currency.toUpperCase(),
        issued_at: new Date((inv.status_transitions?.paid_at ?? inv.created) * 1000).toISOString(),
      }, { onConflict: "stripe_invoice_id" }));
      break;
    }

    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription & { current_period_end?: number };
      // Selon la version d'API Stripe, la fin de période est sur l'abonnement ou sur son premier élément
      const periodEnd = sub.current_period_end ?? (sub.items?.data?.[0] as { current_period_end?: number } | undefined)?.current_period_end;
      ok(await db.from("subscriptions").update({
        status: sub.status,
        cancel_at_period_end: sub.cancel_at_period_end,
        current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      }).eq("stripe_subscription_id", sub.id));
      break;
    }

    case "charge.refunded": {
      const ch = event.data.object as Stripe.Charge;
      const pi = typeof ch.payment_intent === "string" ? ch.payment_intent : ch.payment_intent?.id;
      if (pi && ch.refunded) await db.from("payments").update({ status: "refunded" }).eq("stripe_payment_intent_id", pi);
      break;
    }
  }

  } catch (e) {
    await logError({ source: "webhook", message: `Stripe ${event.type}: ${(e as { message?: string })?.message ?? String(e)}`, path: "/api/stripe/webhook", meta: { event: event.id } });
    return NextResponse.json({ error: "processing failed" }, { status: 500 });   // Stripe réessaiera
  }

  await db.from("system_status").upsert({ key: "stripe_webhook", value: { at: new Date().toISOString(), type: event.type, livemode: event.livemode }, updated_at: new Date().toISOString() });
  return NextResponse.json({ received: true });
}
