import { expect, test } from "@playwright/test";

/** Application installable : manifeste, service worker, hors ligne, navigation mobile */

test("manifeste par langue, installable", async ({ request }) => {
  for (const [l, dir] of [["fr", "ltr"], ["ar", "rtl"], ["en", "ltr"]] as const) {
    const res = await request.get(`/${l}/manifest.webmanifest`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("application/manifest+json");
    const m = await res.json();
    expect(m.display).toBe("standalone");
    expect(m.lang).toBe(l);
    expect(m.dir).toBe(dir);
    expect(m.start_url).toBe(`/${l}/espace?source=app`);
    for (const size of ["192x192", "512x512"]) expect(m.icons.some((i: { sizes: string; purpose: string }) => i.sizes === size && i.purpose === "maskable")).toBe(true);
    for (const icon of m.icons) expect((await request.get(icon.src)).status()).toBe(200);
    expect(m.shortcuts.length).toBeGreaterThanOrEqual(3);
  }
});

test("la page déclare le manifeste et l'icône iPhone", async ({ page }) => {
  await page.goto("/ar");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/ar/manifest.webmanifest");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", /apple-touch-icon\.png/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0D4A3E");
});

test("service worker : hors ligne, page déjà vue puis page de repli", async ({ page, context }) => {
  await page.goto("/fr/al-minbar");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();                                   // la page passe désormais par le service worker
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.goto("/fr/espace/emploi-du-temps");         // mise en cache (pages personnelles)
  await context.setOffline(true);
  await page.goto("/fr/espace/emploi-du-temps");
  await expect(page.locator("h1").first()).toBeVisible();  // dernière version consultée
  await page.goto("/fr/bibliotheque");                    // jamais vue : page « hors ligne »
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vous êtes hors ligne");
  await context.setOffline(false);
});

test("barre d'onglets de l'application sur téléphone @mobile", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile");
  await page.goto("/ar/espace");
  const bar = page.getByRole("navigation", { name: "تنقّل التطبيق" });
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("link")).toHaveCount(5);
  await bar.getByRole("link", { name: /الجدول/ }).click();
  await expect(page).toHaveURL(/\/ar\/espace\/emploi-du-temps/);
  await page.goto("/ar/formations");                     // hors des espaces, dans le navigateur : pas de barre
  await expect(page.getByRole("navigation", { name: "تنقّل التطبيق" })).toHaveCount(0);
});

test("page Application et code QR @mobile", async ({ page }) => {
  await page.goto("/fr/application");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Al Qalam, dans votre poche");
  await expect(page.getByRole("heading", { name: "Installer en quelques secondes" })).toBeVisible();
  await expect(page.locator("details")).toHaveCount(5);
});

test("notifications : réglage de l'appareil et colonnes e-mail / téléphone", async ({ page }) => {
  await page.goto("/fr/notifications");
  await expect(page.getByRole("heading", { name: "Notifications sur cet appareil" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Téléphone" })).toBeVisible();
  await expect(page.locator('input[name="push_messages"]')).toBeChecked();
});

test("routes push et déconnexion protégées", async ({ request }) => {
  expect((await request.post("/api/push/hook", { data: {} })).status()).toBe(401);
  expect((await request.post("/api/push/subscribe", { data: {} })).status()).toBe(503);   // non configuré en démonstration
  expect((await request.post("/api/push/subscribe", { data: {}, headers: { origin: "https://evil.example" } })).status()).toBe(403);
  expect((await request.post("/auth/signout", { form: { locale: "en" }, maxRedirects: 0 })).status()).toBe(303);
  const sw = await request.get("/sw.js");
  expect(sw.headers()["cache-control"]).toContain("no-cache");
});
