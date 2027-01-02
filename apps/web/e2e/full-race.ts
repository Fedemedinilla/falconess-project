import type { Page } from "@playwright/test";
import { expect } from "./fixtures";

/**
 * The full-screen race's controls leave by themselves 4 s after the last touch while it runs
 * (`CONTROLS_MS`, `src/race/full/FullRace.tsx`), and a slow machine may take longer than that from
 * one step of a test to the next. A test that touches them in a race that runs goes through here.
 */
const isOpen = async (page: Page) =>
  (await page.locator("#c7-controles").getAttribute("data-open")) === "true";

/** Stops a race that runs, with the button that is there, and leaves the controls open. */
export const stopRace = async (page: Page) => {
  const race = page.locator("#c7-vuelo");
  await expect(async () => {
    if ((await race.getAttribute("data-playing")) === "false") return;
    await page.click((await isOpen(page)) ? "#c7-reproducir" : "#c7-pausa", { timeout: 5000 });
  }).toPass();
  await expect(race).toHaveAttribute("data-playing", "false");
};

/** A sheet of the controls, opening them if they left. */
export const openSheet = async (page: Page, sheet: string, open: (page: Page) => Promise<void>) => {
  const tab = page.locator(`#c7-hoja-${sheet}`);
  await expect(async () => {
    if (!(await isOpen(page))) await open(page);
    await tab.click({ timeout: 5000 });
  }).toPass();
  await expect(tab).toHaveAttribute("aria-selected", "true");
};
