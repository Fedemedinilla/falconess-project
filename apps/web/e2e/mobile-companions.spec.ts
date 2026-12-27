import { expect, t, test } from "./fixtures";
import { continueRun, openSheet, pastTitle, settle, skipScene } from "./mobile-helpers";

/**
 * ADR-0049: a season with two companions says so. A v5 run of Cernícala with Kōryū and Altair, at
 * its first week, as a save (the `start` carries them, ADR-0047).
 */
const SAVE = {
  schemaVersion: 1,
  rulesetVersion: "v5",
  seed: "mates-1",
  inputs: [
    {
      kind: "start",
      falconessId: "cernicala",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
      repertoire: true,
      bondByPosition: true,
      optionalRaces: true,
      leanStats: true,
      companions: ["koryu", "altair"],
    },
  ],
};

test.use({ viewport: { width: 390, height: 844 } });

test("the crews panel marks her companions and the outing goes only with them", async ({
  page,
}) => {
  await page.addInitScript((text) => {
    if (localStorage.getItem("falconess.pruebas.partida") === null)
      localStorage.setItem("falconess.pruebas.partida", text);
  }, JSON.stringify(SAVE));
  await page.goto("./");
  await continueRun(page);
  for (let i = 0; i < 4 && (await skipScene(page)); i++) await settle(page);
  await settle(page);

  await page.click("#m-leer-crews");
  const rows = page.locator("#m-cuadrillas-panel [data-crew]");
  await expect(rows).toHaveCount(4);
  const mates = page.locator('#m-cuadrillas-panel [data-companion="true"]');
  await expect(mates).toHaveCount(2);
  await expect(mates.getByRole("img")).toHaveCount(2);
  await expect(mates.getByText(t("ui.m.crews.companion"))).toHaveCount(2);
  // the companions come first, and the others say what they add instead of a bond
  await expect(rows.nth(0)).toHaveAttribute("data-companion", "true");
  await expect(rows.nth(1)).toHaveAttribute("data-companion", "true");
  for (const crew of ["boneyard", "steinhaus"]) {
    const row = page.locator(`#m-cuadrillas-panel [data-crew="${crew}"]`);
    await expect(row).toContainText(t("ui.m.crews.helps", { n: 5 }));
    await expect(row.getByRole("img")).toHaveCount(0);
  }
  await page.click("#m-panel-hoja-cerrar");
  await settle(page);

  await page.click("#m-salida");
  await expect(page.locator("#m-salida-cuadrilla [data-crew]")).toHaveCount(2);
  await expect(page.locator("#m-salida-con-koryu")).toBeVisible();
  await expect(page.locator("#m-salida-con-altair")).toBeVisible();
});

test("a season starts with the two crews the player picks, and none comes chosen", async ({
  page,
}) => {
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "caracara");
  await page.click("#m-ficha-empezar");
  const crews = page.locator("#m-companeras [data-crew]");
  const start = page.locator("#m-empezar");
  await expect(crews).toHaveCount(4);
  await expect(page.locator('#m-companeras [aria-pressed="true"]')).toHaveCount(0);
  await expect(start).toBeDisabled();
  await expect(start).toContainText(t("ui.m.mates.missing", { n: 2 }));
  // Caracara runs long: her recommended pair is Kōryū and Steinhaus
  for (const crew of ["koryu", "steinhaus"])
    await expect(page.locator(`#m-companeras [data-crew="${crew}"]`)).toContainText(
      t("ui.m.mates.advised"),
    );
  await expect(page.locator("#m-companeras [data-advised]")).toHaveCount(2);

  // another pair, tapped out of the hangar's order; the third crew waits until one leaves
  await page.click('#m-companeras [data-crew="steinhaus"]');
  await expect(start).toBeDisabled();
  await page.click('#m-companeras [data-crew="boneyard"]');
  await expect(page.locator('#m-companeras [data-crew="altair"]')).toBeDisabled();
  await page.click('#m-companeras [data-crew="steinhaus"]');
  await expect(page.locator('#m-companeras [data-crew="altair"]')).toBeEnabled();
  await page.click('#m-companeras [data-crew="steinhaus"]');
  await start.click();
  await expect(page.locator("#m-semana")).toBeVisible();
  const saved = await page.evaluate(() => localStorage.getItem("falconess.pruebas.partida"));
  expect(JSON.parse(saved ?? "{}").inputs[0]).toMatchObject({
    leanStats: true,
    companions: ["boneyard", "steinhaus"],
  });
});

for (const [width, height] of [
  [360, 640],
  [390, 844],
] as const)
  test(`the four crews and the button fit at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await pastTitle(page);
    await openSheet(page, "peregrina");
    await page.click("#m-ficha-empezar");
    await expect(page.locator("#m-empezar")).toBeInViewport({ ratio: 1 });
    const last = page.locator("#m-companeras [data-crew]").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 0.95 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
