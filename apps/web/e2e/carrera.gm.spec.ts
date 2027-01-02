import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, GM_PREFIX, t, test } from "./fixtures";
import { openSheet, stopRace } from "./full-race";
import { hideTab } from "./motion";

/**
 * The full-screen race (docs/design/carrera-grafica.md §8) on its own page of the game-master build,
 * `#carrera`: the demo race that Peregrina wins, with a stand-in track and faces. Her takeoff is at
 * row 582, her great dive at 700 and its impact at 706.
 */
const race = (page: Page) => page.locator("#c7-vuelo");
const rowOf = async (page: Page) => Number(await race(page).getAttribute("data-row"));
const controls = (page: Page) => page.locator("#c7-controles");
/** The bar at a row, as the keys would leave it. */
const seek = (page: Page, row: number) =>
  page.locator("#c7-tiempo").evaluate((bar: HTMLInputElement, to) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    set?.call(bar, String(to));
    bar.dispatchEvent(new Event("input", { bubbles: true }));
  }, row);
/** Empty sky at the bottom left: nobody runs there. */
const tapTrack = async (page: Page) => {
  const h = page.viewportSize()?.height ?? 0;
  await page.mouse.click(12, h - 30);
};
const openPaused = async (page: Page) => {
  await page.click("#c7-pausa");
  await expect(controls(page)).toHaveAttribute("data-open", "true");
  await expect(race(page)).toHaveAttribute("data-playing", "false");
};
/** Where each face stands on the strip, in per cent of its own width. */
const facesAt = (page: Page) =>
  page
    .locator("#c7-cinta [data-lane]")
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).style.transform));
const WHOLE = /^translate3d\((\d+00|0)%/;
const WIDE = `*, *::before, *::after { font-family: "DejaVu Sans" !important; }`;

/** The buttons a thumb cannot hit, and the words that do not fit, of what is on the screen. */
const misfits = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector("#c7-vuelo");
    const bad: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) bad.push("the page is wider");
    for (const el of root?.querySelectorAll<HTMLElement>("*") ?? []) {
      if (el.closest("[inert], [hidden], .visually-hidden, svg")) continue;
      const box = el.getBoundingClientRect();
      if (box.width === 0 || getComputedStyle(el).visibility === "hidden") continue;
      const name = `${el.id || el.tagName} «${(el.textContent ?? "").slice(0, 24)}»`;
      if (el.matches("button, input") && (box.width < 43.5 || box.height < 43.5))
        bad.push(`${name}: ${Math.round(box.width)} × ${Math.round(box.height)}`);
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
      if (!own || el.closest("[data-out=true]")) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      const text = range.getBoundingClientRect();
      // the chips of «Momentos» slide sideways on purpose
      if (el.closest("fieldset")?.querySelector("#c7-momentos-all")) continue;
      const card = el
        .closest("button, #c7-puesto, #c7-barras, dl > div, li")
        ?.getBoundingClientRect();
      if (text.left < -0.5 || text.right > window.innerWidth + 0.5) bad.push(`${name}: off`);
      if (card && (text.left < card.left - 0.5 || text.right > card.right + 0.5))
        bad.push(`${name}: out of its box`);
    }
    return bad;
  });

