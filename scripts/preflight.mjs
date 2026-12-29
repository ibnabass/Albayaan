#!/usr/bin/env node
/**
 * Vérification avant mise en ligne : npm run preflight [-- --online]
 * Lit .env.local puis les variables d'environnement, contrôle la présence et le format de chaque réglage,
 * et (avec --online) teste la connexion à Supabase, la présence des migrations et des espaces de stockage,
 * ainsi que les clés Stripe et Resend. N'affiche jamais de valeur secrète.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";

const env = { ...parseEnv(".env.local"), ...process.env };
const online = process.argv.includes("--online");
let errors = 0, warnings = 0;
const ok = (m) => console.log(`  \x1b[32m✓\x1b[0m ${m}`);
const warn = (m) => { warnings++; console.log(`  \x1b[33m!\x1b[0m ${m}`); };
const fail = (m) => { errors++; console.log(`  \x1b[31m✗\x1b[0m ${m}`); };
const section = (t) => console.log(`\n\x1b[1m${t}\x1b[0m`);
const has = (k) => Boolean(env[k] && String(env[k]).trim());

function parseEnv(file) {
  if (!existsSync(file)) return {};
  const out = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

section("Site");
const site = env.NEXT_PUBLIC_SITE_URL ?? "";
if (!site) fail("NEXT_PUBLIC_SITE_URL manquant");
else if (!site.startsWith("https://") || site.includes("localhost")) warn(`NEXT_PUBLIC_SITE_URL n'est pas une adresse https publique (${site})`);
else ok(`Adresse publique : ${site}`);

section("Supabase");
has("NEXT_PUBLIC_SUPABASE_URL") && /^https:\/\/.+\.supabase\.co$/.test(env.NEXT_PUBLIC_SUPABASE_URL) ? ok("URL du projet") : fail("NEXT_PUBLIC_SUPABASE_URL manquant ou invalide (https://xxxx.supabase.co)");
has("NEXT_PUBLIC_SUPABASE_ANON_KEY") ? ok("Clé publique (anon)") : fail("NEXT_PUBLIC_SUPABASE_ANON_KEY manquant");
has("SUPABASE_SERVICE_ROLE_KEY") ? ok("Clé de service (serveur uniquement)") : fail("SUPABASE_SERVICE_ROLE_KEY manquant (e-mails, webhooks, invitations, limitation de débit)");
if (has("SUPABASE_SERVICE_ROLE_KEY") && Object.keys(env).some((k) => k.startsWith("NEXT_PUBLIC_") && env[k] === env.SUPABASE_SERVICE_ROLE_KEY)) fail("La clé de service est exposée dans une variable NEXT_PUBLIC_ : retirez-la immédiatement");

section("Paiements");
const sk = env.STRIPE_SECRET_KEY ?? "";
if (!sk) fail("STRIPE_SECRET_KEY manquant");
else if (/^(sk|rk)_live_/.test(sk)) ok("Stripe en mode réel");
else warn("Stripe en mode test : passez à la clé sk_live_ pour encaisser réellement");
(env.STRIPE_WEBHOOK_SECRET ?? "").startsWith("whsec_") ? ok("Secret du webhook Stripe") : fail("STRIPE_WEBHOOK_SECRET manquant (whsec_…)");
has("BANK_IBAN") && has("BANK_BIC") ? ok("IBAN et BIC pour les virements") : warn("BANK_IBAN / BANK_BIC absents : le virement affichera des coordonnées vides");

section("E-mails et tâches planifiées");
(env.RESEND_API_KEY ?? "").startsWith("re_") ? ok("Clé Resend") : fail("RESEND_API_KEY manquant (re_…) : aucun e-mail ne partira");
const from = env.EMAIL_FROM ?? "";
if (!from) fail("EMAIL_FROM manquant");
else {
  const fromDomain = (from.match(/@([^>\s]+)/) ?? [])[1];
  const siteDomain = site.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  fromDomain && siteDomain && !fromDomain.endsWith(siteDomain) ? warn(`EMAIL_FROM (${fromDomain}) n'utilise pas le domaine du site (${siteDomain}) : vérifiez ce domaine dans Resend`) : ok(`Expéditeur : ${from}`);
}
(env.CRON_SECRET ?? "").length >= 24 ? ok("CRON_SECRET (protège /api/cron/dispatch)") : fail("CRON_SECRET manquant ou trop court (24 caractères minimum)");

section("Application installable (notifications push)");
if (has("NEXT_PUBLIC_VAPID_PUBLIC_KEY") && has("VAPID_PRIVATE_KEY")) {
  /^B[A-Za-z0-9_-]{85,88}$/.test(env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) ? ok("Clés VAPID") : fail("NEXT_PUBLIC_VAPID_PUBLIC_KEY ne ressemble pas à une clé publique VAPID (npx web-push generate-vapid-keys)");
  /^mailto:|^https:\/\//.test(env.VAPID_SUBJECT ?? "") ? ok(`Contact VAPID : ${env.VAPID_SUBJECT}`) : fail("VAPID_SUBJECT manquant (ex. mailto:contact@academie-albayan.com)");
  (env.PUSH_WEBHOOK_SECRET ?? "").length >= 24 ? ok("Secret du webhook push") : warn("PUSH_WEBHOOK_SECRET absent : les notifications partiront au plus tard au passage de la tâche planifiée (15 min)");
} else warn("Notifications push non configurées (NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY) : l'application s'installe, mais sans notifications");

section("Contact et mentions légales");
has("NEXT_PUBLIC_CONTACT_EMAIL") ? ok("E-mail de contact public") : warn("NEXT_PUBLIC_CONTACT_EMAIL absent");
for (const [k, label] of [["LEGAL_ENTITY_NAME", "Éditeur"], ["LEGAL_ADDRESS", "Adresse de l'éditeur"], ["LEGAL_PUBLICATION_DIRECTOR", "Directeur de la publication"], ["LEGAL_REGISTRATION", "Immatriculation (RNA/SIRET)"], ["LEGAL_MEDIATOR", "Médiateur de la consommation"]]) {
  has(k) ? ok(label) : (k === "LEGAL_REGISTRATION" || k === "LEGAL_MEDIATOR" ? warn : fail)(`${label} : ${k} manquant (affiché « à compléter » sur les pages légales)`);
}

section("Visio");
has("ZOOM_ACCOUNT_ID") && has("ZOOM_CLIENT_ID") && has("ZOOM_CLIENT_SECRET") ? ok("API Zoom") : warn("API Zoom non configurée : collez les liens Zoom dans chaque groupe (facultatif)");

if (online) {
  section("Vérifications en ligne");
  const base = env.NEXT_PUBLIC_SUPABASE_URL, svc = env.SUPABASE_SERVICE_ROLE_KEY;
  if (base && svc) {
    const h = { apikey: svc, Authorization: `Bearer ${svc}` };
    try {
      const r = await fetch(`${base}/rest/v1/disciplines?select=id&limit=1`, { headers: h });
      r.ok ? ok("Base de données joignable") : fail(`Base de données : HTTP ${r.status}`);
      const last = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort().at(-1);
      const probe = await fetch(`${base}/rest/v1/system_status?select=key&limit=1`, { headers: h });
      probe.ok ? ok(`Migrations à jour (dernière : ${last})`) : fail(`Migrations incomplètes : lancez « npm run db:push » (dernière attendue : ${last})`);
      const b = await fetch(`${base}/storage/v1/bucket`, { headers: h });
      const buckets = b.ok ? (await b.json()).map((x) => x.id) : [];
      const missing = ["course", "media", "library"].filter((x) => !buckets.includes(x));
      missing.length ? fail(`Espaces de stockage manquants : ${missing.join(", ")}`) : ok("Espaces de stockage course, media, library");
      const s = await fetch(`${base}/rest/v1/teachers?select=id&is_sample=eq.true&limit=1`, { headers: h });
      if (s.ok && (await s.json()).length) warn("Du contenu d'exemple est encore présent (Administration › Système › Supprimer le contenu d'exemple)");
    } catch (e) { fail(`Supabase injoignable : ${e.message}`); }
  }
  if (sk) {
    const r = await fetch("https://api.stripe.com/v1/balance", { headers: { Authorization: `Bearer ${sk}` } }).catch(() => null);
    r?.ok ? ok("Clé Stripe acceptée") : fail("Clé Stripe refusée");
  }
  if (env.RESEND_API_KEY) {
    const r = await fetch("https://api.resend.com/domains", { headers: { Authorization: `Bearer ${env.RESEND_API_KEY}` } }).catch(() => null);
    if (!r?.ok) fail("Clé Resend refusée");
    else {
      const domains = (await r.json()).data ?? [];
      const d = (from.match(/@([^>\s]+)/) ?? [])[1];
      const dom = domains.find((x) => d?.endsWith(x.name));
      dom?.status === "verified" ? ok(`Domaine d'envoi vérifié : ${dom.name}`) : fail(`Domaine d'envoi ${d ?? "?"} non vérifié dans Resend (enregistrements DNS)`);
    }
  }
  if (site.startsWith("https://")) {
    const r = await fetch(`${site}/api/health`).catch(() => null);
    r?.ok ? ok(`Site en ligne : ${site}/api/health`) : warn(`${site}/api/health ne répond pas encore`);
  }
}

console.log(`\n${errors ? `\x1b[31m${errors} point(s) bloquant(s)\x1b[0m` : "\x1b[32mAucun point bloquant\x1b[0m"}${warnings ? `, ${warnings} point(s) à vérifier` : ""}.${online ? "" : " Ajoutez « -- --online » pour tester les connexions."}\n`);
process.exit(errors ? 1 : 0);
