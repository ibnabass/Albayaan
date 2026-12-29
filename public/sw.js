/* Service worker — Académie Al-Bayan (application installable)
 *
 *  · Fichiers statiques de Next.js (/_next/static, nommés par empreinte) et icônes : cache d'abord.
 *  · Pages : réseau d'abord ; en cas de coupure, dernière version consultée, sinon page « hors ligne ».
 *    Les pages personnelles (espace, enseignant) vont dans un cache séparé, vidé à la déconnexion.
 *    Administration, connexion, messages, paiement, API : jamais mises en cache.
 *  · Notifications push : affichage et ouverture de la bonne page.
 *
 *  Changer VERSION force la mise à jour (l'application propose alors « Mettre à jour »).
 */
const VERSION = "albayan-2026-12-19";
const STATIC = `static-${VERSION}`;
const PAGES = `pages-${VERSION}`;
const PRIVATE = "private";                 // conservé d'une version à l'autre, vidé à la déconnexion
const LOCALES = ["fr", "ar", "en"];
const OFFLINE = (l) => `/${l}/hors-ligne`;

const NEVER = /^\/(api|auth|_next\/data)\/|^\/(fr|ar|en)\/(admin|connexion|messages|notifications|paiement|inscription|verifier)(\/|$)/;
const PRIVATE_PAGES = /^\/(fr|ar|en)\/(espace|enseignant)(\/|$)/;
const MAX_PAGES = 40;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC);
    for (const l of LOCALES) {
      try {
        const res = await fetch(OFFLINE(l), { cache: "no-store" });
        if (!res.ok) continue;
        const html = await res.clone().text();
        await cache.put(OFFLINE(l), res);
        // Feuilles de style et scripts de la page hors ligne, pour qu'elle s'affiche dans la charte
        const assets = [...new Set([...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]))];
        await Promise.all(assets.map((a) => cache.add(a).catch(() => undefined)));
      } catch { /* hors ligne pendant l'installation : réessayé à la prochaine visite */ }
    }
    await cache.addAll(["/icons/icon-192.png", "/icons/badge-96.png"]).catch(() => undefined);
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = new Set([STATIC, PAGES, PRIVATE]);
    for (const k of await caches.keys()) if (!keep.has(k)) await caches.delete(k);
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => undefined);
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
  if (event.data === "CLEAR_PRIVATE") event.waitUntil(Promise.all([caches.delete(PRIVATE), caches.delete(PAGES)]));
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function handleNavigation(event, url) {
  const isPrivate = PRIVATE_PAGES.test(url.pathname);
  const cacheName = isPrivate ? PRIVATE : PAGES;
  try {
    const res = (await event.preloadResponse) || (await fetch(event.request));
    // Seules les pages réussies et sans redirection (ex. vers la connexion) sont gardées
    if (res.ok && res.type === "basic" && !res.redirected) {
      const copy = res.clone();
      event.waitUntil(caches.open(cacheName).then((c) => c.put(url.pathname, copy)).then(() => trim(cacheName, MAX_PAGES)));
    }
    return res;
  } catch {
    const cached = await caches.match(url.pathname, { cacheName });
    if (cached) return cached;
    const l = LOCALES.find((x) => url.pathname.startsWith(`/${x}`)) ?? "fr";
    return (await caches.match(OFFLINE(l))) || new Response("Hors ligne", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  if (req.mode === "navigate" && !NEVER.test(url.pathname)) {
    event.respondWith(handleNavigation(event, url));
  }
  // Tout le reste (API, données React Server Components, admin…) : réseau, sans cache
});

// ── Notifications push ────────────────────────────────────────────
self.addEventListener("push", (event) => {
  let p = {};
  try { p = event.data ? event.data.json() : {}; } catch { p = { title: "Académie Al-Bayan", body: event.data ? event.data.text() : "" }; }
  event.waitUntil(self.registration.showNotification(p.title || "Académie Al-Bayan", {
    body: p.body || "",
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
    tag: p.tag || undefined,
    renotify: Boolean(p.tag),
    lang: p.lang || "fr",
    dir: p.dir || "auto",
    data: { url: p.url || "/" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const same = wins.find((w) => w.url === target);
    if (same) return same.focus();
    if (wins[0] && "navigate" in wins[0]) { await wins[0].navigate(target).catch(() => undefined); return wins[0].focus(); }
    return self.clients.openWindow(target);
  })());
});

// Abonnement renouvelé par le navigateur : on le réenregistre
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil((async () => {
    const key = event.oldSubscription?.options?.applicationServerKey;
    if (!key) return;
    const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ subscription: sub.toJSON() }) });
  })());
});
