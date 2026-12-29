/** Configuration centralisée — toutes les valeurs viennent des variables d'environnement. */
export type VideoProviderId = "zoom" | "livekit" | "daily";

export const env = {
  /** URL publique (https://academie-albayan.com en production) */
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  videoProvider: (process.env.VIDEO_PROVIDER ?? "zoom") as VideoProviderId,
  zoom: {
    accountId: process.env.ZOOM_ACCOUNT_ID ?? "",
    clientId: process.env.ZOOM_CLIENT_ID ?? "",
    clientSecret: process.env.ZOOM_CLIENT_SECRET ?? "",
  },
  /** Coordonnées publiques affichées sur la page Contact */
  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "",
    address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS ?? "",
  },
  /** E-mails transactionnels (Resend) et tâche planifiée */
  email: {
    resendKey: process.env.RESEND_API_KEY ?? "",
    from: process.env.EMAIL_FROM ?? "",               // ex. "Académie Al-Bayan <notifications@academie-albayan.com>"
    replyTo: process.env.EMAIL_REPLY_TO ?? "",
  },
  cronSecret: process.env.CRON_SECRET ?? "",
  /** Assistant de fiqh (API Anthropic). Sans clé : la page Fiqh propose la recherche dans les textes seulement. */
  fiqh: {
    apiKey: process.env.ANTHROPIC_API_KEY ?? "",
    model: process.env.FIQH_MODEL ?? "claude-sonnet-5-5",          // rédaction de la réponse
    fastModel: process.env.FIQH_MODEL_FAST ?? "claude-haiku-5-5",  // traduction de la question en mots-clés arabes
    apiUrl: process.env.FIQH_API_URL ?? "https://api.anthropic.com/v1/messages",  // modifiable pour les tests
  },
  /** Notifications push (application installable). Clés générées par : npx web-push generate-vapid-keys */
  push: {
    publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
    privateKey: process.env.VAPID_PRIVATE_KEY ?? "",
    subject: process.env.VAPID_SUBJECT ?? "",              // ex. « mailto:contact@academie-albayan.com »
    webhookSecret: process.env.PUSH_WEBHOOK_SECRET ?? "",  // protège /api/push/hook (webhook Supabase)
  },
  /** Informations légales (mentions légales, confidentialité, conditions) */
  legal: {
    entity: process.env.LEGAL_ENTITY_NAME ?? "",          // ex. « Association Académie Al-Bayan »
    status: process.env.LEGAL_STATUS ?? "",               // ex. « Association loi 1901 »
    registration: process.env.LEGAL_REGISTRATION ?? "",   // ex. « RNA W751234567 · SIRET 123 456 789 00012 »
    address: process.env.LEGAL_ADDRESS ?? process.env.NEXT_PUBLIC_CONTACT_ADDRESS ?? "",
    director: process.env.LEGAL_PUBLICATION_DIRECTOR ?? "",
    privacyEmail: process.env.LEGAL_PRIVACY_EMAIL ?? process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
    vat: process.env.LEGAL_VAT_NOTE ?? "",                // ex. « TVA non applicable, art. 293 B du CGI »
    mediator: process.env.LEGAL_MEDIATOR ?? "",           // médiateur de la consommation (nom + site)
  },
  bank: {
    holder: process.env.BANK_ACCOUNT_HOLDER ?? "Académie Al-Bayan",
    iban: process.env.BANK_IBAN ?? "",
    bic: process.env.BANK_BIC ?? "",
  },
};

export const hasSupabase = () => Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const hasStripe = () => Boolean(env.stripeSecretKey);
export const hasEmail = () => Boolean(env.email.resendKey && env.email.from);
export const hasFiqhAssistant = () => Boolean(env.fiqh.apiKey);
export const hasPush = () => Boolean(env.push.publicKey && env.push.privateKey && env.push.subject);

/** Production réelle (Vercel « production »), par opposition aux aperçus et au développement */
export const isProduction = () => process.env.VERCEL_ENV === "production" || (process.env.NODE_ENV === "production" && !process.env.VERCEL_ENV && env.siteUrl.startsWith("https://"));
