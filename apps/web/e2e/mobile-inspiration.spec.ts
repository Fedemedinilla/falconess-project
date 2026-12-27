import { expect } from "@playwright/test";
import {
  continueRun,
  openSheet,
  pastTitle,
  pickParents,
  seedRun,
  TEST_BOXES,
  test,
  toHeirs,
} from "./mobile-helpers";

/**
 * The inheritance card with grandparents (owner 2026-12-02, Eleonora's fourth season): two boxes
 * that each had parents give six rows at an inspiration week (ADR-0020, the parents, then their
 * own parents in order). On a phone with the browser's bars the card ran past the screen and
 * «Continuar» could not be reached, and the grandparents' rows read «Caja de ?».
 */
test.use({ hasTouch: true });

test("an inspiration from six boxes fits a short phone and names the grandparents", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 600 });
  await seedRun(page, "eleonora-w39-insp");
  await page.goto("./");
  await continueRun(page);
  await page.click("#m-descansar");
  await page.click("#m-efectos");
  const card = page.locator("#m-inspiracion");
  await expect(card).toHaveAttribute("data-kind", "inspiration");
  const rows = card.locator("li[data-parent]");
  await expect(rows).toHaveCount(6);
  // the parents, then each one's own parents: Eleonora ×5 and Peregrina, never «?»
  await expect(rows.nth(5)).toContainText("Peregrina");
  for (let i = 0; i < 6; i++) await expect(rows.nth(i)).not.toContainText("?");
  const go = page.locator("#m-inspiracion-seguir");
  await expect(go).toBeEnabled();
  await expect(go).toBeInViewport({ ratio: 1 });
  await go.click();
  await expect(card).toHaveCount(0);
});

test("the start's card shows what the grandparents gave too", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  // the test boxes, each with two parents of its own
  await page.addInitScript(
    (boxes) => localStorage.setItem("falconess.juego.cajas", JSON.stringify(boxes)),
    TEST_BOXES.map((b) => {
      const { factors } = b as unknown as { factors: object };
      return {
        ...b,
        ancestors: ["eleonora", "alcotana"].map((falconessId) => ({ falconessId, factors })),
      };
    }),
  );
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "caracara");
  await toHeirs(page);
  await pickParents(page, "caracara");
  await page.click("#m-empezar");
  const card = page.locator("#m-inspiracion");
  await expect(card).toHaveAttribute("data-kind", "start");
  const rows = card.locator("li[data-parent]");
  await expect(rows).toHaveCount(6);
  // with leaner stats the parents' ★★★ give 42 each (60 × 0.7); the grandparents', half
  for (let i = 0; i < 6; i++) await expect(rows.nth(i)).toContainText(i < 2 ? "+42" : "+21");
  await expect(rows.nth(2)).toContainText("Eleonora");
  await expect(rows.nth(5)).toContainText("Alcotana");
  const go = page.locator("#m-inspiracion-seguir");
  await expect(go).toBeEnabled();
  await expect(go).toBeInViewport({ ratio: 1 });
  // the list scrolls inside the card; the last row may end on a fraction of a pixel
  await rows.nth(5).scrollIntoViewIfNeeded();
  await expect(rows.nth(5)).toBeInViewport({ ratio: 0.95 });
  await go.click();
  await expect(card).toHaveCount(0);
});
