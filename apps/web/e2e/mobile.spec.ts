import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";
import { t } from "./fixtures";
import {
  fingerDrag,
  openMore,
  openPlan,
  openSheet,
  passStartCard,
  pastTitle,
  pickParents,
  raceWeekNow,
  runRace,
  seedTestBoxes,
  settle,
  skipPrologue,
  skipScene,
  startMobile,
  startMobileV4,
  swipeUp,
  TEST_BOXES,
  test,
  toHeirs,
  toPosition,
  toResult,
  watchCues,
  week,
} from "./mobile-helpers";

/** What each v4 track asks for (new seasons start there), as its calendar stores it. */
const DEMANDS: Readonly<Record<string, readonly { stat: string; letter: string }[]>> = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../../packages/content/calendars/v5.json", import.meta.url)),
    "utf8",
  ),
).trackDemands;

/**
 * The phone game (#juego, the default view): the approved prototype wired to the real season.
 * Seasons start on a random seed, so the tests play until they reach the scene they check (a race
 * week, the end), like the v2 tests do.
 */

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

/** The risk color of a failure chance, as the owner set it (per-mille). */
function toneOf(failPm: number): string {
  if (failPm <= 0) return "zero";
  if (failPm < 200) return "low";
  if (failPm < 400) return "mid";
  return "high";
}

const TONE_BG: Readonly<Record<string, string>> = {
  zero: "rgb(191, 230, 255)",
  low: "rgb(30, 123, 70)",
  mid: "rgb(242, 194, 48)",
  high: "rgb(179, 38, 30)",
};

test("pick a Falconess, train with a double tap, the failure badge in its risk color", async ({
  page,
}) => {
  await startMobile(page);
  // the menu: her stats, points, mood and the vigor bar
  await expect(page.locator("#m-stats [data-stat]")).toHaveCount(5);
  await expect(page.locator("#m-vigor")).toHaveAttribute("data-vigor", "100");
  await page.click("#m-entrenar");

  // a tap chooses: the badge hangs on the chosen button, nothing else moves
  const risk = page.locator("#m-entrenar-risk-flight");
  const box = await risk.boundingBox();
  await risk.click();
  await expect(risk).toHaveAttribute("aria-pressed", "true");
  expect(await risk.boundingBox()).toEqual(box);
  const failPm = Number(await risk.getAttribute("data-fail"));
  const badge = page.locator("#m-fallo");
  await expect(badge).toHaveText(t("ui.m.fail", { n: Math.max(1, Math.round(failPm / 10)) }));
  await expect(badge).toHaveAttribute("data-risk", toneOf(failPm));
  await expect(badge).toHaveCSS("background-color", TONE_BG[toneOf(failPm)] ?? "");
  // the vigor bar previews the cost
  await expect(page.locator("#m-vigor-costo")).toBeVisible();

  // a fast double tap on another trains it
  await page.dblclick("#m-entrenar-agility");
  await settle(page);
  expect(await week(page)).toBe(2);
  // no «Lo que pasó» and no recap button (owner 2026-11-13)
  await expect(page.locator("#semana-dialogo")).toHaveCount(0);
  await expect(page.locator("#m-resumen")).toHaveCount(0);
});

test("the goal card: the track's profile, its distance class and letters; tap for the sheet", async ({
  page,
}) => {
  await startMobile(page, "peregrina");
  // Peregrina's first goal is the Sprint: two Curvas, a home straight, Agility and Technique
  // the card hides in a tab at the screen's edge (owner 2026-11-14), and on a week with no race
  // nothing opens it by itself (owner 2026-11-18: only a race week does)
  const card = page.locator("#m-pista");
  await expect(page.locator("#m-pista-tab")).not.toHaveAttribute("data-race", "");
  await expect(card).toBeHidden();
  await page.locator("#m-pista-tab").click();
  await expect(page.locator("#m-pista-tab")).toHaveAttribute("aria-expanded", "true");
  await expect(card).toBeVisible();
  await expect(card).toBeInViewport();
  await expect(card).toHaveAttribute("data-course", "sprint");
  await expect(page.locator("#m-pista-perfil")).toHaveAttribute(
    "data-pieces",
    "flat curves flat curves flat",
  );
  await expect(page.locator("#m-pista-perfil svg polyline")).toHaveCount(2);
  await expect(card.locator("[data-distance]")).toHaveText(t("ui.flight.distance.sprint"));
  const asks = DEMANDS.sprint ?? [];
  const chips = page.locator("#m-pista-pide [data-stat]");
  await expect(chips).toHaveCount(asks.length);
  for (const [i, d] of asks.entries()) {
    await expect(chips.nth(i)).toHaveAttribute("data-stat", d.stat);
    await expect(chips.nth(i)).toHaveAttribute("data-letter", d.letter);
  }
  // letters only: none of her numbers, no check marks
  expect(await card.textContent()).not.toMatch(/[0-9✓✔]/);

  await card.click();
  const sheet = page.locator("#m-pista-dialogo[open]");
  await expect(sheet).toBeVisible();
  await expect(page.locator("#m-pista-titulo")).toHaveText(t("course.sprint"));
  await expect(page.locator("#m-pista-sabor")).toHaveText(t("course.sprint.flavor"));
  await expect(page.locator("#m-pista-rasgos li")).toHaveText([
    `${t("segment.curves")}×2`,
    t("ui.m.track.final"),
  ]);
  await expect(page.locator("#m-pista-distancia")).toHaveText(
    t("ui.m.track.distance", { distance: t("ui.flight.distance.sprint"), m: 3600 }),
  );
  await expect(page.locator("#m-pista-hoja-perfil svg polyline")).toHaveCount(2);
  await expect(page.locator("#m-pista-hoja-pide [data-stat]")).toHaveCount(asks.length);
  expect(await page.locator("#m-pista-hoja-pide").textContent()).not.toMatch(/[0-9✓✔]/);
  await page.click("#m-pista-cerrar");
  await expect(sheet).toHaveCount(0);
  await expect(page.locator("#m-entrenar")).toBeEnabled();
});