const SIZES = [
  [375, 634],
  [390, 844],
  [360, 640],
  [667, 375],
  [844, 390],
  [1280, 800],
] as const;
for (const [width, height] of SIZES)
  for (const font of ["fallback", "wide", ...(width === 360 ? ["wide, English"] : [])])
    test(`every state fits a thumb and its words: ${width} × ${height}, ${font} font`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      if (font.endsWith("English"))
        await page.addInitScript(
          (key) => localStorage.setItem(key, "en"),
          `${GM_PREFIX}falconess.lang`,
        );
      await page.goto("./#carrera");
      if (font !== "fallback") await page.addStyleTag({ content: WIDE });
      const ok = async (state: string) => {
        expect(await misfits(page), state).toEqual([]);
        const axe = await new AxeBuilder({ page }).include("#c7-vuelo").analyze();
        expect(
          axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`),
          state,
        ).toEqual([]);
      };
      await expect(page.locator("#c7-vuelo-salida")).toBeEnabled();
      await ok("before");
      await page.click("#c7-vuelo-salida");
      await expect(page.locator("#c7-saltar-suelto")).toBeVisible();
      expect(await misfits(page), "the start").toEqual([]);
      await openPaused(page);
      await expect(page.locator("#c7-hoja-carrera")).toHaveAttribute("aria-selected", "true");
      await page.waitForTimeout(300);
      await ok("race");
      await page.click("#c7-hoja-momentos");
      await ok("moments");
      await seek(page, 708);
      await page.click("#c7-hoja-datos");
      await ok("data");
      // the whole sheet is on the screen, under the strip
      const sheet = await controls(page).boundingBox();
      const strip = await page.locator("#c7-cinta").boundingBox();
      expect(sheet?.y ?? 0).toBeGreaterThanOrEqual((strip?.height ?? 0) - 1);
      expect((sheet?.y ?? 0) + (sheet?.height ?? 0)).toBeLessThanOrEqual(height + 1);
      // and never over her bars, under it or beside it
      const bars = await page.locator("#c7-barras").boundingBox();
      if (sheet && bars)
        expect(bars.y + bars.height <= sheet.y + 1 || bars.x + bars.width <= sheet.x + 1).toBe(
          true,
        );
      // the longest notice, over the track
      await page.click("#c7-cerrar");
      await expect(page.locator("#c7-aviso")).toBeVisible();
      await page.waitForTimeout(300);
      expect(await misfits(page), "the dive").toEqual([]);
      await openFromTrack(page);
      await page.click("#c7-hoja-carrera");
      await page.click("#c7-saltar");
      await expect(page.locator("#c7-resultado")).toBeVisible();
      await page.waitForTimeout(400);
      await page.click("#c7-clasificacion-ver");
      await ok("result");
      await expect(page.locator("#c7-clasificacion li")).toHaveCount(8);
      await expect(page.locator("#c7-seguir")).toBeInViewport({ ratio: 1 });
    });
async function openFromTrack(page: Page) {
  await tapTrack(page);
  await expect(controls(page)).toHaveAttribute("data-open", "true");
  await page.waitForTimeout(300);
}

test("a race from its card to its result: what leaves, what stays, and the end", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 375, height: 634 });
  await page.goto("./#carrera");
  // choosing whom to follow before the start: her card changes
  await expect(page.locator("#c7-vuelo-sigues")).toHaveText("Peregrina");
  await page.click("#c7-seguir-c1");
  await expect(page.locator("#c7-vuelo-sigues")).toHaveText("Rival 1");
  await page.click("#c7-seguir-c7");
  await page.click("#c7-vuelo-salida");
  // «Saltar», her name and the hint leave after 4 s; the pause and the strip never
  const skip = page.locator("#c7-saltar-suelto");
  await expect(skip).toBeVisible();
  await expect(page.locator("#c7-aviso")).toHaveText(t("ui.race.full.controls.hint"));
  await expect(page.locator("#c7-barras")).toHaveAttribute("data-wide", "true");
  await expect(skip).toHaveAttribute("inert", "", { timeout: 7000 });
  await expect(page.locator("#c7-barras")).toHaveAttribute("data-wide", "false");
  await expect(page.locator("#c7-pausa")).toBeInViewport({ ratio: 1 });
  // the controls leave by themselves after 4 s while the race goes on
  await openFromTrack(page);
  await expect(race(page)).toHaveAttribute("data-playing", "true");
  await expect(controls(page)).toHaveAttribute("data-open", "false", { timeout: 7000 });
  // in «Datos» and in «Momentos» they stay
  for (const tab of ["datos", "momentos"]) {
    await openSheet(page, tab, openFromTrack);
    await page.waitForTimeout(4600);
    await expect(controls(page), tab).toHaveAttribute("data-open", "true");
  }
  // in pause they stay too, and closing them keeps the pause
  await page.click("#c7-hoja-carrera");
  await stopRace(page);
  await page.waitForTimeout(4600);
  await expect(controls(page)).toHaveAttribute("data-open", "true");
  await page.mouse.click(12, 200);
  await expect(controls(page)).toHaveAttribute("data-open", "false");
  await expect(race(page)).toHaveAttribute("data-playing", "false");
  // a finger on the bar: the race waits for it, and the bar falls into her takeoff
  await openFromTrack(page);
  const bar = await page.locator("#c7-tiempo").boundingBox();
  if (bar === null) throw new Error("no bar");
  // with a key: then they stay until the finger is on it, however long that takes
  await page.locator("#c7-reproducir").press("Enter");
  const at = (row: number) => bar.x + 11 + ((bar.width - 22) * row) / 1041;
  await page.mouse.move(at(300), bar.y + 20);
  await page.mouse.down();
  await page.mouse.move(at(450), bar.y + 20, { steps: 5 });
  await page.mouse.move(at(579), bar.y + 20, { steps: 5 });
  await expect.poll(() => rowOf(page)).toBe(582);
  await page.waitForTimeout(600);
  expect(await rowOf(page)).toBe(582);
  await page.mouse.up();
  await expect.poll(() => rowOf(page)).toBeGreaterThan(582);
  await stopRace(page);
  await page.mouse.click(12, 200);
  await expect(controls(page)).toHaveAttribute("data-open", "false");
  // the strip follows the log: the last one on the left, and her face over her place
  await openFromTrack(page);
  await seek(page, 1000);
  await expect(page.locator("#c7-cinta")).toHaveAttribute("data-order", /^6,/);
  await expect
    .poll(async () => (await page.locator("#c7-seguir-c7").boundingBox())?.x)
    .toBeGreaterThan(300);
  // the race ends by itself: her place, then the result
  await page.click("#c7-reproducir");
  await expect(page.locator("#c7-llegada")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("#c7-resultado")).toBeVisible();
  await expect(page.locator("#c7-resultado")).toBeFocused();
  await expect(page.locator("#m-resultado")).toHaveAttribute("data-place", "1");
  // «Ver»: the same race, from its card
  await page.click("#c7-ver-otra-vez");
  await expect(page.locator("#c7-vuelo-tarjeta")).toBeVisible();
  expect(await rowOf(page)).toBe(0);
});

test("following, the moments, the dive and her own eyes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#carrera");
  await page.click("#c7-vuelo-salida");
  await openPaused(page);
  // a moment: it goes there, follows her and plays
  await page.click("#c7-hoja-momentos");
  const moment = page.locator('#c7-momentos li[data-mine="false"] button').first();
  const lane = await moment.getAttribute("data-lane");
  const tick = Number(await moment.getAttribute("data-tick"));
  await moment.click();
  await expect(race(page)).toHaveAttribute("data-focus", lane ?? "");
  await expect(race(page)).toHaveAttribute("data-playing", "true");
  await expect(controls(page)).toHaveAttribute("data-open", "false");
  expect(Math.abs((await rowOf(page)) - tick)).toBeLessThan(60);
  // a face, in the race: back to Peregrina, with her name for a while
  await page.click("#c7-seguir-c7");
  await expect(race(page)).toHaveAttribute("data-focus", "6");
  // the picture cuts: once to the moment, once to her
  await expect(page.locator("#c7-vuelo [data-cut]")).toHaveAttribute("data-cut", "2");
  await expect(page.locator("#c7-barras")).toContainText("Peregrina");
  // her two bars say what «Datos» says, and the thin line how far the race is
  await openPaused(page);
  await page.click("#c7-hoja-datos");
  await seek(page, 690);
  const tiles = page.locator("#c7-vuelo-hud dd b");
  const energy = (await tiles.nth(3).textContent()) ?? "";
  expect(Number(energy)).toBeLessThan(90);
  const body = Number.parseInt((await tiles.nth(4).textContent()) ?? "", 10);
  await expect(page.locator("#c7-barras small")).toHaveText([energy, String(body)]);
  await page.click("#c7-cerrar");
  await expect(page.locator("#c7-avance > i")).toHaveAttribute("style", /scaleX\(0\.66/);
  await openFromTrack(page);
  // the dive: only the speed and the pause
  await page.click("#c7-hoja-carrera");
  await seek(page, 704);
  await page.click("#c7-cerrar");
  await expect(race(page)).toHaveAttribute("data-dive", "true");
  await expect(page.locator("#c7-picada")).toHaveCSS("opacity", "1");
  await expect(page.locator("#c7-puesto")).toHaveCSS("opacity", "0");
  await expect(page.locator("#c7-barras")).toHaveCSS("opacity", "0");
  await expect(page.locator("#c7-aviso")).toBeVisible();
  // her own eyes: dragging turns her head and opens nothing
  await openFromTrack(page);
  await page.click("#c7-vista-fpv");
  await page.click("#c7-cerrar");
  await expect(controls(page)).toHaveAttribute("data-open", "false");
  await expect(page.locator("#c7-visor")).toBeVisible();
  await page.mouse.move(200, 500);
  await page.mouse.down();
  await page.mouse.move(330, 500, { steps: 6 });
  await expect
    .poll(async () => Number(await page.locator("#c7-pista canvas").getAttribute("data-yaw")))
    .not.toBe(0);
  await page.mouse.up();
  await page.waitForTimeout(200);
  await expect(controls(page)).toHaveAttribute("data-open", "false");
  await openFromTrack(page);
});

test("a runner on the track, the filters, the start again and what the next race remembers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#carrera");
  await page.click("#c7-vuelo-salida");
  await openPaused(page);
  await page.click("#c7-cerrar");
  // a tap on a rival of the track follows her and opens nothing
  const spots = (await page.locator("#c7-pista canvas").getAttribute("data-spots")) ?? "";
  const rival = spots
    .split(" ")
    .map((spot) => spot.split(",").map(Number))
    .find(([lane, x = 0, y = 0]) => lane !== 6 && x > 30 && x < 360 && y > 220 && y < 740);
  const [lane = -1, x = 0, y = 0] = rival ?? [];
  await page.mouse.click(x, y);
  await expect(race(page)).not.toHaveAttribute("data-focus", "6");
  expect(lane).toBeGreaterThanOrEqual(0);
  await expect(controls(page)).toHaveAttribute("data-open", "false");
  // one kind of moments, and a tap on one starts a little before it
  await openFromTrack(page);
  await page.click("#c7-hoja-momentos");
  const all = await page.locator("#c7-momentos li").count();
  await page.click("#c7-momentos-dv");
  await expect(page.locator("#c7-momentos-dv")).toHaveAttribute("aria-pressed", "true");
  expect(await page.locator("#c7-momentos li").count()).toBeLessThan(all);
  const dive = page.locator('#c7-momentos [data-lane="6"]').first();
  const tick = Number(await dive.getAttribute("data-tick"));
  await dive.click();
  const from = await rowOf(page);
  expect(from).toBeLessThan(tick);
  expect(from).toBeGreaterThan(tick - 60);
  // back to the card: the race waits at its first row
  await openPaused(page);
  await page.click("#c7-hoja-carrera");
  await page.click("#c7-vuelo-x2");
  await expect(page.locator("#c7-puesto")).toContainText("×2");
  await page.click("#c7-vuelo-lenta");
  await expect(page.locator("#c7-vuelo-lenta")).toHaveAttribute("aria-pressed", "false");
  await page.click("#c7-vuelo-inicio");
  await expect(page.locator("#c7-vuelo-tarjeta")).toBeVisible();
  await expect(race(page)).toHaveAttribute("data-playing", "false");
  expect(await rowOf(page)).toBe(0);
  // another camera is another picture, and it cuts to it; her own eyes do not replace the choice
  await page.click("#c7-vuelo-salida");
  await openPaused(page);
  await expect(page.locator("#c7-camara-seguimiento")).toHaveAttribute("aria-pressed", "true");
  const seen = () => page.locator("#c7-pista canvas").getAttribute("data-spots");
  const before = await seen();
  await page.click("#c7-camara-televisiva");
  await expect.poll(seen).not.toBe(before);
  await expect(page.locator("#c7-vuelo [data-cut]")).toHaveCount(1);
  // her name goes with her at once, also in pause
  const under = async () => {
    const at = ((await seen()) ?? "").split(" ").find((spot) => spot.startsWith("6,"));
    const [, x = 0, y = 0] = (at ?? "").split(",").map(Number);
    const bars = await page.locator("#c7-barras").boundingBox();
    if (bars === null) return Number.POSITIVE_INFINITY;
    return Math.max(Math.abs(bars.x + bars.width / 2 - x), y - bars.y);
  };
  await seek(page, 660);
  for (const camera of ["seguimiento", "televisiva"]) {
    await page.click(`#c7-camara-${camera}`);
    await expect.poll(under, camera).toBeLessThan(3);
  }
  await page.click("#c7-vista-fpv");
  await expect(page.locator("#c7-camara-televisiva")).toHaveAttribute("aria-pressed", "false");
  // the speed and the camera stay for the next race
  await page.reload();
  await page.click("#c7-vuelo-salida");
  await openPaused(page);
  await expect(page.locator("#c7-camara-televisiva")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#c7-vuelo-x2")).toHaveAttribute("aria-pressed", "true");
});

test("in pause every face stands on its own place, also in the middle of a pass", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 634 });
  await page.goto("./#carrera");
  await page.click("#c7-vuelo-salida");
  await openPaused(page);
  // the start, where many pass at once
  for (let row = 1; row <= 60; row += 3) {
    await seek(page, row);
    await expect.poll(() => rowOf(page)).toBe(row);
    const places = await facesAt(page);
    expect(
      places.filter((p) => !WHOLE.test(p)),
      `row ${row}`,
    ).toEqual([]);
    expect(new Set(places).size).toBe(8);
  }
  for (const lane of [1, 2, 3, 4, 5, 6, 7, 8]) {
    await page.click(`#c7-seguir-c${lane}`, { timeout: 2000 });
    await expect(race(page)).toHaveAttribute("data-focus", String(lane - 1));
  }
});

