import AxeBuilder from "@axe-core/playwright";
import { expect } from "./fixtures";
import { continueRun, settle, skipScene, test } from "./mobile-helpers";

/**
 * ADR-0045: the optional races. A v5 season of Peregrina that carries the `optionalRaces` mark, at
 * week 14: it offers Circuito, Escalera and Travesía. Written with the sim's reference player on
 * 2026-12-25 (seed `offers-1`).
 */
const SAVE = {
  schemaVersion: 1,
  rulesetVersion: "v5",
  seed: "offers-1",
  inputs: [
    {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
      repertoire: true,
      bondByPosition: true,
      optionalRaces: true,
    },
    { kind: "train:agility" },
    { kind: "train:stamina" },
    { kind: "train:agility" },
    { kind: "train:simulator" },
    { kind: "train:agility" },
    { kind: "rest" },
    { kind: "train:agility" },
    { kind: "train:agility" },
    { kind: "train:simulator" },
    { kind: "train:stamina", position: "closer" },
    { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId: "clean-start-v5" }] },
    { kind: "train:simulator" },
    { kind: "train:technique" },
    { kind: "rest" },
  ],
};

async function openOffers(page: import("@playwright/test").Page, save = SAVE): Promise<void> {
  await page.addInitScript((text) => {
    if (localStorage.getItem("falconess.pruebas.partida") === null)
      localStorage.setItem("falconess.pruebas.partida", text);
  }, JSON.stringify(save));
  await page.goto("./");
  await continueRun(page);
  for (let i = 0; i < 4 && (await skipScene(page)); i++) await settle(page);
  await settle(page);
}

test("an optional race: chosen from the week's three, run and paid", async ({ page }) => {
  await openOffers(page);
  await page.click("#m-carreras-abrir");
  const offers = page.locator("button[data-offer]");
  await expect(offers).toHaveCount(3);
  // a season saved before the rivals' techniques is not promised one (ADR-0055)
  await expect(page.locator("#m-carreras-pista")).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page }).include("#m-carreras").analyze();
  expect(violations).toEqual([]);
  // owner 2026-12-30: every race says how hard it is before she enters it
  await expect(offers.locator("[data-difficulty]")).toHaveCount(3);
  await page.click("#m-carrera-steps");
  await expect(page.locator("#m-posicion")).toBeVisible();
  await page.click("#m-pronostico");
  const sheet = page.locator("#m-pronostico-dialogo[open]");
  await expect(sheet.locator("#m-pronostico-stats [data-mark]")).toHaveCount(5);
  await expect(sheet.locator("#m-pronostico-distancia [data-mark]")).toHaveCount(1);
  await expect(sheet.locator("#m-pronostico-puesto")).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).include("#m-pronostico-dialogo").analyze()).violations,
  ).toEqual([]);
  await page.click("#m-pronostico-cerrar");
  await expect(sheet).toHaveCount(0);
  // «Volver» goes to the list first, then to the week
  await page.click("#m-volver");
  await expect(offers).toHaveCount(3);
  await page.click("#m-volver");
  await expect(page.locator("#m-carreras-abrir")).toBeVisible();
  // the back gesture does the same
  await page.click("#m-carreras-abrir");
  await page.click("#m-carrera-steps");
  await page.goBack();
  await expect(offers).toHaveCount(3);
  await page.click("#m-carrera-steps");
  await page.click("#m-correr");
  await page.click("#m-saltar");
  await expect(page.locator("#m-resultado")).toBeVisible();
  await expect(page.locator("#m-resultado-premio")).toHaveText(
    /^\+\d+ puntos de habilidad, \+\d+ [^,]+, \+\d+ [^,]+$/,
  );
  await page.click("#m-carrera-seguir");
  await settle(page);
  const saved = await page.evaluate(() => localStorage.getItem("falconess.pruebas.partida"));
  // one input more: the week was spent once
  expect(JSON.parse(saved ?? "{}").inputs).toEqual([
    ...SAVE.inputs,
    { kind: "race:optional", courseId: "steps" },
  ]);
});

test("a season without the mark never shows them", async ({ page }) => {
  const [start, ...rest] = SAVE.inputs;
  const { optionalRaces: _, ...plain } = start as Record<string, unknown>;
  await openOffers(page, { ...SAVE, inputs: [plain, ...rest] } as typeof SAVE);
  await expect(page.locator("#m-entrenar")).toBeVisible();
  await expect(page.locator("#m-carreras-abrir")).toHaveCount(0);
});

/** The CI's fallback font is wider than a dev container's (`mobile-pick.spec.ts`). */
const WIDE = `*, *::before, *::after { font-family: "DejaVu Sans" !important; }`;

for (const [w, h, wide] of [
  [360, 640, false],
  [360, 640, true],
  [390, 844, true],
] as const)
  test(`${w}×${h}, ${wide ? "wide" : "fallback"} font: the button, the list and the card fit`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    await openOffers(page);
    if (wide) await page.addStyleTag({ content: WIDE });
    /** What of `selector` shows cut or outside the screen's sides. */
    const cut = (selector: string) =>
      page.locator(selector).evaluateAll((els) =>
        els
          .filter((e) => {
            const r = e.getBoundingClientRect();
            const over = e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1;
            return over || r.left < -1 || r.right > window.innerWidth + 1;
          })
          .map((e) => e.id || e.textContent),
      );
    expect(await cut("#m-carreras-abrir, #m-descansar")).toEqual([]);
    await page.click("#m-carreras-abrir");
    expect(await cut("button[data-offer], button[data-offer] *:not(svg, svg *)")).toEqual([]);
    await page.click("#m-carrera-circuit");
    await expect(page.locator("#m-correr")).toBeInViewport();
    expect(await cut("#m-correr, #m-posicion button, #m-pronostico")).toEqual([]);
    await page.click("#m-pronostico");
    await expect(page.locator("#m-pronostico-cerrar")).toBeInViewport();
    expect(await cut("#m-pronostico-dialogo, #m-pronostico-dialogo .visually-hidden ~ *")).toEqual(
      [],
    );
  });