test("a race week: pre-race card, the flight view, Saltar and the result", async ({ page }) => {
  test.setTimeout(120_000);
  await startMobile(page, "peregrina");
  let k = 0;
  // her first goal race is in week 10 (ADR-0014)
  while ((await week(page)) < 10) {
    if (k++ % 2) await page.click("#m-descansar");
    else {
      await page.click("#m-entrenar");
      await page.dblclick("#m-entrenar-agility");
    }
    await settle(page);
  }
  // the track drawer's card opens the planning card (owner 2026-11-18, where the bar was):
  // positions, her letters, distance and passive
  await openPlan(page);
  await expect(page.locator("#m-precarrera-distancia")).toBeVisible();
  await expect(page.locator("#m-precarrera-pasiva")).toBeVisible();
  // the track's profile and letters, as on the goal card
  await expect(page.locator("#m-precarrera-pista-perfil")).toBeVisible();
  await expect(page.locator("#m-precarrera-pista-pide [data-letter]")).toHaveCount(
    DEMANDS.sprint?.length ?? 0,
  );
  await page.click('label[for="m-posicion-lead"]');
  await page.click("#m-correr");
  // the week's action, then the card again with «Correr»
  await page.click("#m-entrenar");
  await page.dblclick("#m-entrenar-technique");
  // the training's result first (owner 2026-11-12), on the training screen; then the race mode
  // (owner 2026-11-13): the emblem transition, the scene before the race, the position
  await expect(page.locator("#m-resultado")).toBeVisible();
  await expect(page.locator("#m-transicion")).toBeVisible({ timeout: 8000 });
  await expect(page.locator("#m-capitulo")).toHaveAttribute("data-scene", "peregrina-debut", {
    timeout: 5000,
  });
  await expect(page.locator("#m-transicion")).toHaveCount(0);
  await skipScene(page);
  await toPosition(page);
  await expect(page.locator("#semana-dialogo")).toHaveCount(0);
  await expect(page.locator("#m-posicion-lead")).toBeChecked();
  // the action is decided once its result was seen: no way back
  await expect(page.locator("#m-volver")).toHaveCount(0);
  await page.click("#m-correr");
  await expect(page.locator("#m-carrera-vuelo")).toBeVisible();
  await page.click("#m-saltar");
  // the scene after the race (a win) comes before its result (owner 2026-11-13)
  await toResult(page);
  // the race's summary is its result screen (owner 2026-11-13): place, goal, position, advice
  await expect(page.locator("#m-resultado")).toBeVisible();
  await expect(page.locator("#m-resultado-posicion")).toHaveAttribute("data-position", "lead");
  await page.click("#m-carrera-seguir");
  await settle(page);
  // and no dialog waits on the menu
  await expect(page.locator("#semana-dialogo[open]")).toHaveCount(0);
});

test("the workshop: wings and skills, as one order that spends no week (ADR-0018)", async ({
  page,
}) => {
  // the wings' tab is a v4 workshop's: the v5 one only teaches skills (ADR-0033)
  await startMobileV4(page, "cernicala");
  const turn = await week(page);
  await page.click("#m-taller");
  await expect(page.locator("#m-taller-wings")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#m-taller-confirmar")).toBeDisabled();
  const otherId = await page
    .locator('[id^="m-ala-"][aria-pressed="false"]')
    .first()
    .getAttribute("id");
  const other = page.locator(`#${otherId}`);
  await other.click();
  await expect(other).toHaveAttribute("aria-pressed", "true");
  await page.click("#m-taller-skills");
  await expect(page.locator('[id^="m-habilidad-"]').first()).toBeVisible();
  await page.click("#m-taller-confirmar");
  await settle(page);
  // a visit: back on the menu, the same week still to play
  await expect(page.locator("#m-taller-confirmar")).toHaveCount(0);
  expect(await week(page)).toBe(turn);
});

test("a short season to its end, then a new one; the test view is one tap away", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await startMobile(page, "caracara");
  // resting every week: the goal races come (and one ends the season, or all four run)
  for (let i = 0; i < 80 && (await page.locator("#m-fin").count()) === 0; i++) {
    const raceWeek = await raceWeekNow(page);
    await page.click("#m-descansar");
    if (raceWeek) {
      await toPosition(page);
      await page.click("#m-correr");
      await runRace(page);
    }
    await settle(page);
  }
  await expect(page.locator("#m-fin")).toBeVisible();
  await expect(page.locator("#m-fin-nota")).toContainText(/[A-Z]/);
  // ADR-0013: the season's black box is shown and kept for the next season
  await expect(page.locator("#m-fin-caja")).toContainText("★");
  await page.click("#m-fin-nueva");
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toBeVisible();
  await expect(page.locator("#m-continuar")).toBeVisible();
  // the six test boxes and the one this season left
  await openSheet(page, "caracara");
  await toHeirs(page);
  await expect(page.locator("#m-herencia button[data-box]")).toHaveCount(TEST_BOXES.length + 1);
  await page.click("#m-herencia-volver");
  await page.click("#m-companeras-volver");
  await page.click("#m-ficha-volver");

  await openMore(page);
  await page.click("#m-pruebas-inicio");
  await expect(page).toHaveURL(/#inicio$/);
  await page.click("#inicio-juego");
  await expect(page).toHaveURL(/#juego$/);
});

test("at 360 px no horizontal scroll on the menu and the training screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await startMobile(page);
  const side = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await side()).toBeLessThanOrEqual(0);
  await page.click("#m-entrenar");
  expect(await side()).toBeLessThanOrEqual(0);
  // 44 px targets
  for (const id of ["#m-entrenar-agility", "#m-volver", "#m-entrenar-confirmar"]) {
    const b = await page.locator(id).boundingBox();
    expect(b?.height ?? 0, id).toBeGreaterThanOrEqual(44);
  }
});

