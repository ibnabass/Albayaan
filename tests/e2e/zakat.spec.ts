import { expect, test } from "@playwright/test";

test("zakat : biens au-dessus du nisab, bijoux selon l'école, bétail", async ({ page }) => {
  await page.goto("/fr/zakat");
  await expect(page.getByText("Rien n'est dû pour l'instant.")).toBeVisible();
  await page.getByLabel("Espèces et comptes bancaires").fill("20000");
  await expect(page.getByText("Saisissez le cours de l'or et de l'argent")).toBeVisible();
  await page.getByLabel("Prix d'un gramme d'or 24 carats").fill("100");
  await page.getByLabel("Prix d'un gramme d'argent pur").fill("1");
  const result = page.locator("section[aria-labelledby=zk-result]");
  await expect(result.getByText("500,00 €").first()).toBeVisible();          // 2,5 % de 20 000
  await page.getByLabel("Bijoux en or portés (grammes)").fill("40");
  await expect(result.getByText("Bijoux portés non comptés")).toBeVisible();
  await page.getByRole("radio", { name: "Hanafite" }).click();
  await expect(result.getByText("Bijoux portés comptés")).toBeVisible();
  await page.getByRole("tab", { name: "Bétail" }).click();
  await page.getByLabel("Moutons et chèvres").fill("130");
  await expect(result.getByText("2 × mouton ou chèvre")).toBeVisible();
});

test("zakat selon al-Qaraḍāwī : salaire zakaté à l'encaissement", async ({ page }) => {
  await page.goto("/fr/zakat");
  await page.getByRole("radio", { name: /Qaraḍāwī/ }).click();
  await expect(page.getByText("Cheikh Yūsuf al-Qaraḍāwī")).toBeVisible();
  await page.getByLabel("Prix d'un gramme d'or 24 carats").fill("100");
  await page.getByRole("tab", { name: "Revenus" }).click();
  await page.getByLabel("Salaires et revenus professionnels de l'année").fill("12000");
  const result = page.locator("section[aria-labelledby=zk-result]");
  await expect(result.getByText("Salaires (2,5 %)")).toBeVisible();
  await expect(result.getByText("300,00 €").first()).toBeVisible();
  await page.getByRole("radio", { name: "Malikite" }).click();
  await expect(page.getByText("Dans les quatre écoles, ce revenu s'ajoute à votre épargne")).toBeVisible();
});

test("arachide : zakat par précaution chez les malikites, selon Seydi El Hadji Malick Sy", async ({ page }) => {
  await page.goto("/fr/zakat");
  await expect(page.getByText("Kifāyat al-Rāghibīn, chapitre 10").first()).toBeVisible();
  await page.getByRole("tab", { name: "Récoltes" }).click();
  await page.getByLabel("Nature de la récolte").selectOption("groundnut");
  await page.getByLabel("Récolte (kg)").fill("1000");
  await expect(page.getByText("L'arachide (gerte)")).toBeVisible();
  const result = page.locator("section[aria-labelledby=zk-result]");
  await expect(result.getByText("100 kg")).toBeVisible();
  await page.getByRole("radio", { name: "Chafiite" }).click();
  await expect(result.getByText("Pas de zakat sur ce type de récolte dans cette école.")).toBeVisible();
});
