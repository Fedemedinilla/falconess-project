import AxeBuilder from "@axe-core/playwright";
import { expect, t } from "./fixtures";
import { continueRun, settle, skipScene, test } from "./mobile-helpers";

/**
 * ADR-0055: what a season started since the rivals' techniques and the wide repertoire shows. A v5
 * season of Peregrina with both marks, at week 17: seven skills, two of them from rivals, and a race
 * that week whose rival teaches «corner-carver», outside her repertoire. Written with the sim's
 * reference player on 2026-12-29 (seed `wide-9`).
 */
const SAVE = {
  schemaVersion: 1,
  rulesetVersion: "v5",
  seed: "wide-9",
  inputs: [
    {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
      repertoire: true,
      bondByPosition: true,
      optionalRaces: true,
      leanStats: true,
      companions: ["koryu", "altair"],
      shortEvents: true,
      rivalHints: true,
      wideRepertoire: true,
    },
    { kind: "train:agility" },
    { kind: "train:stamina" },
    { kind: "race:optional", courseId: "overlook", position: "closer" },
    { kind: "race:optional", courseId: "overlook", position: "closer" },
    { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId: "closer-breath" }] },
    { kind: "rest" },
    { kind: "race:optional", courseId: "steps", position: "closer" },
    { kind: "race:optional", courseId: "overlook", position: "closer" },
    { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId: "closer-kick" }] },
    { kind: "train:simulator" },
    { kind: "train:stamina" },
    { kind: "event:choose", option: 0 },
    { kind: "rest", position: "closer" },
    { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId: "curve-breath" }] },
    { kind: "race:optional", courseId: "sprint", position: "closer" },
    { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId: "clean-start-v5" }] },
    { kind: "train:simulator" },
    { kind: "train:agility" },
    { kind: "race:optional", courseId: "sprint", position: "closer" },
    { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId: "lead-breath" }] },
    { kind: "rest" },
    { kind: "race:optional", courseId: "steps", position: "closer" },
  ],
};

async function open(page: import("@playwright/test").Page, save: object = SAVE): Promise<void> {
  await page.addInitScript((text) => {
    if (localStorage.getItem("falconess.pruebas.partida") === null)
      localStorage.setItem("falconess.pruebas.partida", text);
  }, JSON.stringify(save));
  await page.goto("./");
  await continueRun(page);
  // both saves end on an optional race, which plays again when the season is opened; a goal's scene
  // this browser has not seen may come before its result
  await page.click("#m-saltar");
  const next = page.locator("#m-carrera-seguir");
  await expect(next.or(page.locator("#m-capitulo")).first()).toBeVisible();
  for (let i = 0; i < 4 && (await skipScene(page)); i++) await page.waitForTimeout(100);
  await next.click();
  await settle(page);
  for (let i = 0; i < 4 && (await skipScene(page)); i++) await settle(page);
  await settle(page);
}

test("a rival's hint: said after the race, and on sale apart from the boxes'", async ({ page }) => {
  await open(page);
  await page.click("#m-carreras-abrir");
  await expect(page.locator("#m-carreras-pista")).toHaveText(t("ui.m.offers.rival", { n: 3 }));
  await page.click("#m-carrera-sprint");
  await page.click("#m-correr");
  await page.click("#m-saltar");
  const skill = t("skill.corner-carver");
  await expect(page.locator("#m-resultado-pista")).toHaveText(t("ui.m.offers.taught", { skill }));
  await page.click("#m-carrera-seguir");
  await settle(page);
  for (let i = 0; i < 4 && (await skipScene(page)); i++) await settle(page);
  await page.click("#m-taller");
  const rivals = page.locator("#m-taller-rivales");
  await expect(rivals.locator("li:has(#m-habilidad-corner-carver)")).toContainText(
    t("ui.m.skills.hint", { pct: 10 }),
  );
  // no box brought anything this season
  await expect(page.locator("#m-taller-herencia")).toHaveCount(0);
  // seven skills: one past the sixth; the order counts before it is confirmed
  const wide = page.locator("#m-taller-amplio");
  await expect(wide).toHaveText(t("ui.m.skills.wide", { pct: 15, step: 15 }));
  await page.click("#m-habilidad-second-wind");
  await expect(wide).toHaveAttribute("data-bonus", "300");
  const { violations } = await new AxeBuilder({ page }).include("#m-taller-rivales").analyze();
  expect(violations).toEqual([]);
});

/** The season up to its first purchase, with `start` as given. */
const early = (start: unknown) => {
  const rest = SAVE.inputs.slice(1);
  return {
    ...SAVE,
    inputs: [
      start,
      ...rest.slice(
        0,
        rest.findIndex((i) => "ops" in i),
      ),
    ],
  };
};

test("with few skills the workshop says from which one it starts", async ({ page }) => {
  await open(page, early(SAVE.inputs[0]));
  await page.click("#m-taller");
  await expect(page.locator("#m-taller-amplio")).toHaveText(
    t("ui.m.skills.wide.none", { n: 7, step: 15 }),
  );
});

test("a season without the marks shows none of it", async ({ page }) => {
  const { rivalHints: _, wideRepertoire: __, ...plain } = SAVE.inputs[0] as Record<string, unknown>;
  await open(page, early(plain));
  await page.click("#m-taller");
  await expect(page.locator("#m-taller-sabe")).toBeVisible();
  await expect(page.locator("#m-taller-amplio, #m-taller-rivales")).toHaveCount(0);
});

/** The CI's fallback font is wider than a dev container's (`mobile-pick.spec.ts`). */
const WIDE = `*, *::before, *::after { font-family: "DejaVu Sans" !important; }`;

test("360×640, wide font: the workshop's note and the list fit", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page);
  await page.addStyleTag({ content: WIDE });
  const cut = (selector: string) =>
    page.locator(selector).evaluateAll((els) =>
      els
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return e.scrollWidth > e.clientWidth + 1 || r.left < -1 || r.right > innerWidth + 1;
        })
        .map((e) => e.id || e.textContent),
    );
  await page.click("#m-carreras-abrir");
  await expect(page.locator("#m-carreras-pista")).toBeVisible();
  expect(await cut("#m-carreras-pista")).toEqual([]);
  await page.click("#m-volver");
  await page.click("#m-taller");
  await expect(page.locator("#m-taller-amplio")).toBeVisible();
  expect(await cut("#m-taller-amplio, #m-taller-rivales, #m-taller-rivales *")).toEqual([]);
  await page.click("#m-volver");
  await page.click("#m-carreras-abrir");
  await page.click("#m-carrera-sprint");
  await page.click("#m-correr");
  await page.click("#m-saltar");
  await expect(page.locator("#m-resultado-pista")).toBeInViewport({ ratio: 1 });
  expect(await cut("#m-resultado, #m-resultado-pista")).toEqual([]);
});
