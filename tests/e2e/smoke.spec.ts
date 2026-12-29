import { expect, test, type Page } from "@playwright/test";

const LOCALES = [["fr", "ltr"], ["ar", "rtl"], ["en", "ltr"]] as const;
const PUBLIC = ["", "/application", "/fiqh", "/heritage", "/zakat", "/formations", "/enseignants", "/al-minbar", "/bibliotheque", "/actualites", "/tarifs", "/contact", "/inscription", "/connexion", "/verifier", "/mentions-legales", "/confidentialite", "/conditions"];

/** Relève les erreurs JavaScript et les erreurs console de la page */
function watch(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  return errors;
}

for (const [locale, dir] of LOCALES) {
  test(`pages publiques en ${locale} (${dir}) @mobile`, async ({ page }) => {
    const errors = watch(page);
    for (const path of PUBLIC) {
      const res = await page.goto(`/${locale}${path}`);
      expect(res?.status(), path).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.locator("h1").first()).toBeVisible();
      // aucun débordement horizontal
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `débordement sur ${path}`).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });
}

test("redirection vers la langue du navigateur", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/(fr|ar|en)$/);
});

test("page 404 dans la charte, en arabe @mobile", async ({ page }) => {
  const res = await page.goto("/ar/page-qui-n-existe-pas");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("هذه الصفحة غير موجودة");
  await expect(page.getByRole("link", { name: "العودة إلى الرئيسية" })).toHaveAttribute("href", "/ar");
});

test("en-têtes de sécurité", async ({ request }) => {
  const res = await request.get("/fr");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("object-src 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["strict-transport-security"]).toContain("max-age=");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("sonde de disponibilité", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
  expect(JSON.stringify(body)).not.toMatch(/sk_|eyJ|whsec_/);   // aucun secret
});

test("les routes protégées refusent les accès anonymes", async ({ request }) => {
  expect((await request.get("/api/cron/dispatch")).status()).toBe(401);
  expect((await request.post("/api/stripe/webhook", { data: "{}" })).status()).toBe(400);
  expect((await request.post("/api/log", { data: "x".repeat(20_000) })).status()).toBe(413);
});

test("formulaire de contact (démo) et pot de miel", async ({ page }) => {
  await page.goto("/fr/contact");
  await page.getByLabel(/Nom/).first().fill("Test Automatisé");
  await page.getByLabel(/e-mail/i).first().fill("test@example.org");
  await page.locator("textarea[name=message]").fill("Message de test envoyé par la suite automatisée.");
  await page.getByRole("button", { name: /Envoyer/ }).click();
  await expect(page.getByText(/exemple|démonstration|démo/i).last()).toBeVisible();
});

test("connexion : mot de passe oublié et nouveau mot de passe", async ({ page }) => {
  await page.goto("/fr/connexion");
  await expect(page.getByText(/Supabase/)).toBeVisible();   // en démo, la connexion est désactivée
  await page.goto("/fr/connexion/nouveau-mot-de-passe");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nouveau mot de passe");
});

test("pages légales : sommaire et sections", async ({ page }) => {
  await page.goto("/fr/confidentialite");
  await expect(page.locator("article h2")).toHaveCount(9);
  await expect(page.getByRole("link", { name: "Conditions générales" }).first()).toBeVisible();
  await page.goto("/ar/conditions");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("الشروط العامة");
});

test("administration › système (démo)", async ({ page }) => {
  await page.goto("/fr/admin/systeme");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Système et mise en ligne");
  await expect(page.getByText("Configuration prête")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Journal des erreurs" })).toBeVisible();
});

test("profil : export des données (démo)", async ({ page }) => {
  await page.goto("/fr/espace/profil");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Télécharger mes données" }).click()]);
  expect(download.suggestedFilename()).toMatch(/albayan-mes-donnees.*\.json/);
});