test("the end is the player's, whoever is followed, and a tap on her place goes on", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#carrera");
  await page.click("#c7-vuelo-salida");
  await openPaused(page);
  await page.click("#c7-seguir-c2");
  // the name of who is followed leaves after 2.5 s, once the controls are closed and it runs
  await page.click("#c7-cerrar");
  await page.click("#c7-pausa");
  await expect(race(page)).toHaveAttribute("data-playing", "true");
  await expect(page.locator("#c7-barras")).toHaveAttribute("data-wide", "false", { timeout: 4500 });
  await openPaused(page);
  await seek(page, 1038);
  await page.click("#c7-reproducir");
  const place = page.locator("#c7-llegada");
  await expect(place).toBeVisible();
  // Rival 2 comes in last; the race is Peregrina's
  await expect(place).toHaveText(t("ui.m.race.place", { place: 1 }));
  await place.click();
  await expect(page.locator("#c7-resultado")).toBeVisible({ timeout: 400 });
});

test("the keys and the screen reader go through it all", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#carrera");
  await page.locator("#c7-vuelo-salida").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#c7-pausa")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#c7-reproducir")).toBeFocused();
  await expect(race(page)).toHaveAttribute("data-playing", "false");
  // the tabs with the arrows, the bar row by row
  await page.locator("#c7-hoja-carrera").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#c7-hoja-momentos")).toBeFocused();
  await expect(page.locator("#c7-hoja-momentos")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowLeft");
  await seek(page, 580);
  await page.locator("#c7-tiempo").focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => rowOf(page)).toBe(581);
  // who, where, how high and what is left; the countdown said once, without tags
  await expect(page.locator("#c7-ahora")).toHaveText(/^Sigues a Peregrina: puesto \d, en el suelo/);
  await expect(page.locator("#c7-relato")).not.toBeEmpty();
  await expect(page.locator("#c7-relato")).not.toContainText("<");
  // Escape closes them and the focus is back on the pause; with the keys inside they never leave
  await page.keyboard.press("Escape");
  await expect(controls(page)).toHaveAttribute("data-open", "false");
  await expect(page.locator("#c7-pausa")).toBeFocused();
  await page.locator("#c7-pista").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#c7-reproducir")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(race(page)).toHaveAttribute("data-playing", "true");
  await page.waitForTimeout(5000);
  await expect(controls(page)).toHaveAttribute("data-open", "true");
});

