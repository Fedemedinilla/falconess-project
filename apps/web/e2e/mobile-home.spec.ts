import { expect, type Page } from "@playwright/test";
import { openSheet, pastTitle, seedTestBoxes, TEST_BOXES, test } from "./mobile-helpers";

/**
 * The home outside a season (owner 2026-12-03, design «E · Velocidad»): a tab bar with «Inicio» in
 * the middle, «Cajas» as a grid of portraits with grade and three factor chips, filters, an order
 * and the box in full on a tap, and the colors of the team of the Falconess picked.
 */
const shots = process.env.HOME_SHOTS;
async function shot(page: Page, name: string): Promise<void> {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` });
}

async function openHome(page: Page): Promise<void> {
  await seedTestBoxes(page);
  await page.goto("./#juego");
  await pastTitle(page);
  await expect(page.locator("#m-pestanas")).toBeVisible();
}

test("opens on «Inicio» with the tab bar, and «Cajas» shows every box as a tile", async ({
  page,
}) => {
  await openHome(page);
  await expect(page.locator("#m-pestana-home")).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#m-empezar")).toBeVisible();
  await shot(page, "inicio");
  await page.click("#m-pestana-boxes");
  await expect(page.locator("#m-pestana-boxes")).toHaveAttribute("aria-current", "page");
  const tiles = page.locator("#m-cajas-grilla [data-tile]");
  await expect(tiles).toHaveCount(TEST_BOXES.length);
  await expect(page.locator("#m-cajas-cuenta")).toHaveText(`Cajas ${TEST_BOXES.length}/20`);
  // each tile: its grade seal and the stat, letter and unique chips
  const first = tiles.first();
  await expect(first.locator('[data-chip="stat"]')).toHaveText(/AGI★★★/);
  await expect(first.locator('[data-chip="apt"]')).toHaveCount(1);
  await shot(page, "cajas");
});

test("filters by Falconess and grade, and says when none is left", async ({ page }) => {
  await openHome(page);
  await page.click("#m-pestana-boxes");
  await page.click("#m-cajas-filtros");
  await page.click("#m-filtro-cernicala");
  const tiles = page.locator("#m-cajas-grilla [data-tile]");
  await expect(tiles).toHaveCount(2);
  for (const id of await tiles.evaluateAll((ts) => ts.map((t) => t.getAttribute("data-tile"))))
    expect(id).toContain("cernicala");
  await expect(page.locator("#m-cajas-filtros")).toHaveText("Filtros (1)");
  await shot(page, "filtros");
  // the test boxes are all A: none is S or better
  await page.click("#m-filtro-nota-S");
  await expect(page.locator("#m-cajas-ninguna")).toBeVisible();
  await page.click("#m-filtros-quitar");
  await expect(tiles).toHaveCount(TEST_BOXES.length);
});

test("a tile opens the box in full; «Desarmar» asks once, then pays feathers", async ({ page }) => {
  await openHome(page);
  await page.click("#m-pestana-boxes");
  const feathers = async () =>
    Number((await page.locator("#m-franja").textContent())?.match(/: (\d+)/)?.[1] ?? "-1");
  const before = await feathers();
  await page.locator("#m-cajas-grilla [data-tile]").first().click();
  const sheet = page.locator("#m-caja");
  await expect(sheet).toBeVisible();
  await expect(page.locator("#m-caja-titulo")).toContainText("nota A");
  await shot(page, "detalle");
  await page.click("#m-caja-desarmar");
  await expect(page.locator("#m-caja-desarmar")).toHaveAttribute("data-asking", "true");
  await expect(page.locator("#m-cajas-grilla [data-tile]")).toHaveCount(TEST_BOXES.length);
  await page.click("#m-caja-desarmar");
  await expect(sheet).toHaveCount(0);
  await expect(page.locator("#m-cajas-grilla [data-tile]")).toHaveCount(TEST_BOXES.length - 1);
  await expect(page.locator("#m-cajas-cuenta")).toHaveText(`Cajas ${TEST_BOXES.length - 1}/20`);
  expect(await feathers()).toBeGreaterThan(before);
});

test("the colors follow the team of the Falconess picked; Boneyard goes green", async ({
  page,
}) => {
  await openHome(page);
  const accent = () =>
    page.locator("[data-home]").evaluate((el) => getComputedStyle(el).getPropertyValue("--h-acc"));
  expect(await accent()).toBe("#e2402f"); // Peregrina's Kōryū, before any pick
  await openSheet(page, "cernicala");
  expect(await accent()).toBe("#2ec4f1");
  await openSheet(page, "caracara");
  expect(await accent()).toBe("#8fa04a");
  await page.click("#m-pestana-boxes");
  await expect(page.locator("#m-cajas")).toContainText("Corres con Caracara");
  await shot(page, "cajas-boneyard");
});

test("at 360 × 640 the tab bar and the counter stay on screen, and the grid scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openHome(page);
  await page.click("#m-pestana-boxes");
  // every chip fits its tile (five columns cut «REM A ★★★» at 360 px)
  const cut = await page
    .locator("#m-cajas-grilla [data-chip]")
    .evaluateAll((cs) => cs.filter((c) => c.scrollWidth > c.clientWidth + 0.5).length);
  expect(cut).toBe(0);
  await page.click("#m-cajas-filtros");
  for (const id of ["#m-pestanas", "#m-cajas-cuenta", "#m-cajas-panel"]) {
    const box = await page.locator(id).boundingBox();
    expect(box, id).not.toBeNull();
    expect((box?.y ?? 0) + (box?.height ?? 0), id).toBeLessThanOrEqual(640.5);
  }
  await shot(page, "cajas-640");
});