test("the workshop's skills list scrolls by touch to its last skill, which takes a tap", async ({
  page,
}) => {
  await startMobile(page, "peregrina");
  await page.click("#m-habilidades");
  await expect(page.locator("#m-taller-skills")).toHaveAttribute("aria-selected", "true");
  const skills = page.locator('[id^="m-habilidad-"]');
  expect(await skills.count()).toBeGreaterThan(4);
  const last = skills.last();
  const foot = (await page.locator("#m-taller-confirmar").boundingBox())?.y ?? 844;
  // the last skill starts below the fold: a finger swipes the list until it shows
  for (let i = 0; i < 12; i++) {
    const box = await last.boundingBox();
    if (box && box.y + box.height <= foot) break;
    await swipeUp(page, 195, 560, 300);
  }
  const box = await last.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  expect(box.y).toBeGreaterThan(0);
  expect(box.y + box.height).toBeLessThanOrEqual(foot);
  // nothing clips it: the point under its middle is the button itself
  const hit = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest("button")?.id ?? "",
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
  );
  expect(hit).toBe(await last.getAttribute("id"));
  await page.tap(`#${await last.getAttribute("id")}`, { force: true });
  if (await last.isEnabled()) await expect(last).toHaveAttribute("aria-pressed", "true");
});

test("the race in first person: the camera toggle, a race played from her eyes, back to the side", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await startMobile(page, "peregrina");
  while (!(await raceWeekNow(page))) {
    await page.click("#m-descansar");
    await settle(page);
  }
  await openPlan(page);
  await page.click("#m-volver");
  await page.click("#m-descansar");
  await toPosition(page);
  await page.click("#m-correr");
  await expect(page.locator("#m-carrera-vuelo")).toBeVisible();
  // the side view is the default
  await expect(page.locator("#m-carrera-vista-side")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#m-carrera-vista-fpv")).toHaveText(t("ui.flight.cam.fpv"));
  await page.click("#m-carrera-vista-fpv");
  await expect(page.locator("#m-carrera-vista-fpv")).toHaveAttribute("aria-pressed", "true");
  await page.click("#m-carrera-vuelo-salida");
  await page.click("#m-carrera-vuelo-x4");
  // her visor: speed, band, body and kick, moving with the race
  const visor = page.locator("#m-carrera-visor");
  await expect(visor).toBeVisible();
  await expect(visor).toContainText(t("ui.flight.hud.kmh"));
  const flight = page.locator("#m-carrera-vuelo");
  await expect
    .poll(async () => Number(await flight.getAttribute("data-row")), { timeout: 20_000 })
    .toBeGreaterThan(150);
  // the canvas draws her view: sky at the top, track below, not one flat color
  const colors = await page.locator("#m-carrera-vuelo-lienzo").evaluate((cv) => {
    const c = (cv as HTMLCanvasElement).getContext("2d");
    if (!c) return [];
    const w = (cv as HTMLCanvasElement).width;
    const h = (cv as HTMLCanvasElement).height;
    return [0.2, 0.5, 0.7, 0.9].map((y) => [...c.getImageData(w / 2, h * y, 1, 1).data].join());
  });
  expect(new Set(colors).size).toBeGreaterThan(2);
  // a dive at any moment: the slider seeks while the visor follows (paused first: at ×4 the
  // replay would run past the row before the check reads it)
  await page.click("#m-carrera-reproducir");
  await expect(page.locator("#m-carrera-reproducir")).toHaveAttribute(
    "aria-label",
    t("ui.flight.play"),
  );
  await page.locator("#m-carrera-tiempo").fill("400");
  await expect(flight).toHaveAttribute("data-row", "400");
  await expect(visor).toHaveAttribute("data-band", /[0-3]/);
  // back to the side view: the visor goes, the race goes on
  await page.click("#m-carrera-vista-side");
  await expect(visor).toHaveCount(0);
  await page.click("#m-saltar");
  await toResult(page);
});

test("first person: a finger turns her head sideways, up to her neck's reach, and it comes back alone", async ({
  page,
}) => {
  test.setTimeout(180_000);
  // a fake clock (flowing in real time) lets the test skip the idle seconds
  await page.clock.install();
  await startMobile(page, "peregrina");
  while (!(await raceWeekNow(page))) {
    await page.click("#m-descansar");
    await settle(page);
  }
  await openPlan(page);
  await page.click("#m-volver");
  await page.click("#m-descansar");
  await toPosition(page);
  await page.click("#m-correr");
  await page.click("#m-carrera-vista-fpv");
  await page.click("#m-carrera-vuelo-salida");
  const cv = page.locator("#m-carrera-vuelo-lienzo");
  await expect(cv).toHaveAttribute("data-yaw", "0");
  await cv.scrollIntoViewIfNeeded();
  const box = await cv.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  const yaw = async () => Number(await cv.getAttribute("data-yaw"));
  const cy = box.y + box.height * 0.5;
  // a drag to the left turns her head to the right; the page does not scroll sideways
  const scrollY = await page.evaluate(() => window.scrollY);
  await fingerDrag(page, box.x + box.width * 0.7, cy, -120, 4);
  await expect.poll(yaw).toBeGreaterThan(35);
  const right = await yaw();
  expect(right).toBeLessThan(80);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  // a long drag the other way stops at her neck's reach, a little behind her shoulder
  await fingerDrag(page, box.x + box.width * 0.1, cy, box.width * 0.85, 0);
  await fingerDrag(page, box.x + box.width * 0.1, cy, box.width * 0.85, 0);
  await expect.poll(yaw).toBe(-110);
  // a few seconds untouched: still turned; past the idle time, her eyes ease back to the track
  await page.clock.fastForward(3000);
  await page.waitForTimeout(300);
  expect(await yaw()).toBe(-110);
  await page.clock.fastForward(2500);
  await expect.poll(yaw, { timeout: 5000 }).toBeGreaterThan(-110);
  await expect.poll(yaw, { timeout: 5000 }).toBe(0);
  // the visor stays put over the view
  await expect(page.locator("#m-carrera-visor")).toBeVisible();
});