test("«Datos» says she came in exhausted, and «Saltar» leaves without dropping the focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 634 });
  await page.goto("./#carrera");
  await page.click("#c7-vuelo-salida");
  await page.locator("#c7-saltar-suelto").focus();
  await expect(page.locator("#c7-saltar-suelto")).toHaveAttribute("inert", "", { timeout: 7000 });
  await expect(page.locator("#c7-pausa")).toBeFocused();
  // Rival 2, the last one in, has nothing left at the line
  await openPaused(page);
  await page.click("#c7-seguir-c2");
  await page.click("#c7-hoja-datos");
  await expect(page.locator("#c7-vuelo-hud")).not.toContainText(t("ui.flight.hud.hp.exhausted"));
  await seek(page, 1041);
  await expect(page.locator("#c7-vuelo-hud")).toContainText(t("ui.flight.hud.hp.exhausted"));
  // dragging to the line does not end the race by itself
  await expect(race(page)).toHaveAttribute("data-mode", "race");
});

for (const [pace, stop, speed] of [
  ["normal", "clean-start-v5", "x1"],
  ["fast", "clean-start-v5", "x2"],
  ["direct", "", "x1"],
] as const)
  test(`«Ritmo» ${pace}: her skill at the start ${stop ? "stops the race" : "does not stop it"}`, async ({
    page,
  }) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
      `${GM_PREFIX}falconess.juego.ritmo`,
      pace,
    ] as const);
    // this seed opens on a skill of hers, at row 0
    await page.goto("./?carrera=19028#carrera");
    await page.evaluate(() => {
      const seen = new Set<string>();
      Object.assign(window, { stops: seen });
      const root = document.querySelector("#c7-vuelo");
      const read = () => {
        if (root?.getAttribute("data-playing") === "true")
          seen.add(root.getAttribute("data-skill-stop") ?? "");
      };
      if (root) new MutationObserver(read).observe(root, { attributes: true });
    });
    await page.click("#c7-vuelo-salida");
    await expect.poll(() => rowOf(page)).toBeGreaterThan(6);
    const stops = await page.evaluate(() => [
      ...(window as unknown as { stops: Set<string> }).stops,
    ]);
    expect(stops.filter((v) => v !== "")).toEqual(stop === "" ? [] : [stop]);
    await openPaused(page);
    await expect(page.locator(`#c7-vuelo-${speed}`)).toHaveAttribute("aria-pressed", "true");
  });

