import { expect } from "@playwright/test";
import { startMobile, test } from "./mobile-helpers";

/**
 * Owner 2026-12-03: on the desktop a quick second click on a button (Entrenar, its «AGI» chip)
 * selected the word instead of pressing it. No text of the game is selectable; the export's text
 * field still is, so copying by hand keeps working.
 */
test("a double click on the week's buttons and texts selects nothing", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await startMobile(page, "peregrina");
  const train = page.locator("#m-entrenar").first();
  await expect(train).toBeVisible();
  for (const target of [train, page.locator("#m-stats"), page.locator("#m-semana").first()]) {
    if ((await target.count()) === 0) continue;
    await target.dblclick({ position: { x: 20, y: 12 }, force: true });
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? "")).toBe("");
    await page.keyboard.press("Escape");
  }
  expect(await page.evaluate(() => getComputedStyle(document.body).userSelect)).toBe("none");
});
