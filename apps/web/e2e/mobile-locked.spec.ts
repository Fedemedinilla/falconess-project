import { expect, type Page } from "@playwright/test";
import { t } from "./fixtures";
import { pastTitle, test } from "./mobile-helpers";

/**
 * A season only with one she owns (etapa 3, paso 8; owner 2026-12-21): the others stay on the
 * deck, grey, and their sheet says they come with the gacha instead of «Empezar temporada».
 */
test.use({ starter: null });

const ACCOUNT_KEY = "falconess.juego.cuenta";

/** Her sheet: her slice opened first unless it is already (a tap on the open one opens it). */
async function openSheetOf(page: Page, id: string): Promise<void> {
  const slice = page.locator(`#m-elegir-${id}`);
  if ((await slice.getAttribute("aria-pressed")) !== "true") await slice.click();
  await expect(slice).toHaveAttribute("aria-pressed", "true");
  await page.click("#m-ver");
  await expect(page.locator("#m-ficha")).toBeInViewport();
}

async function openWith(page: Page, owned: Record<string, number>, starter: string): Promise<void> {
  await page.addInitScript(
    ({ key, owned, starter }) => {
      if (sessionStorage.getItem("e2e.locked") !== null) return;
      sessionStorage.setItem("e2e.locked", "1");
      localStorage.setItem(
        key,
        JSON.stringify({ v: 1, feathers: 0, credited: [], firstGrade: [], starter, owned }),
      );
    },
    { key: ACCOUNT_KEY, owned, starter },
  );
  await page.goto("./#juego");
  await pastTitle(page);
}

test("a new account: the five on the deck, hers in color and open, the others grey", async ({
  page,
}) => {
  await openWith(page, { cernicala: 1 }, "cernicala");
  const slices = page.locator("[data-pick-row] button[id^='m-elegir-']");
  await expect(slices).toHaveCount(5);
  // the deck opens on hers, not on the first of the roster
  await expect(page.locator("#m-elegir-cernicala")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#m-elegir-cernicala")).not.toHaveAttribute("data-locked");
  for (const id of ["peregrina", "caracara", "alcotana", "eleonora"])
    await expect(page.locator(`#m-elegir-${id}`)).toHaveAttribute("data-locked", "true");
});

test("the sheet of one not hers says she comes with the gacha, and starts nothing", async ({
  page,
}) => {
  await openWith(page, { cernicala: 1 }, "cernicala");
  await openSheetOf(page, "alcotana");
  await expect(page.locator("#m-ficha-bloqueada")).toBeDisabled();
  await expect(page.locator("#m-ficha-bloqueada")).toContainText(t("ui.m.pick.locked"));
  await expect(page.locator("#m-ficha-empezar")).toHaveCount(0);
  await expect(page.locator("#m-dificultad")).toHaveCount(0);
  // hers still starts
  await page.click("#m-ficha-volver");
  await openSheetOf(page, "cernicala");
  await expect(page.locator("#m-ficha-empezar")).toBeEnabled();
});

test("once the gacha gives her, her season opens", async ({ page }) => {
  await openWith(page, { cernicala: 1, alcotana: 1 }, "cernicala");
  await expect(page.locator("#m-elegir-alcotana")).not.toHaveAttribute("data-locked");
  await openSheetOf(page, "alcotana");
  await expect(page.locator("#m-ficha-empezar")).toBeEnabled();
  await expect(page.locator("#m-ficha-bloqueada")).toHaveCount(0);
});