test("«Continuar» goes from one of the Demo's two races to the other, and «Ver otra vez» stays", async ({
  page,
}) => {
  const toResult = async (place: string) => {
    await page.click("#c7-saltar-antes");
    await expect(page.locator("#m-resultado")).toHaveAttribute("data-place", place);
  };
  await page.goto("./#carrera");
  await toResult("1");
  await page.click("#c7-ver-otra-vez");
  await toResult("1");
  await page.click("#c7-seguir");
  await toResult("2");
  await page.click("#c7-seguir");
  await toResult("1");
});

test("a double tap decides once, and a page that stood still goes on from its row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#carrera");
  // the second click of «Salida» lands on the track and opens nothing
  await page.locator("#c7-vuelo-salida").dblclick();
  await expect(race(page)).toHaveAttribute("data-mode", "race");
  await page.waitForTimeout(200);
  await expect(controls(page)).toHaveAttribute("data-open", "false");
  // the page stops for 2 s without a word
  const before = await rowOf(page);
  await page.evaluate(() => {
    const from = performance.now();
    while (performance.now() - from < 2000);
  });
  expect((await rowOf(page)) - before).toBeLessThan(12);
  // a hidden tab: the 4 s of «Saltar» wait for it
  await hideTab(page, true);
  await page.waitForTimeout(4500);
  await expect(page.locator("#c7-saltar-suelto")).not.toHaveAttribute("inert", "");
  await hideTab(page, false);
  await expect(page.locator("#c7-saltar-suelto")).toHaveAttribute("inert", "", { timeout: 7000 });
  // and a double tap on «Saltar» does not press what comes under it
  await openPaused(page);
  await page.locator("#c7-saltar").dblclick();
  await expect(page.locator("#c7-resultado")).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.locator("#c7-resultado")).toBeVisible();
});

