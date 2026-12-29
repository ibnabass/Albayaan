import { expect, test } from "@playwright/test";

test("fiqh : sans clé API, la question renvoie les passages des livres", async ({ page }) => {
  await page.goto("/fr/fiqh");
  await expect(page.getByRole("heading", { name: "Questions de fiqh" })).toBeVisible();
  await page.getByRole("button", { name: "Le divorce prononcé trois fois en une phrase compte-t-il pour trois ?" }).click();
  await expect(page.getByText("L'assistant n'est pas encore activé")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("article").first()).toBeVisible();
  await expect(page.getByText("المدونة الكبرى").first()).toBeVisible();
});

test("fiqh : recherche dans les livres, en arabe, filtrée par livre", async ({ page }) => {
  await page.goto("/ar/fiqh");
  await page.getByRole("tab", { name: "ابحث في الكتب" }).click();
  await page.locator("#fq-query").fill("سجود السهو");
  await page.locator("#fq-book").selectOption("talqin");
  await page.getByRole("button", { name: "ابحث", exact: true }).click();
  await expect(page.locator("article").first()).toContainText("التلقين");
});

test("fiqh : les nouveaux livres sont interrogeables (Nawādir, Bayān, ʿUyūn, Bughya)", async ({ page }) => {
  await page.goto("/fr/fiqh");
  await page.getByRole("tab", { name: "Chercher dans les livres" }).click();
  for (const [book, title] of [["nawadir", "النوادر والزيادات"], ["bayan", "البيان والتحصيل"], ["uyun", "عيون الأدلة"], ["bughya", "بغية المقتصد"]]) {
    await page.locator("#fq-query").fill("الوضوء");
    await page.locator("#fq-book").selectOption(book);
    await page.getByRole("button", { name: "Chercher", exact: true }).click();
    await expect(page.locator("article").first()).toContainText(title);
    await expect(page.locator("article").first()).toContainText("t.");
  }
});

test("fiqh : l'API refuse une question vide", async ({ request }) => {
  const r = await request.post("/api/fiqh/ask", { data: { question: "a", locale: "fr" } });
  expect(r.status()).toBe(400);
});
