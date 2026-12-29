import "server-only";
import Stripe from "stripe";
import { env } from "@/lib/env";

let client: Stripe | null = null;
export function stripe() {
  if (!env.stripeSecretKey) throw new Error("STRIPE_SECRET_KEY manquant");
  client ??= new Stripe(env.stripeSecretKey, { appInfo: { name: "Académie Al-Bayan" } });
  return client;
}

/** Stripe Checkout ne propose pas l'arabe : on laisse Stripe choisir (« auto ») dans ce cas. */
export const stripeLocale = (l: string): Stripe.Checkout.SessionCreateParams.Locale => (l === "fr" || l === "en" ? l : "auto");

/** Référence de virement lisible : AB-7K3Q9P */
export function transferReference() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "AB-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