test("sounds: a tap, a change of screen, a training's result; the «Menú» switch cycles the styles", async ({
  page,
}) => {
  // the tests cannot hear: the page names its last cue on <html data-sfx="count:cue">
  const cue = async () =>
    ((await page.locator("html").getAttribute("data-sfx")) ?? "").split(":")[1];
  await startMobile(page);
  await page.click("#m-entrenar");
  await expect.poll(cue).toBe("nav");
  await page.click("#m-entrenar-risk-flight");
  await expect.poll(cue).toBe("tap");
  const cues = await watchCues(page);
  await page.dblclick("#m-entrenar-agility");
  await expect.poll(cue).toMatch(/^(success|boost|fail)$/);
  const result = await page.locator("html").getAttribute("data-sfx");
  // the result is not followed by the whoosh of going back to the menu
  await page.waitForTimeout(300);
  expect(await page.locator("html").getAttribute("data-sfx")).toBe(result);
  // nor when it ends by itself (critic b): only a tap whooshes, never a timer
  await expect(page.locator("#m-entrenar")).toBeVisible();
  await page.waitForTimeout(150);
  const played = await cues();
  expect(played.at(-1)).not.toBe("nav");
  expect(played.slice(played.findIndex((c) => /^(success|boost|fail)$/.test(c)))).not.toContain(
    "nav",
  );
  await settle(page);

  // «Menú» → «Ajustes»: every style is there and one tap picks any of them (owner 2026-11-18),
  // and the pick is remembered on reload
  await page.click("#m-menu");
  await page.click("#m-grupo-ajustes");
  const sw = page.locator("#m-sonido");
  await expect(sw).toHaveAttribute("data-value", "propulsor");
  for (const style of ["visor", "off", "hangar"]) {
    await page.click(`#m-sonido-${style}`);
    await expect(sw).toHaveAttribute("data-value", style);
    await expect(page.locator(`#m-sonido-${style}`)).toContainText(t(`ui.m.sound.${style}`));
  }
  await page.reload();
  await pastTitle(page);
  await page.click("#m-continuar");
  await settle(page);
  await page.click("#m-menu");
  await page.click("#m-grupo-ajustes");
  await expect(page.locator("#m-sonido")).toHaveAttribute("data-value", "hangar");

  // apagado plays nothing
  await page.click("#m-sonido-off");
  await expect(page.locator("#m-sonido")).toHaveAttribute("data-value", "off");
  const before = await page.locator("html").getAttribute("data-sfx");
  await page.click("#m-ajustes-hoja-cerrar");
  await page.click("#m-entrenar");
  await page.waitForTimeout(200);
  expect(await page.locator("html").getAttribute("data-sfx")).toBe(before);
});

test("difficulty: Normal by default, Exigente shows its chip and its harder ladder", async ({
  page,
}) => {
  await seedTestBoxes(page);
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "cernicala");
  await expect(page.locator("#m-dificultad-normal")).toHaveAttribute("aria-pressed", "true");
  await page.click("#m-dificultad-exigente");
  await expect(page.locator("#m-dificultad-exigente")).toHaveAttribute("aria-pressed", "true");
  await toHeirs(page);
  await pickParents(page, "cernicala");
  await page.click("#m-empezar");
  await passStartCard(page);
  await expect(page.locator("#m-exigente")).toHaveText(t("ui.m.difficulty.exigente"));
  // the first Exigente goal: Mirador, 5th or better (Normal asks 6th)
  await expect(page.locator("#m-meta")).toContainText(t("ui.m.goal.place", { place: 5 }));
  // the save carries the difficulty
  const save = await page.evaluate(() => localStorage.getItem("falconess.pruebas.partida") ?? "");
  expect(save).toContain('"difficulty":"exigente"');
});

test("Normal: no Exigente chip and no stat at the cap at the start", async ({ page }) => {
  await startMobile(page, "cernicala");
  await expect(page.locator("#m-exigente")).toHaveCount(0);
  await expect(page.locator("#m-stats [data-cap]")).toHaveCount(0);
});

test("inheritance: up to two of this browser's black boxes go into the new season", async ({
  page,
}) => {
  // boxes of other Falconess, two of them of the same one (ADR-0022 §5)
  const box = (id: string, owner: string, stat: string, stars: number) => ({
    id,
    rulesetVersion: "v3",
    falconessId: owner,
    grade: "B",
    factors: {
      stat: { stat, stars },
      aptitude: { kind: "position", key: "closer", letter: "A", stars: 2 },
      skills: [],
      frameAffinity: "koryu",
    },
    seed: "s",
    inputsHash: "h",
  });
  const boxes = [
    box("b1", "cernicala", "agility", 2),
    box("b2", "caracara", "stamina", 1),
    box("b3", "caracara", "technique", 1),
  ];
  await page.addInitScript((list) => {
    localStorage.setItem("falconess.juego.cajas", JSON.stringify(list));
  }, boxes);
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  const list = page.locator("#m-herencia button[data-box]");
  await expect(list).toHaveCount(3);
  await page.click('[data-box="b1"]');
  await page.click('[data-box="b2"]');
  // two at most
  await expect(page.locator('[data-box="b3"]')).toBeDisabled();
  await page.click('[data-box="b2"]');
  await expect(page.locator('[data-box="b3"]')).toBeEnabled();
  await page.click('[data-box="b3"]');
  await page.click("#m-empezar");
  // her prologue first (D2), then the inheritance card: what each box gave at the start
  await skipPrologue(page);
  const card = page.locator("#m-inspiracion");
  await expect(card).toHaveAttribute("data-kind", "start");
  await expect(card.locator("li[data-parent]")).toHaveCount(2);
  await expect(card.locator('li[data-parent="0"]')).toContainText(t("stat.agility"));
  await expect(card.locator('li[data-parent="0"]')).toContainText("+28");
  await page.click("#m-inspiracion-seguir");
  await expect(card).toHaveCount(0);
  await expect(page.locator("#m-semana")).toBeVisible();
  const save = await page.evaluate(() => localStorage.getItem("falconess.pruebas.partida") ?? "");
  expect(save).toContain('"id":"b1"');
  expect(save).toContain('"id":"b3"');
  expect(save).not.toContain('"id":"b2"');
});

