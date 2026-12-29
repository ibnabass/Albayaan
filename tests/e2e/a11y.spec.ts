import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Accessibilité (WCAG 2.1 AA) : aucune violation grave ou critique sur les pages clés */
const PAGES = ["/fr", "/ar", "/en/formations", "/fr/inscription", "/fr/contact", "/ar/al-minbar", "/fr/bibliotheque", "/fr/connexion", "/fr/confidentialite", "/fr/espace", "/fr/admin/systeme", "/ar/page-inconnue", "/fr/application", "/ar/notifications", "/fr/hors-ligne", "/fr/heritage", "/ar/heritage", "/fr/zakat", "/fr/fiqh", "/ar/fiqh", "/ar/zakat"];

for (const path of PAGES) {
  test(`accessibilité ${path}`, async ({ page }) => {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
