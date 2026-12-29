/** @type {import('next').NextConfig} */

// Domaines externes autorisés par la politique de sécurité du contenu (CSP)
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabase.replace(/^http/, "ws");
const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  // Next.js injecte de petits scripts en ligne pour l'hydratation ; 'unsafe-eval' seulement en développement
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${supabase} ${supabaseWs}`.trim(),
  `media-src 'self' blob: ${supabase}`.trim(),
  "frame-src https://www.youtube-nocookie.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.stripe.com",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.stripe.com\")" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

export default {
  reactStrictMode: true,
  poweredByHeader: false,
  // Polices des attestations PDF, lues à l'exécution par /api/certificates/[id]/pdf
  // Polices des attestations et corpus du fiqh, lus à l'exécution par les routes serveur
  outputFileTracingIncludes: {
    "/api/certificates/[id]/pdf": ["./assets/fonts/**"],
    "/api/fiqh/ask": ["./data/fiqh/**"],
    "/api/fiqh/search": ["./data/fiqh/**"],
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Le service worker doit toujours être relu, pour que les mises à jour arrivent
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Content-Type", value: "application/javascript; charset=utf-8" }] },
      { source: "/icons/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    ];
  },
};