test("export: the run in play, and every season this browser played", async ({ page }) => {
  await startMobile(page, "caracara");
  await page.click("#m-descansar");
  await settle(page);
  // «Menú» → «Partida» → «Exportar partida»: the save as a file or as text
  await page.click("#m-menu");
  await page.click("#m-grupo-partida");
  await page.click("#m-exportar-partida");
  const sheet = page.locator("#m-exportar[open]");
  await expect(sheet).toBeVisible();
  const text = await page.locator("#m-exportar-texto").inputValue();
  const save = JSON.parse(text);
  expect(save.schemaVersion).toBe(1);
  expect(save.inputs[0].falconessId).toBe("caracara");
  expect(save.inputs.length).toBeGreaterThan(1);
  const download = page.waitForEvent("download");
  await page.click("#m-exportar-descargar");
  expect((await download).suggestedFilename()).toMatch(/^falconess-caracara-s\d+-.+\.json$/);
  await page.click("#m-exportar-cerrar");

  // a new season: the old one stays in «Temporadas anteriores»
  await page.click("#m-menu");
  await page.click("#m-grupo-partida");
  await page.click("#m-nueva");
  await page.click("#m-nueva-si");
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await pickParents(page, "peregrina");
  await page.click("#m-empezar");
  await expect(page.locator("#m-semana")).toBeVisible();
  await skipPrologue(page);
  await passStartCard(page);
  await page.click("#m-menu");
  await page.click("#m-grupo-partida");
  await page.click("#m-temporadas");
  const rows = page.locator("#m-historial li[data-seed]");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toContainText(t("falconess.caracara"));
  await rows.nth(1).getByRole("button").click();
  await expect(page.locator("#m-exportar[open]")).toBeVisible();
  expect(await page.locator("#m-exportar-texto").inputValue()).toBe(text);
});

test("training scenes: Peregrina's art for the chosen training, cross-fading on change", async ({
  page,
}) => {
  await startMobile(page, "peregrina");
  await page.click("#m-entrenar");
  const stage = page.locator("#m-escena");
  await expect(stage).toHaveAttribute("data-scene", "chibi");
  await page.click("#m-entrenar-stamina");
  await expect(stage).toHaveAttribute("data-scene", "train:stamina");
  await page.click("#m-entrenar-agility");
  await expect(stage).toHaveAttribute("data-scene", "train:agility");
  // the chosen scene ends fully shown, the one before fully hidden
  await expect(stage.locator('img[data-kind="train:agility"]')).toHaveCSS("opacity", "1");
  await expect(stage.locator('img[data-kind="train:stamina"]')).toHaveCSS("opacity", "0");
  await page.click("#m-entrenar-technique");
  await expect(stage).toHaveAttribute("data-scene", "train:technique");
  await page.click("#m-entrenar-simulator");
  await expect(stage).toHaveAttribute("data-scene", "train:simulator");
});

/** Lines of the page that read as Spanish (common Spanish-only words or punctuation). */
async function spanishLines(page: Page): Promise<string[]> {
  // biome-ignore lint/performance/useDomNodeTextContent: the rendered text is the point: its lines (split below) and only what shows, which textContent would not give
  const text = await page.evaluate(() => document.body.innerText);
  return text
    .split("\n")
    .filter((l) =>
      /[¿¡ñ]|\b(de|del|la|los|las|que|para|con|una|semana|carrera|meta|entrenar|descansar|seguir)\b/i.test(
        l,
      ),
    );
}

test("language: the menu switches to English and a whole short season reads in English", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await seedTestBoxes(page);
  await page.goto("./");
  await pastTitle(page);
  await openMore(page);
  await page.click("#m-idioma-inicio");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("#m-idioma-inicio")).toHaveAttribute("data-lang", "en");
  expect(await spanishLines(page)).toEqual([]);
  await openSheet(page, "caracara");
  await toHeirs(page);
  await pickParents(page, "caracara");
  await page.click("#m-empezar");
  await passStartCard(page);
  const seen = new Set<string>();
  const look = async () => {
    for (const l of await spanishLines(page)) seen.add(l);
  };
  for (let i = 0; i < 80 && (await page.locator("#m-fin").count()) === 0; i++) {
    await look();
    const raceWeek = await raceWeekNow(page);
    await page.click("#m-descansar");
    await look();
    if (raceWeek) {
      await toPosition(page);
      await look();
      await page.click("#m-correr");
      await expect(page.locator("#m-carrera-vuelo")).toBeVisible();
      await look();
      await page.click("#m-saltar");
      await toResult(page);
      await look();
      await page.click("#m-carrera-seguir");
    }
    await look();
    await settle(page);
  }
  await expect(page.locator("#m-fin")).toBeVisible();
  await look();
  expect([...seen]).toEqual([]);
  // the menu's switch, and back to Spanish: the season's end in Spanish again
  await page.click("#m-fin-nueva");
  await openMore(page);
  await page.click("#m-idioma-inicio");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toBeVisible();
});

