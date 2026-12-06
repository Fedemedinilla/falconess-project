import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/**
 * The art is there before it shows (owner 2026-12-05): on the published page every image is a
 * file of its own, and the boxes' chibis came in late the first time the tab opened. The game
 * fetches and decodes every Falconess' art while the title screen shows, so no screen waits on it.
 */
const fetched = (page: Page, pattern: string) =>
  page.evaluate(
    (re) =>
      performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((n) => new RegExp(re).test(n)),
    pattern,
  );

test("every chibi and splash is fetched on the title screen, before any screen shows them", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.locator("#m-titulo")).toBeVisible();
  // still on the title: nothing shows a chibi or a splash yet
  await expect.poll(() => fetched(page, "-chibi[^/]*\\.webp").then((a) => a.length)).toBe(5);
  await expect.poll(() => fetched(page, "-splash[^/]*\\.webp").then((a) => a.length)).toBe(5);
  await expect(page.locator("#m-titulo")).toBeVisible();
});