test("with reduced motion nothing slides, and no slow motion is offered", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#carrera");
  await page.click("#c7-vuelo-salida");
  await openPaused(page);
  await expect(page.locator("#c7-vuelo-lenta")).toHaveCount(0);
  // nor the camera that cuts
  await expect(page.locator("#c7-camara-televisiva")).toHaveCount(0);
  await seek(page, 704);
  await page.click("#c7-seguir-c2");
  await expect(page.locator("#c7-vuelo [data-cut]")).toHaveCount(0);
  await page.click("#c7-cerrar");
  const moving = await page.evaluate(
    () =>
      document
        .querySelector("#c7-vuelo")
        ?.getAnimations({ subtree: true })
        .map((a) => a.playState) ?? ["none"],
  );
  expect(moving).toEqual([]);
  // every face on a whole place
  const places = await facesAt(page);
  expect(places.every((p) => WHOLE.test(p))).toBe(true);
  expect(new Set(places).size).toBe(8);
});

test("while the track gets ready the race waits on its card", async ({ page }) => {
  await page.goto("./?espera=1#carrera");
  await expect(page.locator("#c7-vuelo-salida")).toBeDisabled();
  await expect(page.locator("#c7-vuelo-salida")).toHaveText(t("ui.race.full.preparing"));
  // «Saltar» does not need the track
  await page.click("#c7-saltar-antes");
  await expect(page.locator("#c7-resultado")).toBeVisible();
});
