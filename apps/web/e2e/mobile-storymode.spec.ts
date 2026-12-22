import { expect, type Page } from "@playwright/test";
import { t } from "./fixtures";
import { pastTitle, test } from "./mobile-helpers";

/**
 * «Modo Historia» (etapa 3, paso 8b; owner 2026-12-21): in «Historia», a chapter for each of the
 * five; one she owns opens every scene of her season, seen or not, to watch whole; one not hers
 * says she comes with the gacha. The tests' account owns the five (`seedStarter`).
 */
async function openStory(page: Page): Promise<void> {
  await page.goto("./#juego");
  await pastTitle(page);
  await page.click("#m-pestana-story");
  await expect(page.locator("#m-modo-historia")).toBeVisible();
}

test("a chapter for each of the five: Peregrina's opens, one with no scenes yet waits", async ({
  page,
}) => {
  await openStory(page);
  await expect(page.locator("#m-modo-historia [data-chapter]")).toHaveCount(5);
  await expect(page.locator("#m-capitulo-de-peregrina")).toBeEnabled();
  await expect(page.locator("#m-capitulo-de-peregrina")).toContainText(
    t("ui.m.story.mode.scenes", { n: 17 }),
  );
  await expect(page.locator("#m-capitulo-de-eleonora")).toBeDisabled();
  await expect(page.locator("#m-capitulo-de-eleonora")).toContainText(t("ui.m.story.mode.soon"));
});

test("her chapter brings every scene of her season, the unseen ones too, and plays one whole", async ({
  page,
}) => {
  await openStory(page);
  await page.click("#m-capitulo-de-peregrina");
  const rows = page.locator("#m-historia [data-scene]");
  await expect(rows).toHaveCount(17);
  await expect(rows.first()).toHaveAttribute("data-scene", "peregrina-prologue");
  // a scene the season never plays (ADR-0019) is here, never seen in this browser
  await expect(page.locator('#m-historia [data-scene="peregrina-long-won"]')).toBeVisible();
  await page.locator('#m-historia [data-scene="peregrina-long"] button').click();
  await expect(page.locator("#m-historia")).toHaveCount(0);
  await expect(page.locator("#m-capitulo")).toHaveAttribute("data-scene", "peregrina-long");
  await page.click("#m-capitulo-saltar");
  await expect(page.locator("#m-capitulo")).toHaveCount(0);
  await expect(page.locator("#m-modo-historia")).toBeVisible();
  // and again
  await page.click("#m-capitulo-de-peregrina");
  await page.locator('#m-historia [data-scene="peregrina-prologue"] button').click();
  await expect(page.locator("#m-capitulo")).toHaveAttribute("data-scene", "peregrina-prologue");
});

test.describe("an account that does not own her", () => {
  test.use({ starter: null });
  test("her chapter says she comes with the gacha", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "falconess.juego.cuenta",
        JSON.stringify({
          v: 1,
          feathers: 0,
          credited: [],
          firstGrade: [],
          starter: "cernicala",
          owned: { cernicala: 1 },
        }),
      );
    });
    await openStory(page);
    await expect(page.locator("#m-capitulo-de-peregrina")).toBeDisabled();
    await expect(page.locator("#m-capitulo-de-peregrina")).toContainText(t("ui.m.pick.locked"));
  });
});
