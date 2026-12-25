import { expect, t, test } from "./fixtures";
import { holdClock } from "./motion";

/**
 * F-7d (owner 2026-12-11): a skill of hers stops the flight replay a moment and shows its name,
 * ≈ 0,6 s for a white or gold, ≈ 1 s for her unique; the rivals glow without stopping it; with
 * «reducir movimiento» nothing freezes, the name still shows. Free race, sprint, seed `f7d-1`,
 * Peregrina with every stat at 900 in week 44 and three skills: she is in lane 8, «Salida limpia»
 * fires at the start (row 0) and her unique «Golpe en picada» at row 588; «Escapada final» does
 * not fire (she is not in its places), and the rivals' skills after the start fall between rows
 * 293 and 307. Measured with `skillMoments` on the v5 (the current ruleset since ADR-0033, on its
 * own sprint), with `pnpm sim:race -- --seed f7d-1 --course sprint --falconess peregrina
 * --skills clean-start,lead-kick,stoop-strike --stats 900 --turn 44 --json`.
 */

const UNIQUE_ROW = 588;

async function skillRace(page: import("@playwright/test").Page): Promise<void> {
  await page.clock.install();
  await page.goto("#carrera-libre");
  await page.click("#libre-cambiar");
  await page.selectOption("#libre-pista", "sprint");
  await page.fill("#libre-semilla", "f7d-1");
  await page.click('label[for="libre-stats-iguales"]');
  await page.fill("#libre-stats", "900");
  await page.fill("#libre-semana", "44");
  for (const id of ["clean-start", "lead-kick", "stoop-strike"])
    await page.click(`label[for="libre-habilidad-${id}"]`);
  await page.click("#libre-correr");
  await expect(page.locator("#libre-vuelo")).toBeVisible();
  await expect(page.locator("#libre-vuelo")).toHaveAttribute("data-focus", "7");
  await holdClock(page);
}

/** Seek to `row` and play; the clock stays held until the test runs it. */
async function playFrom(page: import("@playwright/test").Page, row: number): Promise<void> {
  await page.fill("#libre-tiempo", String(row));
  await expect(page.locator("#libre-vuelo")).toHaveAttribute("data-row", String(row));
  await page.click("#libre-reproducir");
}

/**
 * Runs the held clock in 50 ms steps until the replay stops on a skill (at most `ms`): her unique
 * is a dive, so the slow motion of her dive comes first. Returns the skill.
 */
async function runToStop(page: import("@playwright/test").Page, ms = 4000): Promise<string> {
  const flight = page.locator("#libre-vuelo");
  for (let t = 0; t < ms; t += 50) {
    await page.clock.runFor(50);
    const skill = await flight.getAttribute("data-skill-stop");
    if (skill) return skill;
  }
  return "";
}

/** How long (ms, in 50 ms steps) the replay stays stopped on a skill, from now. */
async function stopLength(page: import("@playwright/test").Page): Promise<number> {
  const flight = page.locator("#libre-vuelo");
  let t = 0;
  for (; t < 3000; t += 50) {
    if (!(await flight.getAttribute("data-skill-stop"))) break;
    await expect(flight).toHaveAttribute("data-row", String(UNIQUE_ROW));
    await page.clock.runFor(50);
  }
  return t;
}

const rowOf = async (page: import("@playwright/test").Page) =>
  Number(await page.locator("#libre-vuelo").getAttribute("data-row"));

test("her unique stops the replay ≈ 1 s with its name; a white one at the start ≈ 0,6 s", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await skillRace(page);
  const flight = page.locator("#libre-vuelo");

  // the start: «Salida limpia» (a white) stops it at row 0 for 0,6 s
  await page.click("#libre-reproducir");
  expect(await runToStop(page)).toBe("clean-start");
  await expect(flight).toHaveAttribute("data-banner", "skill");
  await expect(flight).toHaveAttribute("data-row", "0");
  let t0 = 0;
  for (; t0 < 3000 && (await flight.getAttribute("data-skill-stop")); t0 += 50)
    await page.clock.runFor(50);
  expect(t0).toBeGreaterThanOrEqual(500);
  expect(t0).toBeLessThanOrEqual(700);
  await page.clock.runFor(200);
  expect(await rowOf(page)).toBeGreaterThan(0);

  // her unique: the longer stop, ≈ 1 s, with the unique's banner
  await page.click("#libre-reproducir");
  await playFrom(page, UNIQUE_ROW - 14);
  expect(await runToStop(page)).toBe("stoop-strike");
  await expect(flight).toHaveAttribute("data-row", String(UNIQUE_ROW));
  await expect(flight).toHaveAttribute("data-banner", "skillUnique");
  await expect(flight).toHaveAttribute("data-skill", "stoop-strike");
  // ≈ 1 s (longer than a white's 0,6 s), then on again
  const ms = await stopLength(page);
  expect(ms).toBeGreaterThanOrEqual(900);
  expect(ms).toBeLessThanOrEqual(1100);
  await page.clock.runFor(200);
  expect(await rowOf(page)).toBeGreaterThan(UNIQUE_ROW);
});

test("the rivals' skills glow without stopping the replay", async ({ page }) => {
  test.setTimeout(90_000);
  await skillRace(page);
  const flight = page.locator("#libre-vuelo");
  await playFrom(page, 280);
  // 3 s at ×1 is 30 rows: through every rival skill of rows 293-307, none stops it
  for (let k = 0; k < 15; k++) {
    await page.clock.runFor(200);
    await expect(flight).toHaveAttribute("data-skill-stop", "");
  }
  const at = await rowOf(page);
  expect(at).toBeGreaterThanOrEqual(308);
  // 10 rows a second, not the engine's 15 (it would be past row 320)
  expect(at).toBeLessThanOrEqual(312);
});

test("«Ir a la meta» during a stop goes to the result", async ({ page }) => {
  test.setTimeout(90_000);
  await skillRace(page);
  const flight = page.locator("#libre-vuelo");
  await playFrom(page, UNIQUE_ROW - 14);
  expect(await runToStop(page)).toBe("stoop-strike");
  await page.click("#libre-meta");
  await expect(page.getByRole("table", { name: t("ui.race.result.title") })).toBeVisible();
  await expect(flight).toHaveAttribute("data-skill-stop", "");
});

test("with «reducir movimiento» her skills do not freeze the race, the name still shows", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await skillRace(page);
  const flight = page.locator("#libre-vuelo");
  await playFrom(page, UNIQUE_ROW - 14);
  expect(await runToStop(page, 1650)).toBe("");
  await expect(flight).toHaveAttribute("data-banner", "skillUnique");
  const at = await rowOf(page);
  expect(at).toBeGreaterThan(UNIQUE_ROW);
  await page.clock.runFor(600);
  expect(await rowOf(page)).toBeGreaterThan(at);
});
