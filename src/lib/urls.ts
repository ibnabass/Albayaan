/**
 * N'accepte que des chemins internes au site pour les redirections après connexion
 * (empêche les redirections ouvertes : //site.com, /\site.com, https://…, javascript:…).
 */
export function safeInternalPath(next: string | null | undefined, fallback: string) {
  const n = (next ?? "").trim();
  if (!n.startsWith("/") || n.startsWith("//") || n.startsWith("/\\") || /[\u0000-\u001f\\]/.test(n)) return fallback;
  return n;
}