test("language: the switch in «Menú» keeps the run in play", async ({ page }) => {
  await startMobile(page, "peregrina");
  await page.click("#m-entrenar");
  await page.dblclick("#m-entrenar-agility");
  await settle(page);
  await page.click("#m-menu");
  await page.click("#m-grupo-ajustes");
  await page.click("#m-idioma-en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  // «Ajustes» comes back after the redraw (owner 2026-11-28), where «Español» is a value by its
  // own name: closed, nothing of the game is left in Spanish
  await expect(page.locator("#m-ajustes-hoja[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  expect(await week(page)).toBe(2);
  expect(await spanishLines(page)).toEqual([]);
  // kept for the next visit
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("screen transition: the emblem opens the race mode, then the scene, then the position", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await startMobile(page, "peregrina");
  // other screens change without it (owner 2026-11-12)
  await page.click("#m-entrenar");
  await expect(page.locator("#m-entrenar-agility")).toBeVisible();
  await expect(page.locator("#m-transicion")).toHaveCount(0);
  await page.click("#m-volver");
  while (!(await raceWeekNow(page))) {
    await page.click("#m-descansar");
    await settle(page);
  }
  await openPlan(page);
  await page.click("#m-correr");
  await page.click("#m-descansar");
  // what the rest did plays first, over the menu, before the race mode (owner 2026-11-13)
  const cover = page.locator("#m-transicion");
  await expect(page.locator('#m-efectos [data-fx^="sleep-"]')).toBeVisible();
  await expect(cover).toHaveCount(0);
  await page.click("#m-efectos");
  // then the race mode: the emblem
  await expect(cover).toBeVisible();
  // Kōryū's red first, its yellow line opening in the middle
  await expect(cover).toHaveCSS("background-color", "rgb(192, 57, 43)");
  // the scene before the race only once the transition ended, never under it
  await expect(page.locator("#m-capitulo")).toHaveCount(0);
  await expect(cover).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator("#m-capitulo")).toHaveAttribute("data-scene", "peregrina-debut");
  await skipScene(page);
  await toPosition(page);
  await page.click("#m-correr");
  // one transition into the race mode: none again before the race
  await expect(page.locator("#m-carrera-vuelo")).toBeVisible();
  await expect(cover).toHaveCount(0);
  // and the race's own music
  expect(await page.evaluate(() => document.documentElement.dataset.music)).toBe("race");
});

test("the title screen: the name, «Tocá para empezar», and a tap anywhere starts", async ({
  page,
}) => {
  await page.goto("./");
  const title = page.locator("#m-titulo");
  await expect(title).toBeVisible();
  await expect(title).toContainText("FALCONESS");
  await expect(title).toContainText(t("ui.m.title.tap"));
  await title.click({ position: { x: 40, y: 40 } });
  await expect(title).toHaveCount(0);
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toBeVisible();
  // once per visit: the test view and back, no title again
  await openMore(page);
  await page.click("#m-pruebas-inicio");
  await page.click("#inicio-juego");
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toBeVisible();
  await expect(title).toHaveCount(0);
});

test("music: the title theme from the title's tap, the menu theme in the season, off in «Menú»", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const plays: string[] = [];
    Reflect.set(window, "__plays", plays);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      plays.push(this.currentSrc || this.src);
      return play.call(this);
    };
  });
  const music = () => page.evaluate(() => document.documentElement.dataset.music);
  const plays = () => page.evaluate(() => (Reflect.get(window, "__plays") as string[]).length);
  await seedTestBoxes(page);
  await page.goto("./");
  await expect.poll(music).toBe("title");
  await pastTitle(page);
  expect(await plays()).toBeGreaterThan(0);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await pickParents(page, "peregrina");
  await page.click("#m-empezar");
  await expect.poll(music).toBe("menu");
  await skipPrologue(page);
  await passStartCard(page);
  // the switch, kept on reload
  await page.click("#m-menu");
  await page.click("#m-grupo-ajustes");
  await expect(page.locator("#m-musica")).toHaveAttribute("data-value", "on");
  await page.click("#m-musica-off");
  await expect(page.locator("#m-musica")).toHaveAttribute("data-value", "off");
  await expect(page.locator("#m-musica-off")).toContainText(t("ui.m.music.off"));
  await page.reload();
  await pastTitle(page);
  await page.click("#m-continuar");
  await page.click("#m-menu");
  await page.click("#m-grupo-ajustes");
  await expect(page.locator("#m-musica")).toHaveAttribute("data-value", "off");
});

test("story: Peregrina's prologue in the cinematic, skipped; «Historia» plays it again; the chat answers", async ({
  page,
}) => {
  await seedTestBoxes(page);
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await pickParents(page, "peregrina");
  await page.click("#m-empezar");
  const scene = page.locator("#m-capitulo");
  await expect(scene).toHaveAttribute("data-scene", "peregrina-prologue");
  await expect(scene).toHaveAttribute("data-style", "cine");
  await expect(scene).toContainText(t("story.peregrina-prologue.title"));
  // a tap completes the line, the next one moves on
  await page.waitForTimeout(1700);
  await page.click("#m-capitulo-seguir");
  await expect(scene).toContainText(t("story.peregrina-prologue.1"));
  await page.click("#m-capitulo-saltar");
  await expect(scene).toHaveCount(0);
  // skipped, it says nothing at all (owner 2026-11-18); the inheritance card follows it
  await expect(page.locator("#m-capitulo-aviso")).toHaveCount(0);
  await passStartCard(page);
  // «Historia» lists it and plays it again
  await page.click("#m-menu");
  await page.click("#m-historia-abrir");
  await page.click('#m-historia [data-scene="peregrina-prologue"] button');
  await expect(scene).toHaveAttribute("data-scene", "peregrina-prologue");
  await page.click("#m-capitulo-saltar");
  await expect(scene).toHaveCount(0);
  // the chat: a new topic, her answer bubble by bubble
  await page.click("#m-menu");
  await expect(page.locator("#m-chat-abrir")).toHaveAttribute("data-new", "true");
  await page.click("#m-chat-abrir");
  await page.click('[data-topic="peregrina-why-race"]');
  await expect(page.locator("#m-chat")).toContainText(t("chat.peregrina-why-race.3"), {
    timeout: 8000,
  });
  await expect(page.locator('[data-topic="peregrina-why-race"]')).toHaveAttribute(
    "data-read",
    "true",
  );
  await page.click("#m-chat-cerrar");
  await expect(page.locator("#m-chat")).toHaveCount(0);
});

