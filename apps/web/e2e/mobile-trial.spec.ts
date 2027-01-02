import type { Page } from "@playwright/test";
import { expect, t, test } from "./fixtures";

/**
 * The trial of the new race in the demo (owner 2026-12-31; ADR-0057, «El botón de prueba»): behind a
 * button that says it is a test, with the art that is still provisional. Here the race is the drawn
 * view, as on any phone without WebGL: the track of Pixi and the art are `pista.gm.spec.ts`'s.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

/** The trial's script, in the build and in the development server (`test:e2e:dev`). */
const TRIAL = /\/trial(-[^/]*\.js|\.tsx)/;

const scripts = (page: Page) => {
  const seen: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "script") seen.push(r.url());
  });
  return seen;
};

test("the title opens the new race as a test, and one goes back to the game", async ({ page }) => {
  const asked = scripts(page);
  await page.goto("./");
  const button = page.locator("#m-titulo-prueba");
  await expect(button).toHaveText(t("ui.m.title.trial"));
  // nothing of it comes down until it is asked for
  expect(asked.filter((url) => TRIAL.test(url))).toEqual([]);
  const before = await page.evaluate(() => ({ ...localStorage }));
  await button.click();

  const strip = page.locator("#prueba-carrera");
  await expect(strip).toContainText(t("ui.trial.race.note"));
  expect(asked.filter((url) => TRIAL.test(url))).toHaveLength(1);
  // the strip stays over the card, not on it
  const [note, race] = await Promise.all([
    strip.boundingBox(),
    page.locator("#c7-vuelo").boundingBox(),
  ]);
  expect(race?.y).toBeGreaterThanOrEqual((note?.y ?? 0) + (note?.height ?? 0) - 1);

  await page.click("#c7-vuelo-salida");
  await expect(strip).toBeHidden();
  await page.click("#c7-pausa");
  await page.click("#c7-saltar");
  await expect(page.locator("#m-resultado")).toHaveAttribute("data-place", "1");
  await expect(strip).toBeVisible();
  await page.click("#c7-seguir");
  await page.click("#c7-saltar-antes");
  await expect(page.locator("#m-resultado")).toHaveAttribute("data-place", "2");

  await page.click("#prueba-volver");
  await expect(page.locator("#m-titulo")).toBeVisible();
  // the game was not touched
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(before);
});

test("the two buttons of the title leave room for each other, also lying down", async ({
  page,
}) => {
  // the name grows as it comes in: at once at its size
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const size of [
    { width: 320, height: 568 },
    { width: 667, height: 375 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    await page.goto("./");
    const box = async (sel: string) => {
      const b = await page.locator(sel).boundingBox();
      if (!b) throw new Error(`no ${sel}`);
      return b;
    };
    const trial = await box("#m-titulo-prueba");
    const story = await box("#m-titulo-historia");
    const tap = await box("#m-titulo > span:last-child");
    const name = await box("#m-titulo > span:nth-child(3)");
    type Box = typeof trial;
    const apart = (a: Box, b: Box) =>
      a.y + a.height <= b.y ||
      b.y + b.height <= a.y ||
      a.x + a.width <= b.x ||
      b.x + b.width <= a.x;
    const all = { trial, story, tap, name };
    const touching = Object.entries(all).flatMap(([a, one], i) =>
      Object.entries(all)
        .slice(i + 1)
        .filter(([, other]) => !apart(one, other))
        .map(([b]) => `${size.width} × ${size.height}: ${a} and ${b}`),
    );
    expect(touching).toEqual([]);
    // the words are over the sky, also when nothing moves
    const top = await page.evaluate(
      ([x = 0, y = 0]) => document.elementFromPoint(x, y)?.textContent,
      [tap.x + tap.width / 2, tap.y + tap.height / 2],
    );
    expect(top).toBe(t("ui.m.title.tap"));
    expect(trial.x).toBeGreaterThanOrEqual(0);
    expect(trial.x + trial.width).toBeLessThanOrEqual(size.width);
  }
});

test("without its file the trial goes back to the game", async ({ page, errors }) => {
  await page.route(TRIAL, (route) => route.abort());
  await page.goto("./?prueba=carrera");
  await expect(page.locator("#m-titulo")).toBeVisible();
  // the browser says the file did not come, and that is all
  expect(errors.filter((e) => !/Failed to load resource.*\/trial/.test(e))).toEqual([]);
  errors.length = 0;
});

test("if the race breaks, the way back to the game stays", async ({ page, errors }) => {
  await page.addInitScript(() => {
    const parse = JSON.parse;
    JSON.parse = (text, reviver) => {
      if (String(text).includes("demo-sprint-7100")) throw new Error("the race is broken");
      return parse(text, reviver);
    };
  });
  await page.goto("./?prueba=carrera");
  await expect(page.getByRole("alert")).toContainText("the race is broken");
  await page.click("#prueba-volver");
  await expect(page.locator("#m-titulo")).toBeVisible();
  expect(errors.filter((e) => !/the race is broken/.test(e))).toEqual([]);
  errors.length = 0;
});
