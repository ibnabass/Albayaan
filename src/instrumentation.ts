/**
 * Supervision : toute erreur non gérée côté serveur (pages, actions, routes API)
 * est inscrite dans le journal d'erreurs, consultable dans Administration › Système.
 */
export async function register() { /* rien à initialiser */ }

export async function onRequestError(
  err: unknown,
  request: { path: string; method: string },
  context: { routerKind: string; routePath: string; routeType: string },
) {
  if (process.env.NEXT_RUNTIME !== "nodejs") { console.error(err); return; }
  const e = err as Error & { digest?: string };
  // Les redirections et 404 volontaires ne sont pas des erreurs
  if (e?.digest?.startsWith("NEXT_REDIRECT") || e?.digest?.startsWith("NEXT_HTTP_ERROR_FALLBACK") || e?.digest === "NEXT_NOT_FOUND") return;
  const { logError } = await import("@/lib/errorlog");
  await logError({
    source: "server", message: e?.message ?? String(err), digest: e?.digest, stack: e?.stack,
    path: request.path, method: request.method, meta: { route: context.routePath, type: context.routeType },
  });
}
