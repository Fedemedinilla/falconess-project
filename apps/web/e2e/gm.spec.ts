import type { Page } from "@playwright/test";
import { expect, GM_PREFIX, t, test } from "./fixtures";
import {
  openSheet,
  passStartCard,
  pastTitle,
  pickParents,
  seedTestBoxes,
  toHeirs,
} from "./mobile-helpers";

/**
 * The game-master build (`vite build --mode gm`, owner 2026-12-01): its panel on the select screen
 * moves energy by hand and makes black boxes to order. Runs on dist-gm/ (project `gm`).
 */
test("energy gates a season, a bottle brings it back, and a box made to order can be a parent", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await pastTitle(page);
  // its panel is on step 3, which the game-master build always shows
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await page.click("#m-gm summary");
  await expect(page.locator("#m-gm-energia")).toHaveText(
    t("ui.gm.energy", { points: 100, max: 100, bottles: 0 }),
  );
  // empty: no season starts, and the button says why
  await page.click("#m-gm-vaciar");
  await expect(page.locator("#m-empezar")).toBeDisabled();
  await expect(page.locator("#m-empezar")).toHaveText(
    t("ui.gm.energy.short", { cost: 30, points: 0 }),
  );
  // a bottle given and drunk: +30, enough for one season
  await page.click("#m-gm-dar-botella");
  await page.click("#m-gm-botella");
  await expect(page.locator("#m-gm-energia")).toHaveText(
    t("ui.gm.energy", { points: 30, max: 100, bottles: 0 }),
  );
  await expect(page.locator("#m-empezar")).toBeEnabled();
  // a box made to order shows among the parents
  await page.selectOption("#m-gm-caja-stat", "stamina");
  await page.click('[data-skill="last-gasp"]');
  await page.check("#m-gm-caja-unica");
  await page.click("#m-gm-caja-crear");
  await expect(page.locator("#m-gm-caja-hecha")).toBeVisible();
  const box = page.locator('#m-herencia [data-box^="gm-"]');
  await expect(box).toHaveCount(1);
  await box.click();
  await expect(box).toHaveAttribute("aria-pressed", "true");
  // the season starts and spends the energy
  await page.click("#m-empezar");
  await expect(page.locator("#m-capitulo, #m-entrenar").first()).toBeVisible();
  const stored = await page.evaluate(
    (gm) => localStorage.getItem(`${gm}falconess.juego.energia`),
    GM_PREFIX,
  );
  expect(JSON.parse(stored ?? "{}").points).toBe(0);
});

test("feathers, the clock, a full inventory and «Borrar todo» (ADR-0021)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await page.click("#m-gm summary");
  // silver feathers by hand, never below zero
  await page.click("#m-gm-plumas-mas");
  await expect(page.locator("#m-cuenta")).toHaveText(
    t("ui.m.account", { feathers: 1000, bottles: 0 }),
  );
  await page.click("#m-gm-plumas-menos");
  await page.click("#m-gm-plumas-menos");
  await expect(page.locator("#m-cuenta")).toHaveText(
    t("ui.m.account", { feathers: 0, bottles: 0 }),
  );
  // the clock: from empty, an hour gives back six points
  await page.click("#m-gm-vaciar");
  await page.click("#m-gm-reloj");
  await expect(page.locator("#m-gm-energia")).toHaveText(
    t("ui.gm.energy", { points: 6, max: 100, bottles: 0 }),
  );
  // fill the inventory, then one more box waits and the choice shows
  await page.click("#m-gm-cajas-llenar");
  await expect(page.locator("#m-herencia [data-box]")).toHaveCount(20);
  await page.click("#m-gm-caja-crear");
  await expect(page.locator("#m-inventario-lleno")).toBeVisible();
  await expect(page.locator("#m-empezar")).toBeDisabled();
  // everything back to a new account
  await page.click("#m-gm-borrar-todo");
  await expect(page.locator("#m-inventario-lleno")).toHaveCount(0);
  await expect(page.locator("#m-herencia")).toHaveCount(0);
  await expect(page.locator("#m-gm-energia")).toHaveText(
    t("ui.gm.energy", { points: 100, max: 100, bottles: 0 }),
  );
  await expect(page.locator("#m-empezar")).toBeEnabled();
});

test("«Borrar todo» leaves the demo's account, boxes, energy and run alone (W1)", async ({
  page,
}) => {
  // what the demo keeps in the same browser: both pages are published under one address
  const demo = {
    "falconess.juego.cuenta": JSON.stringify({
      v: 1,
      feathers: 5400,
      credited: [],
      firstGrade: [],
      starter: "cernicala",
      owned: { cernicala: 1 },
    }),
    "falconess.juego.cajas": JSON.stringify([{ id: "demo" }]),
    "falconess.juego.energia": JSON.stringify({ points: 40, at: 0, bottles: 2 }),
    "falconess.juego.historia": '{"runs":{},"ever":["demo"]}',
    "falconess.lang": "en",
    "falconess.pruebas.partida": "a run",
  };
  await page.addInitScript((kept) => {
    for (const [key, value] of Object.entries(kept)) localStorage.setItem(key, value);
  }, demo);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await page.click("#m-gm summary");
  // its own account: none of the demo's 5400 feathers, nor its two bottles, nor its language
  await expect(page.locator("#m-cuenta")).toHaveText(
    t("ui.m.account", { feathers: 0, bottles: 0 }),
  );
  await page.click("#m-gm-plumas-mas");
  await page.click("#m-gm-caja-crear");
  await page.click("#m-gm-borrar-todo");
  await expect(page.locator("#m-herencia")).toHaveCount(0);
  const kept = await page.evaluate(
    (keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])),
    Object.keys(demo),
  );
  expect(kept).toEqual(demo);
  // and everything the page wrote carries the prefix
  const others = await page.evaluate(
    (gm) => Object.keys(localStorage).filter((k) => !k.startsWith(gm)),
    GM_PREFIX,
  );
  expect(others.sort()).toEqual(Object.keys(demo).sort());
});

