import AxeBuilder from "@axe-core/playwright";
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

test("the PvP creator: two boxes, stats by hand, saved, and carried as a code (owner 2026-12-26)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#creador");
  const save = page.locator("#pvp-guardar");
  await expect(save).toBeDisabled();
  // a kept or test box, and one made by hand with its stars
  await page.selectOption("#pvp-padre-1-caja", "gm-cernicala-prueba-3");
  await page.selectOption("#pvp-padre-2-caja", "mano");
  await page.selectOption("#pvp-padre-2-falconess", "caracara");
  await page.selectOption("#pvp-padre-2-stat", "stamina");
  await page.selectOption("#pvp-padre-2-habilidad-1", "pack-breath");
  await page.selectOption("#pvp-padre-2-unica", "si");
  await expect(save).toBeEnabled();
  // a stat the engine does not take stays as typed, is said, and nothing is saved
  await page.fill("#pvp-stat-agility", "1300");
  await expect(page.locator("#pvp-stat-agility-da")).toContainText("1300");
  await expect(save).toBeDisabled();
  await expect(page.locator("#pvp-stat-agility")).toHaveValue("1300");
  // 1200 does, and what the boxes give over the top is said to be lost
  await page.fill("#pvp-stat-agility", "1200");
  await expect(save).toBeEnabled();
  await expect(page.locator("#pvp-stat-agility-da b")).toBeVisible();
  // what the box opened can be carried
  await page.check("#pvp-habilidad-pack-breath");
  // and what only a rival teaches; past the sixth, each one makes all of them stronger (ADR-0055)
  const wide = page.locator("#pvp-amplio");
  await expect(wide).toContainText(" 0 %");
  for (const id of ["closer-breath", "closer-kick", "long-kick", "medium-kick"]) {
    await expect(page.locator(`label[for="pvp-habilidad-${id}"]`)).toContainText("de una rival");
    await page.check(`#pvp-habilidad-${id}`);
  }
  await expect(wide).toContainText(" 15 %");
  await page.fill("#pvp-nombre", "Falconess 07");
  await save.click();
  const row = page.locator("#pvp-lista li");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Falconess 07");
  // her code brings her back whole after she is gone
  await row.locator('[data-accion="codigo"]').click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toMatch(/^FALCONESS1\.[0-9a-f]{8}\./);
  const kept = () =>
    page.evaluate(
      (gm) => JSON.parse(localStorage.getItem(`${gm}falconess.juego.creadas`) ?? "[]"),
      GM_PREFIX,
    );
  const before = (await kept())[0].made;
  expect(before.stats.agility).toBe(1200);
  await row.locator('[data-accion="borrar"]').click();
  await expect(row).toHaveCount(0);
  await page.fill("#pvp-codigo", code.slice(0, -5));
  await page.click("#pvp-importar");
  await expect(row).toHaveCount(0);
  await page.fill("#pvp-codigo", code);
  await page.click("#pvp-importar");
  await expect(row).toHaveCount(1);
  expect((await kept())[0].made).toEqual(before);
  // no sideways scroll on a phone, and she is still there after a reload
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.reload();
  await expect(row).toContainText("Falconess 07");
  // and back to the game
  await page.click('a[href="#juego"]');
  await expect(page.locator("#m-titulo")).toBeVisible();
});

test("the PvP table: eight race the course many times, and one race is watched (owner 2026-12-26)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#creador");
  for (const [name, agility] of [
    ["Lenta", "300"],
    ["Rápida", "900"],
  ] as const) {
    await page.selectOption("#pvp-padre-1-caja", "gm-cernicala-prueba-3");
    await page.selectOption("#pvp-padre-2-caja", "gm-caracara-prueba-5");
    await page.fill("#pvp-nombre", name);
    await page.fill("#pvp-stat-agility", agility);
    await page.click("#pvp-guardar");
    await expect(page.locator("#pvp-lista")).toContainText(name);
  }
  await page.click("#pvp-ir-mesa");
  // two are not a table: the empty seats have to be filled
  const run = page.locator("#pvp-correr");
  await expect(run).toBeDisabled();
  await expect(page.locator("#pvp-semillas")).toHaveValue("200");
  await page.selectOption("#pvp-lugar-1", { label: "Lenta · Peregrina · Remate" });
  await page.click("#pvp-iguales");
  await page.selectOption("#pvp-lugar-6", { label: "Rápida · Peregrina · Remate" });
  await page.fill("#pvp-semillas", "0");
  await expect(run).toBeDisabled();
  await page.fill("#pvp-semillas", "24");
  await run.click();
  await expect(page.locator('#pvp-avance[data-listo="true"]')).toBeVisible();
  const rows = page.locator("#pvp-resultado tbody tr");
  await expect(rows).toHaveCount(8);
  await expect(rows.first()).toContainText("Rápida");
  await expect(rows.nth(1)).toContainText("Lenta (");
  // one race, in the race view the game already has, following whoever is asked
  await page.fill("#pvp-carrera", "3");
  await page.selectOption("#pvp-seguir", { label: "Rápida" });
  await page.click("#pvp-mirar");
  await expect(page.locator("#pvp-corre-en")).toBeVisible();
  // seat 6 runs on lane 4 in race 3: everyone has moved two lanes over
  await expect(page.locator("#pvp-carriles li").nth(3)).toHaveText("C4 Rápida");
  // the race as a code: read back, it says it is the same one and shows it
  await page.click("#pvp-copiar");
  const code = await page.evaluate(() => navigator.clipboard.readText());
  await page.reload();
  await page.fill("#pvp-carrera-codigo", code.slice(0, -5));
  await page.click("#pvp-carrera-leer");
  await expect(page.locator("#pvp-codigo-carriles")).toHaveCount(0);
  await page.fill("#pvp-carrera-codigo", code);
  await page.click("#pvp-carrera-leer");
  await expect(page.locator("#pvp-codigo-carriles li").nth(3)).toHaveText("C4 Rápida");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

