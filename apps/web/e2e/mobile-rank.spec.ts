import { expect, t, test } from "./fixtures";
import { openSheet, pastTitle } from "./mobile-helpers";

test("Exigente shows the power it asks for, never a lock (temporada-de-farmeo §3)", async ({
  page,
}) => {
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "caracara");
  await expect(page.locator("#m-rango-recomendado")).toHaveCount(0);
  await page.click("#m-dificultad-exigente");
  const advice = page.locator("#m-rango-recomendado");
  await expect(advice).toContainText(t("ui.m.rank.recommend", { stars: "★★★" }));
  await expect(advice).toContainText(t("ui.m.rank.have", { have: t("ui.m.rank.none") }));
  await expect(advice).toHaveAttribute("data-met", "false");
  // advice only: the season still starts
  await expect(page.locator("#m-ficha-empezar")).toBeEnabled();
});
