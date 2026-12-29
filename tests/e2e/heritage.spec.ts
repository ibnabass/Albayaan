import { expect, test } from "@playwright/test";

test("calculateur d'héritage : ʿawl (Minbariyya) et comparaison des écoles", async ({ page }) => {
  await page.goto("/fr/heritage");
  await expect(page.getByText("Ajoutez au moins un héritier")).toBeVisible();
  await page.getByRole("button", { name: "Ajouter : Épouse(s)", exact: true }).click();
  await page.getByRole("button", { name: "Ajouter : Filles", exact: true }).click();
  await page.getByRole("button", { name: "Ajouter : Filles", exact: true }).click();
  await page.getByRole("switch", { name: "Père", exact: true }).click();
  await page.getByRole("switch", { name: "Mère", exact: true }).click();
  await page.getByLabel("Biens laissés", { exact: true }).fill("27000");
  const result = page.locator("section[aria-labelledby=result-title]");
  await expect(result.getByText("Base 24 portée à 27 (ʿawl)")).toBeVisible();
  await expect(result.getByText("16 000,00 €").first()).toBeVisible();
  await expect(page.getByText("Les quatre écoles donnent le même résultat pour ce cas.")).toBeVisible();
});

test("calculateur d'héritage : grand-père et frère, divergence hanafite", async ({ page }) => {
  await page.goto("/ar/heritage");
  await page.getByRole("switch", { name: "الجد لأب", exact: true }).click();
  await page.getByRole("button", { name: "زيادة: الإخوة الأشقاء", exact: true }).click();
  await expect(page.getByText("الخانات المميزة تبيّن مواضع الخلاف")).toBeVisible();
  await page.getByRole("radio", { name: "الحنفي", exact: true }).click();
  await expect(page.getByText("قول أبي حنيفة")).toBeVisible();
});

test("école malikite : référence à Seydi El Hadji Malick Sy et vers d'al-Kawkab al-Munīr", async ({ page }) => {
  await page.goto("/fr/heritage");
  await expect(page.getByText("Seydi El Hadji Malick Sy (RTA)").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Notre référence : al-Kawkab al-Munīr" })).toBeVisible();
  await page.getByRole("button", { name: "Ajouter : Filles", exact: true }).click();
  await page.getByRole("switch", { name: "Mère", exact: true }).click();
  await expect(page.getByText("Dans al-Kawkab al-Munīr, Seydi El Hadji Malick Sy dit :").first()).toBeVisible();
  await expect(page.locator("blockquote").getByText("من وارث الأموال بيت المال")).toBeVisible();   // radd (al-Ṭurṭūshī)
  await page.getByRole("radio", { name: /Hanafite/ }).click();
  await expect(page.getByText("Dans al-Kawkab al-Munīr, Seydi El Hadji Malick Sy dit :")).toHaveCount(0);
});
