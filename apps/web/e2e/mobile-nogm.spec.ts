import { expect, test } from "./fixtures";
import { openSheet, pastTitle } from "./mobile-helpers";

test("the demo has no game-master panel, and energy never stops a season", async ({ page }) => {
  await page.goto("./");
  await pastTitle(page);
  await expect(page.locator("#m-gm")).toHaveCount(0);
  // ADR-0022: the SR come from the gacha; the demo offers only the three SSR until it exists
  for (const sr of ["lanaria", "primilla", "chimanga", "alcotana", "azora", "eleonora", "mixta"])
    await expect(page.locator(`#m-elegir-${sr}`)).toHaveCount(0);
  await page.evaluate(() =>
    localStorage.setItem(
      "falconess.juego.energia",
      JSON.stringify({ points: 0, at: Date.now(), bottles: 0 }),
    ),
  );
  await openSheet(page, "peregrina");
  await expect(page.locator("#m-ficha-empezar")).toBeEnabled();
});
