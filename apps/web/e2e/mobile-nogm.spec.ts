import { expect, test } from "./fixtures";
import { openSheet, pastTitle } from "./mobile-helpers";

test("the demo has no game-master panel, and energy never stops a season", async ({ page }) => {
  await page.goto("./");
  await pastTitle(page);
  await expect(page.locator("#m-gm")).toHaveCount(0);
  // the demo offers the three starters (ADR-0026 §8) and the two SR with art (owner 2026-12-05)
  for (const id of ["peregrina", "cernicala", "caracara", "alcotana", "eleonora"])
    await expect(page.locator(`#m-elegir-${id}`)).toHaveCount(1);
  for (const id of ["lanaria", "primilla", "chimanga", "azora", "mixta"])
    await expect(page.locator(`#m-elegir-${id}`)).toHaveCount(0);
  await page.evaluate(() =>
    localStorage.setItem(
      "falconess.juego.energia",
      JSON.stringify({ points: 0, at: Date.now(), bottles: 0 }),
    ),
  );
  await openSheet(page, "peregrina");
  await expect(page.locator("#m-ficha-empezar")).toBeEnabled();
});