for (const size of [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
])
  test(`the frame meter measures the race, copies it, and a cut spoils it: ${size.width} × ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const asked: string[] = [];
    page.on("request", (r) => asked.push(`${r.method()} ${new URL(r.url()).host}`));
    // four seconds and not sixty; the report says it is only a test
    await page.goto("./?prueba=4#medir");
    await page.click("#fps-ver-side");
    const go = page.locator("#fps-medir");
    const verdict = page.locator("#fps-veredicto");
    const race = page.locator("#fps-vuelo");
    await go.click();
    await expect(page.locator("#fps-queda")).toHaveText(/^Quedan [1-4] s$/);
    // near the end of the race, playing, whole on the screen and out of reach
    await expect.poll(async () => Number(await race.getAttribute("data-row"))).toBeGreaterThan(900);
    await expect(page.locator("#fps-vuelo-tarjeta")).toHaveCount(0);
    await expect(page.locator("#fps-ver-fpv")).toBeDisabled();
    const box = await page.locator("#fps-vuelo-lienzo").boundingBox();
    expect(box?.y).toBeGreaterThanOrEqual(0);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(size.height);
    // this machine may not pass D6: what matters is that it counts
    await expect(verdict).toHaveAttribute("data-veredicto", /^run\.(pass|fail|capped)$/);
    await expect(verdict).toBeInViewport();
    await page.click("#fps-copiar");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toMatch(/PRUEBA de 4 s/);
    expect(copied).toMatch(/Carrera: demo-sprint-7100, \d+ filas/);
    expect(copied).toMatch(
      /Medición 1 \(\d\d:\d\d, vista anterior lateral, lienzo \d+ × \d+, dibujo anterior\): .*Recta final: \d+ cuadros/,
    );
    expect(copied).toContain(`Pantalla: ${size.width} × ${size.height}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
    // read by anyone and touched with a thumb; the race itself is not this page's
    const axe = await new AxeBuilder({ page }).exclude("#fps-vuelo").analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
    for (const id of ["fps-medir", "fps-copiar", "fps-ver-side", "fps-ver-fpv"])
      expect((await page.locator(`#${id}`).boundingBox())?.height, id).toBeGreaterThanOrEqual(44);

    // the page stops without a word, as in the owner's iPhone: that one does not count
    const freeze = () => {
      const from = performance.now();
      while (performance.now() - from < 1800);
    };
    const reason = page.locator("#fps-motivo");
    await go.click();
    await expect(page.locator("#fps-queda")).toHaveText(/^Quedan/);
    await page.evaluate(freeze);
    await expect(verdict).toHaveAttribute("data-veredicto", "run.bad");
    await expect(reason).toContainText("se detuvo");
    // nor does one where the view or the size of the race change
    await go.click();
    await expect(page.locator("#fps-queda")).toHaveText(/^Quedan/);
    await page.locator("#fps-vista-fpv").evaluate((b: HTMLElement) => b.click());
    await expect(reason).toContainText("Cambió la vista");
    await go.click();
    await expect(page.locator("#fps-queda")).toHaveText(/^Quedan/);
    await page.setViewportSize({ width: size.width - 20, height: size.height });
    await expect(reason).toContainText("cambió de tamaño");
    await expect(page.locator("#fps-tres")).toHaveText("van 1 de 3");

    // her own eyes are another view: another series
    await page.setViewportSize(size);
    await page.click("#fps-ver-fpv");
    await expect(go).toHaveText("Medir 4 segundos");
    await go.click();
    await expect(page.locator("#fps-visor")).toBeVisible();
    await expect(page.getByLabel("Resultado completo")).toHaveValue(
      /vista anterior primera persona/,
    );
    // the page only reads its own files
    expect(asked.filter((r) => !/^GET (127\.0\.0\.1|fonts\.)/.test(r))).toEqual([]);
  });

