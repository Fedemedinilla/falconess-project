import { expect } from "@playwright/test";
import { t } from "./fixtures";
import { pastTitle, seedTestBoxes, TEST_BOXES, test, testParentIds } from "./mobile-helpers";

/**
 * The kin rule on the character select (ADR-0022 §5, owner 2026-12-02/03): no box of the Falconess
 * that runs, and no two boxes of the same Falconess; each box that may not go says why. The boxes
 * read at a glance: one colored row per factor with its stars. With the six test boxes.
 */
const box = (id: string) => `#m-herencia [data-box="${id}"]`;
const idsOf = (falconessId: string) =>
  TEST_BOXES.filter((b) => b.falconessId === falconessId).map((b) => b.id);

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedTestBoxes(page);
  await page.goto("./");
  await pastTitle(page);
});

test("her own boxes and a second box of one Falconess cannot be parents, and say why", async ({
  page,
}) => {
  await page.click("#m-elegir-peregrina");
  for (const id of idsOf("peregrina")) {
    await expect(page.locator(box(id))).toBeDisabled();
    await expect(page.locator(box(id))).toHaveAttribute("data-kin", "self");
    await expect(page.locator(box(id))).toContainText(
      t("ui.m.box.kin.self", { name: t("falconess.peregrina") }),
    );
  }
  const [cern1, cern2] = idsOf("cernicala");
  if (!cern1 || !cern2) throw new Error("no test boxes of Cernícala");
  await page.click(box(cern1));
  await expect(page.locator(box(cern1))).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(box(cern2))).toBeDisabled();
  await expect(page.locator(box(cern2))).toHaveAttribute("data-kin", "twin");
  // a box of the third one is still free, and with it the season starts with both
  const [cara] = idsOf("caracara");
  if (!cara) throw new Error("no test box of Caracara");
  await page.click(box(cara));
  await page.click("#m-empezar");
  await expect(page.locator("#m-capitulo, #m-entrenar").first()).toBeVisible();
  const run = await page.evaluate(() => localStorage.getItem("falconess.pruebas.partida"));
  const start = JSON.parse(run ?? "{}").inputs?.[0];
  expect(start.parents.map((p: { id: string }) => p.id).sort()).toEqual([cern1, cara].sort());
});

test("picking the Falconess of a chosen box takes it off and says so", async ({ page }) => {
  await page.click("#m-elegir-peregrina");
  const [a, b] = testParentIds("peregrina");
  if (!a || !b) throw new Error("no parents");
  await page.click(box(a));
  await page.click(box(b));
  await page.click("#m-elegir-cernicala");
  await expect(page.locator("#m-herencia-aviso")).toHaveText(
    t("ui.m.box.kin.dropped", { name: t("falconess.cernicala") }),
  );
  await expect(page.locator(box(a))).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(box(a))).toHaveAttribute("data-kin", "self");
  await expect(page.locator(box(b))).toHaveAttribute("aria-pressed", "true");
});

test("a box reads at a glance: a blue stat row and a pink aptitude row, with three stars", async ({
  page,
}) => {
  const first = page.locator(box(TEST_BOXES[0]?.id ?? ""));
  const stat = first.locator('[data-factor="stat"]');
  await expect(stat).toContainText(t("stat.agility"));
  await expect(stat.locator("[data-stars]")).toHaveAttribute("data-stars", "3");
  await expect(first.locator('[data-factor="aptitude"]').first()).toBeVisible();
  const colors = await first.evaluate((el) => {
    const bg = (k: string) =>
      getComputedStyle(el.querySelector(`[data-factor="${k}"]`) as Element).backgroundColor;
    return { stat: bg("stat"), aptitude: bg("aptitude") };
  });
  expect(colors.stat).toBe("rgb(225, 236, 253)");
  expect(colors.aptitude).toBe("rgb(253, 227, 239)");
});
