import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, t, test } from "./fixtures";
import { continueRun, openSheet, pastTitle, seedRun, toHeirs } from "./mobile-helpers";

/** The content's dismantling rate for a grade-B box, per charge left (ADR-0021). */
const B_PER_CHARGE: number = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../../packages/content/gacha.json", import.meta.url)),
    "utf8",
  ),
).account.dismantlePerCharge.B;
/** The account's feathers after dismantling one B box with two charges, from 100. */
const AFTER = String(100 + 2 * B_PER_CHARGE);

/** A valid v3 box (ADR-0020's shape), grade B with two charges. */
const box = (id: string) => ({
  id,
  rulesetVersion: "v3",
  falconessId: "peregrina",
  grade: "B",
  factors: {
    stat: { stat: "agility", stars: 2 },
    aptitude: { kind: "position", key: "closer", letter: "A", stars: 2 },
    skills: [],
    frameAffinity: "koryu",
  },
  seed: id,
  inputsHash: "h",
  charges: 2,
});

test("a full inventory asks which box goes before the next season (ADR-0021 §5)", async ({
  page,
}) => {
  const kept = Array.from({ length: 20 }, (_, i) => box(`kept-${i}`));
  await page.addInitScript(
    ({ k, p }) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("falconess.juego.cajas", k);
      localStorage.setItem("falconess.juego.cajas-nuevas", p);
      localStorage.setItem(
        "falconess.juego.cuenta",
        JSON.stringify({ v: 1, feathers: 100, credited: [], firstGrade: [] }),
      );
    },
    { k: JSON.stringify(kept), p: JSON.stringify([box("new-one")]) },
  );
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);

  const full = page.locator("#m-inventario-lleno");
  await expect(full).toContainText(t("ui.m.inv.full.sub", { n: 20, max: 20 }));
  await expect(page.locator("#m-herencia")).toHaveCount(0);
  await expect(page.locator("#m-empezar")).toBeDisabled();
  await expect(page.locator("#m-empezar")).toHaveText(t("ui.m.inv.blocked"));
  await expect(full.locator('[data-new="true"]')).toHaveCount(1);
  // design E: each box a row with its tile (grade seal, chips), the new one first and marked
  await expect(full.locator("[data-box]").first()).toHaveAttribute("data-box", "new-one");
  await expect(full.locator('[data-box="kept-3"] [data-chip="stat"]')).toBeVisible();
  await expect(full.locator('[data-box="kept-3"] [data-seal]')).toHaveText("B");

  // dismantling a kept B box with two charges pays twice its grade's rate and lets the new box in
  await full.locator('[data-box="kept-3"] [data-action="dismantle"]').click();
  await expect(page.locator("#m-inventario-lleno")).toHaveCount(0);
  await expect(page.locator("#m-cuenta")).toContainText(AFTER);
  await expect(page.locator('#m-herencia [data-box="new-one"]')).toHaveCount(1);
  await expect(page.locator('#m-herencia [data-box="kept-3"]')).toHaveCount(0);
  await expect(page.locator("#m-empezar")).toBeEnabled();

  // and it holds after a reload
  await page.reload();
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await expect(page.locator("#m-cuenta")).toContainText(AFTER);
  await expect(page.locator("#m-inventario-lleno")).toHaveCount(0);
});

test("breaking the new box keeps the twenty and pays nothing", async ({ page }) => {
  const kept = Array.from({ length: 20 }, (_, i) => box(`kept-${i}`));
  await page.addInitScript(
    ({ k, p }) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("falconess.juego.cajas", k);
      localStorage.setItem("falconess.juego.cajas-nuevas", p);
    },
    { k: JSON.stringify(kept), p: JSON.stringify([box("new-one")]) },
  );
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await page.locator('[data-box="new-one"] [data-action="break"]').click();
  await expect(page.locator("#m-inventario-lleno")).toHaveCount(0);
  await expect(page.locator("#m-cuenta")).toContainText(
    t("ui.m.account", { feathers: 0, bottles: 0 }),
  );
  await expect(page.locator('#m-herencia [data-box="new-one"]')).toHaveCount(0);
  await expect(page.locator("#m-herencia [data-box]")).toHaveCount(20);
});

test("a finished season pays its feathers and the day's bottle to the account, once", async ({
  page,
}) => {
  await seedRun(page, "peregrina-ended");
  await page.goto("./");
  await continueRun(page);
  await expect(page.locator("#m-fin")).toBeVisible();
  const read = () =>
    page.evaluate(() => ({
      account: JSON.parse(localStorage.getItem("falconess.juego.cuenta") ?? "null"),
      energy: JSON.parse(localStorage.getItem("falconess.juego.energia") ?? "null"),
    }));
  await expect.poll(async () => (await read()).account?.credited.length).toBe(1);
  const first = await read();
  expect(first.account.feathers).toBeGreaterThan(0);
  expect(first.energy.bottles).toBe(1);
  // the same season loaded again pays nothing more
  await page.reload();
  await continueRun(page);
  await expect(page.locator("#m-fin")).toBeVisible();
  await page.waitForTimeout(300);
  const again = await read();
  expect(again.account).toEqual(first.account);
  expect(again.energy.bottles).toBe(1);
});

test("«Borrar todas las cajas» asks first, and a double tap never deletes (owner 2026-12-02)", async ({
  page,
}) => {
  const kept = Array.from({ length: 20 }, (_, i) => box(`kept-${i}`));
  await page.addInitScript(
    ({ k, p }) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("falconess.juego.cajas", k);
      localStorage.setItem("falconess.juego.cajas-nuevas", p);
    },
    { k: JSON.stringify(kept), p: JSON.stringify([box("new-one")]) },
  );
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  const clear = page.locator("#m-cajas-borrar");
  // a double tap only asks
  await clear.dblclick();
  await expect(clear).toHaveText(t("ui.m.box.clear.confirm", { n: 21 }));
  await expect(page.locator("#m-inventario-lleno")).toBeVisible();
  // «Cancelar» keeps everything
  await page.click("#m-cajas-borrar-no");
  await expect(clear).toHaveText(t("ui.m.box.clear"));
  await expect(page.locator("#m-inventario-lleno")).toBeVisible();
  // two separate taps clear the kept and the waiting boxes
  await clear.click();
  await clear.click();
  await expect(page.locator("#m-inventario-lleno")).toHaveCount(0);
  await expect(page.locator("#m-herencia")).toHaveCount(0);
  await expect(page.locator("#m-cajas-borrar")).toHaveCount(0);
  const stored = await page.evaluate(() => ({
    kept: localStorage.getItem("falconess.juego.cajas"),
    waiting: localStorage.getItem("falconess.juego.cajas-nuevas"),
  }));
  expect(stored).toEqual({ kept: "[]", waiting: null });
});
