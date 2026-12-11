import { expect, type Page } from "@playwright/test";
import { startMobile, test } from "./mobile-helpers";

/**
 * Owner 2026-12-11: opening a menu left its title selected and the selection broke the scroll.
 * No text of the game is selectable (`global.css`, owner 2026-12-03), and that holds inside the
 * sheets too: a `<dialog>` shown as modal resets `user-select` to `text` in Chromium, so a tap on
 * its title or a drag over it selected words. The fields where one types or copies stay
 * selectable.
 */

/** Triple-clicks `selector` (what selects a whole line) and returns what got selected. */
async function selectedAfterTripleClick(page: Page, selector: string): Promise<string> {
  await page.evaluate(() => window.getSelection()?.removeAllRanges());
  await page.locator(selector).click({ clickCount: 3 });
  return page.evaluate(() => String(window.getSelection()));
}

test("the menus' text cannot be selected: titles and lines of every sheet", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await startMobile(page);

  // «Menú» and its two second levels
  await page.click("#m-menu");
  await expect(page.locator("#m-menu-dialogo[open]")).toBeVisible();
  expect(await selectedAfterTripleClick(page, "#m-menu-titulo")).toBe("");
  await page.click("#m-grupo-ajustes");
  await expect(page.locator("#m-ajustes-hoja[open]")).toBeVisible();
  expect(await selectedAfterTripleClick(page, "#m-ajustes-hoja-titulo")).toBe("");
  await page.click("#m-ajustes-hoja-volver");
  await page.click("#m-grupo-partida");
  await expect(page.locator("#m-partida-hoja[open]")).toBeVisible();
  expect(await selectedAfterTripleClick(page, "#m-partida-hoja-titulo")).toBe("");
  await page.keyboard.press("Escape");
  await expect(page.locator("#m-partida-hoja")).toHaveCount(0);

  // the reading panels of the week's rail: Metas, Cuadrillas, Registro and Guía (its text too)
  for (const tab of ["goals", "crews", "log", "guide"] as const) {
    await page.click(`#m-leer-${tab}`);
    await expect(page.locator("#m-panel-hoja[open]")).toBeVisible();
    expect(await selectedAfterTripleClick(page, "#m-panel-hoja-titulo"), tab).toBe("");
    expect(await selectedAfterTripleClick(page, "#m-panel-hoja p >> nth=0"), tab).toBe("");
    await page.keyboard.press("Escape");
    await expect(page.locator("#m-panel-hoja")).toHaveCount(0);
  }
});

test("the export sheet's text field can still be selected and copied", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await startMobile(page);
  await page.click("#m-menu");
  await page.click("#m-grupo-partida");
  await page.click("#m-exportar-partida");
  await expect(page.locator("#m-exportar[open]")).toBeVisible();
  expect(await selectedAfterTripleClick(page, "#m-exportar-titulo")).toBe("");
  const field = page.locator("#m-exportar-texto");
  expect(await field.evaluate((el) => getComputedStyle(el).userSelect)).toBe("text");
  await field.click();
  const selected = await field.evaluate((el) => {
    const t = el as HTMLTextAreaElement;
    return t.selectionEnd - t.selectionStart;
  });
  expect(selected).toBeGreaterThan(0);
});