test("the game-master build offers every Falconess, and a non-starter's season starts (ADR-0026)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedTestBoxes(page, GM_PREFIX);
  await page.goto("./");
  await pastTitle(page);
  for (const id of ["lanaria", "primilla", "chimanga", "alcotana", "azora", "eleonora", "mixta"])
    await expect(page.locator(`#m-elegir-${id}`)).toBeVisible();
  await openSheet(page, "chimanga");
  await toHeirs(page);
  await pickParents(page, "chimanga");
  await page.click("#m-empezar");
  await passStartCard(page);
  await expect(page.locator("#m-entrenar").first()).toBeVisible();
});

test("«Cajas de prueba» leaves the six test boxes of Agility ★★★ in place of the inventory", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await page.click("#m-gm summary");
  // a box made to order first: the test boxes take its place
  await page.click("#m-gm-caja-crear");
  await page.click("#m-gm-cajas-prueba");
  const boxes = await page.evaluate(
    (gm) => JSON.parse(localStorage.getItem(`${gm}falconess.juego.cajas`) ?? "[]"),
    GM_PREFIX,
  );
  expect(boxes).toHaveLength(6);
  for (const b of boxes) expect(b.factors.stat).toEqual({ stat: "agility", stars: 3 });
  expect(boxes.map((b: { falconessId: string }) => b.falconessId).sort()).toEqual([
    "caracara",
    "caracara",
    "cernicala",
    "cernicala",
    "peregrina",
    "peregrina",
  ]);
  await expect(page.locator("#m-herencia [data-box]")).toHaveCount(6);
});

test("with more Falconess than fit, the open slice ends whole in the middle of the row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await pastTitle(page);
  for (const id of ["chimanga", "mixta", "caracara", "lanaria"]) {
    // a tap where she shows (no scrolling her into view first, as Playwright's click would)
    await page.evaluate((q) => document.getElementById(q)?.click(), `m-elegir-${id}`);
    await expect
      .poll(
        () =>
          page.evaluate((q) => {
            const open = document.getElementById(q)?.getBoundingClientRect();
            const row = document
              .getElementById(q)
              ?.closest("[data-pick-row]")
              ?.getBoundingClientRect();
            if (!open || !row) return "missing";
            const left = open.left - row.left;
            const right = row.right - open.right;
            if (left < -0.5 || right < -0.5) return `cut: ${left}, ${right}`;
            return Math.abs(left - right) <= 2 ? "middle" : `off the middle: ${left}, ${right}`;
          }, `m-elegir-${id}`),
        { message: id },
      )
      .toBe("middle");
  }
});

/**
 * The open slice's left edge on every frame for `ms`, from a tap on `selector`, and the row's
 * scroll at the end.
 */
function traceOpen(page: Page, selector: string, ms: number) {
  return page.evaluate(
    ({ selector, ms }) =>
      new Promise<{ lefts: number[]; scroll: number }>((done) => {
        const lefts: number[] = [];
        const open = () => document.querySelector<HTMLElement>("#m-elegir [aria-pressed='true']");
        const t0 = performance.now();
        const tick = () => {
          const el = open();
          if (el) lefts.push(el.getBoundingClientRect().left);
          if (performance.now() - t0 < ms) requestAnimationFrame(tick);
          else done({ lefts, scroll: el?.closest("[data-pick-row]")?.scrollLeft ?? -1 });
        };
        document.querySelector<HTMLElement>(selector)?.click();
        requestAnimationFrame(tick);
      }),
    { selector, ms },
  );
}

test("a slice in the middle of the row goes straight to the sheet's left, and comes back to the middle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await pastTitle(page);
  for (const id of ["caracara", "eleonora", "peregrina"]) {
    await page.evaluate((q) => document.getElementById(q)?.click(), `m-elegir-${id}`);
    const slice = page.locator(`#m-elegir-${id}`);
    await expect(slice).toHaveAttribute("aria-pressed", "true");
    // wait until the row has settled with her in it
    await page.waitForTimeout(1200);
    const before = await page.evaluate(
      (q) => document.getElementById(q)?.closest("[data-pick-row]")?.scrollLeft ?? -1,
      `m-elegir-${id}`,
    );
    // to her sheet: her slice only ever moves left (it never steps back right first)
    const to = await traceOpen(page, "#m-ver", 1200);
    const back = to.lefts.flatMap((x, i) => (i > 0 && x > (to.lefts[i - 1] ?? x) + 1 ? [x] : []));
    expect
      .soft(back, `${id}: steps right on the way to her sheet (${to.lefts.map(Math.round)})`)
      .toEqual([]);
    await expect(page.locator("#m-elegir")).toHaveAttribute("data-stage", "sheet");
    // back to the slices: the row is where it was, her slice in the middle
    const from = await traceOpen(page, "#m-ficha-volver", 1200);
    expect
      .soft(Math.abs(from.scroll - before), `${id}: the row's scroll after «Volver»`)
      .toBeLessThanOrEqual(2);
  }
});