test("the week's effects: a rest shows how she slept, and no dialog after them", async ({
  page,
}) => {
  await startMobile(page, "peregrina");
  await page.click("#m-descansar");
  // owner 2026-11-13: shown, not told — a stamp with chevrons, and «Lo que pasó» is gone
  const fx = page.locator("#m-efectos");
  await expect(fx).toBeVisible();
  await expect(fx.locator('[data-fx^="sleep-"]')).toHaveCount(1);
  // all of them at once (owner 2026-11-13), each in its own spot
  await page.waitForTimeout(700);
  const boxes = await fx.locator("[data-fx]").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { ...r.toJSON(), opacity: Number(getComputedStyle(el).opacity) };
    }),
  );
  for (const b of boxes) expect(b.opacity).toBeGreaterThan(0.5);
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1))
      expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(
        true,
      );
  await fx.click();
  await expect(fx).toHaveCount(0);
  await expect(page.locator("#m-entrenar")).toBeEnabled();
  await page.waitForTimeout(300);
  await expect(page.locator("#semana-dialogo")).toHaveCount(0);
  expect(await week(page)).toBe(2);
});

test("story order: a week's scene plays after that week's decision, without a transition", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await startMobile(page, "peregrina");
  // to week 16, where her chapter 2 is due (week 10 is her first race, to win)
  let k = 0;
  while ((await week(page)) < 16) {
    const raceWeek = await raceWeekNow(page);
    if (k++ % 2) await page.click("#m-descansar");
    else {
      await page.click("#m-entrenar");
      await page.dblclick(raceWeek ? "#m-entrenar-technique" : "#m-entrenar-agility");
    }
    if (raceWeek) {
      await toPosition(page);
      await page.click("#m-correr");
      await runRace(page);
    }
    await settle(page);
  }
  // the week starts without it (owner 2026-11-13)
  await page.waitForTimeout(1500);
  await expect(page.locator("#m-capitulo")).toHaveCount(0);
  // the decision, its effects, then the scene: no transition outside the race mode
  await page.click("#m-descansar");
  await expect(page.locator("#m-capitulo")).toHaveCount(0);
  await page.click("#m-efectos");
  await expect(page.locator("#m-capitulo")).toHaveAttribute("data-scene", "peregrina-tears");
  await expect(page.locator("#m-transicion")).toHaveCount(0);
  await skipScene(page);
  expect(await week(page)).toBe(17);
});

test("outing (ADR-0016): she picks the crew, its bond bar shows the sintonía mark", async ({
  page,
}) => {
  await startMobile(page, "peregrina");
  await page.click("#m-salida");
  const sheet = page.locator("#m-salida-cuadrilla[open]");
  await expect(sheet).toBeVisible();
  const rows = sheet.locator("li[data-crew]");
  expect(await rows.count()).toBeGreaterThan(0);
  const crew = (await rows.first().getAttribute("data-crew")) ?? "";
  await page.click(`#m-salida-con-${crew}`);
  await expect(sheet).toHaveCount(0);
  await settle(page);
  expect(await week(page)).toBe(2);
});

test("training result (owner 2026-11-13): the stats slide to the bottom, the crews' cards come in", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await startMobile(page, "cernicala");
  for (let w = 0; w < 12; w++) {
    await page.click("#m-entrenar");
    // a training with a crew shows its faces on the button
    const withCrew = page.locator('[id^="m-entrenar-"]:has(span[aria-hidden="true"] > span)');
    const ids = await withCrew.evaluateAll((els) =>
      els.map((e) => e.id).filter((id) => !id.includes("risk")),
    );
    if (ids.length === 0) {
      await page.click("#m-volver");
      await page.click("#m-descansar");
      await settle(page);
      continue;
    }
    const id = ids[0] ?? "";
    await page.click(`#${id}`);
    await expect(page.locator("#m-cuadrillas")).toBeVisible();
    const before = await page.locator("#m-stats").boundingBox();
    await page.click(`#${id}`);
    const cards = page.locator("#m-resultado-cuadrillas [data-crew]");
    await expect(cards.first()).toBeVisible();
    await page.waitForTimeout(700);
    const after = await page.locator("#m-stats").boundingBox();
    const view = page.viewportSize();
    expect(after && before && after.y > before.y + 60).toBe(true);
    // nothing of the result leaves the screen
    for (const sel of ["#m-resultado", "#m-resultado-cuadrillas", "#m-stats"]) {
      const b = await page.locator(sel).boundingBox();
      expect(b && view && b.x >= 0 && b.x + b.width <= view.width + 1).toBe(true);
      expect(b && view && b.y + b.height <= view.height + 1).toBe(true);
    }
    return;
  }
  throw new Error("no crew in twelve weeks");
});