// Here and not in `pista.gm.spec.ts`: that browser draws the whole page, not only WebGL, on a video
// card made of software, and its first pictures stop the page for seconds on CI (2027-01-02). This
// one has no video card, as the phone that gets this view.
test("the frame meter without a video card says the backup view came in", async ({ page }) => {
  await page.goto("./?prueba=2#medir");
  expect(
    await page.evaluate(() => document.createElement("canvas").getContext("webgl2")),
  ).toBeNull();
  await page.click("#fps-ver-pista");
  await page.click("#fps-medir");
  await expect(page.locator("#fps-queda")).toHaveText(/^Quedan/);
  // this machine may not pass D6: what matters is that it counts
  await expect(page.locator("#fps-veredicto")).toHaveAttribute(
    "data-veredicto",
    /^run\.(pass|fail|capped)$/,
    { timeout: 30_000 },
  );
  await expect(page.locator("#fps-dibujo")).toContainText("Entró la vista de respaldo");
  await expect(page.getByLabel("Resultado completo")).toHaveValue(
    /entró la vista de respaldo: Pixi no dibujó\)/,
  );
});

test("the frame meter: what else spoils a measurement, and what it leaves as it was", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((key) => {
    localStorage.setItem(key, "4");
    const lock = { asked: [] as string[], released: 0 };
    Object.assign(window, { lock });
    Object.defineProperty(navigator, "wakeLock", {
      value: {
        request: async (type: string) => {
          lock.asked.push(type);
          return { release: async () => void lock.released++ };
        },
      },
    });
  }, `${GM_PREFIX}falconess.juego.velocidad`);
  await page.goto("./?prueba=6#medir");
  await page.click("#fps-ver-side");
  const go = page.locator("#fps-medir");
  const reason = page.locator("#fps-motivo");
  const verdict = page.locator("#fps-veredicto");
  const race = page.locator("#fps-vuelo");
  const row = async () => Number(await race.getAttribute("data-row"));
  const lock = () => page.evaluate(() => (window as unknown as { lock: object }).lock);
  const measuring = async () => {
    await go.click();
    await expect(page.locator("#fps-queda")).toHaveText(/^Quedan/);
  };

  // at ×1 whatever speed the replays were left at, and they stay at that one
  await expect(page.locator("#fps-vuelo-x4")).toHaveAttribute("aria-pressed", "true");
  await measuring();
  await expect(page.locator("#fps-vuelo-x1")).toHaveAttribute("aria-pressed", "true");
  expect(await lock()).toEqual({ asked: ["screen"], released: 0 });
  // at its last rows the race goes back to where it started, and the measurement goes on
  const from = await row();
  await page.locator("#fps-tiempo").evaluate((slider: HTMLInputElement) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    set?.call(slider, String(Number(slider.max) - 12));
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect.poll(row).toBeGreaterThan(from + 60);
  await expect.poll(row).toBeLessThan(from + 30);
  await expect(verdict).toHaveAttribute("data-veredicto", /^run\.(pass|fail|capped)$/);
  expect(await lock()).toEqual({ asked: ["screen"], released: 1 });
  await expect(page.locator("#fps-vuelo-x4")).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate(
      (key) => localStorage.getItem(key),
      `${GM_PREFIX}falconess.juego.velocidad`,
    ),
  ).toBe("4");

  // out of sight, or standing still
  await measuring();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(reason).toContainText("fuera de la pantalla");
  await measuring();
  await page.locator("#fps-reproducir").evaluate((b: HTMLElement) => b.click());
  await expect(reason).toContainText("no avanzó");

  // hidden, and the browser says so. The page keeps nine: from the tenth on, what was copied is
  // still told apart from the new one
  const title = page.locator("#fps-resultado header");
  const copy = page.locator("#fps-copiar");
  for (let n = 4; n <= 11; n++) {
    await go.click();
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { value: true, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
      Reflect.deleteProperty(document, "hidden");
    });
    await expect(title).toContainText(`medición ${n}`);
    await expect(reason).toContainText("quedó oculta");
    await expect(copy).toHaveText("Copiar resultado");
    await copy.click();
    await expect(copy).toHaveText("Copiado");
  }
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.match(/^Medición \d+/gm)).toEqual(
    Array.from({ length: 9 }, (_, i) => `Medición ${i + 3}`),
  );
});