test("wide screen (owner 2026-11-13): the game's column with the panel beside it, and its tabs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startMobile(page, "peregrina");
  const panel = page.locator("#m-panel");
  await expect(panel).toBeVisible();
  // the panel is the menu here: the game's own «Menú» button hides
  await expect(page.locator("#m-menu")).toBeHidden();
  const col = await page.locator("#m-semana").boundingBox();
  expect(col && col.x < 700).toBe(true);
  for (const tab of ["log", "goals", "crews", "guide", "menu"]) {
    await page.click(`#m-panel-${tab}`);
    await expect(page.locator(`#m-panel-${tab}`)).toHaveAttribute("aria-pressed", "true");
  }
  await page.click("#m-panel-goals");
  await expect(page.locator("#m-metas [data-turn]")).toHaveCount(5);
  // a training plays inside the column; the log gets its week
  await page.click("#m-entrenar");
  await page.dblclick("#m-entrenar-agility");
  await settle(page);
  await page.click("#m-panel-log");
  await expect(page.locator('#m-registro [data-turn="1"]')).toBeVisible();
  // narrow again: the phone's layout, the panel gone, the menu back
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel).toHaveCount(0);
  await expect(page.locator("#m-menu")).toBeVisible();
  expect(await week(page)).toBe(2);
});

test("the week menu's rail: the guide, goals, crews and log open as sheets, one tap each", async ({
  page,
}) => {
  await startMobile(page, "peregrina");
  // the guide keeps its dot until it has been opened (owner 2026-11-18: a dot, not the «NUEVO» tag)
  await expect(page.locator("#m-leer-guide")).toHaveAttribute("data-new", "true");
  await page.click("#m-leer-crews");
  await expect(page.locator("#m-panel-hoja[open] #m-cuadrillas-panel")).toBeVisible();
  await page.click("#m-panel-hoja-cerrar");
  await page.click("#m-leer-guide");
  await expect(page.locator("#m-guia li")).toHaveCount(7);
  await page.click("#m-guia-ok");
  await expect(page.locator("#m-panel-hoja[open]")).toHaveCount(0);
  await expect(page.locator("#m-leer-guide")).toHaveAttribute("data-new", "false");
  // «Menú» holds none of the four any more
  await page.click("#m-menu");
  for (const tab of ["guide", "goals", "crews", "log"])
    await expect(page.locator(`#m-panel-abrir-${tab}`)).toHaveCount(0);
});

test("Ritmo in the menu: Normal, Rápido, Directo, kept after a reload (owner 2026-11-14)", async ({
  page,
}) => {
  await startMobile(page, "cernicala");
  await page.click("#m-menu");
  await page.click("#m-grupo-ajustes");
  const pace = page.locator("#m-ritmo");
  await expect(pace).toHaveAttribute("data-value", "normal");
  for (const p of ["normal", "fast", "direct"])
    await expect(page.locator(`#m-ritmo-${p}`)).toContainText(t(`ui.m.pace.${p}`));
  await page.click("#m-ritmo-fast");
  await expect(pace).toHaveAttribute("data-value", "fast");
  await page.click("#m-ritmo-direct");
  await expect(pace).toHaveAttribute("data-value", "direct");
  await page.reload();
  await pastTitle(page);
  await page.click("#m-continuar");
  await page.click("#m-menu");
  await page.click("#m-grupo-ajustes");
  await expect(page.locator("#m-ritmo")).toHaveAttribute("data-value", "direct");
  await page.click("#m-ritmo-normal");
  await expect(page.locator("#m-ritmo")).toHaveAttribute("data-value", "normal");
});

test("Directo: no transition, the race opens on its result and «Ver otra vez» plays it", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => localStorage.setItem("falconess.juego.ritmo", "direct"));
  await startMobile(page, "peregrina");
  let k = 0;
  while ((await week(page)) < 10) {
    if (k++ % 2) await page.click("#m-descansar");
    else {
      await page.click("#m-entrenar");
      await page.dblclick("#m-entrenar-agility");
    }
    await settle(page);
  }
  await openPlan(page);
  await page.click("#m-correr");
  await page.click("#m-descansar");
  await toPosition(page);
  await page.click("#m-correr");
  await toResult(page);
  await expect(page.locator("#m-carrera-vuelo")).toHaveCount(0);
  await page.click("#m-ver-otra-vez");
  await expect(page.locator("#m-carrera-vuelo")).toBeVisible();
});

test("a scene seen in an earlier season is passed by, saying nothing; «Historia» watches it (owner 2026-11-18)", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("falconess.juego.historia"))
      localStorage.setItem(
        "falconess.juego.historia",
        JSON.stringify({ runs: {}, ever: ["peregrina-prologue"] }),
      );
  });
  await seedTestBoxes(page);
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await pickParents(page, "peregrina");
  await page.click("#m-empezar");
  // no prologue: the inheritance card at once
  await passStartCard(page);
  await expect(page.locator("#m-entrenar")).toBeVisible();
  await expect(page.locator("#m-capitulo")).toHaveCount(0);
  await expect(page.locator("#m-capitulo-aviso")).toHaveCount(0);
  // the only way to it: «Historia», which has it
  await page.click("#m-menu");
  await page.click("#m-historia-abrir");
  await page.click('#m-historia [data-scene="peregrina-prologue"] button');
  await expect(page.locator("#m-capitulo")).toHaveAttribute("data-scene", "peregrina-prologue");
});

test("Rápido: a first scene passes by itself as a digest; «Historia» plays it whole", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("falconess.juego.ritmo", "fast"));
  await seedTestBoxes(page);
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await pickParents(page, "peregrina");
  await page.click("#m-empezar");
  const scene = page.locator("#m-capitulo");
  await expect(scene).toHaveAttribute("data-digest", "true");
  await expect(page.locator("#m-capitulo-resumen")).toBeVisible();
  // nobody taps: it ends on its own
  await expect(scene).toHaveCount(0, { timeout: 30_000 });
  await passStartCard(page);
  await page.click("#m-menu");
  await page.click("#m-historia-abrir");
  await page.locator("#m-historia li button").first().click();
  await expect(scene).toBeVisible();
  await expect(scene).not.toHaveAttribute("data-digest", "true");
});
