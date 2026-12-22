import { expect, type Page } from "@playwright/test";
import { t } from "./fixtures";
import { pastTitle, test } from "./mobile-helpers";

/**
 * The starter (ADR-0026 §8, etapa 3 paso 5): a new account picks one of the three on the season's
 * deck before the home shows, confirms it, and the account keeps her and her first copy. These
 * tests start without the starter the other specs get (`seedStarter`).
 */
test.use({ starter: null });

const ACCOUNT_KEY = "falconess.juego.cuenta";
const STARTERS = ["peregrina", "cernicala", "caracara"];
const WIDE = `*, *::before, *::after { font-family: "DejaVu Sans" !important; }`;

const account = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), ACCOUNT_KEY);

async function openSheetOf(page: Page, id: string): Promise<void> {
  const slice = page.locator(`#m-elegir-${id}`);
  if ((await slice.getAttribute("aria-pressed")) !== "true") await slice.click();
  await expect(slice).toHaveAttribute("aria-pressed", "true");
  await page.click("#m-ver");
  await expect(page.locator("#m-ficha")).toBeInViewport();
}

test("a new account picks her starter first, confirms it, and then sees the home", async ({
  page,
}) => {
  await page.goto("./#juego");
  await pastTitle(page);
  await expect(page.locator("#m-inicial")).toBeVisible();
  // no home yet: no tab bar and no strip
  await expect(page.locator("#m-pestanas")).toHaveCount(0);
  await expect(page.locator("#m-franja")).toHaveCount(0);
  const ids = await page
    .locator("#m-inicial [data-pick-row] button")
    .evaluateAll((bs) => bs.map((b) => b.id.replace("m-elegir-", "")));
  expect(ids).toEqual(STARTERS);
  await expect(page.locator("#m-inicial h1").first()).toHaveText(t("ui.m.starter.title"));

  await openSheetOf(page, "cernicala");
  await expect(page.locator("#m-ficha-unica")).toBeVisible();
  await page.click("#m-inicial-elegir");
  // the confirm says it cannot change, and nothing is kept until it is confirmed
  await expect(page.locator("#m-inicial-aviso")).toHaveText(
    t("ui.m.starter.confirm.line", { name: "Cernícala" }),
  );
  expect((await account(page))?.starter).toBeUndefined();
  await page.click("#m-inicial-confirmar");

  await expect(page.locator("#m-inicial")).toHaveCount(0);
  await expect(page.locator("#m-pestanas")).toBeVisible();
  const kept = await account(page);
  expect(kept.starter).toBe("cernicala");
  expect(kept.owned).toEqual({ cernicala: 1 });

  // once chosen, never again
  await page.reload();
  await pastTitle(page);
  await expect(page.locator("#m-pestanas")).toBeVisible();
  await expect(page.locator("#m-inicial")).toHaveCount(0);
});

test("«Mirar a las otras» and «Volver» go back without choosing", async ({ page }) => {
  await page.goto("./#juego");
  await pastTitle(page);
  await openSheetOf(page, "caracara");
  await page.click("#m-inicial-elegir");
  await page.click("#m-inicial-otra");
  await expect(page.locator("#m-inicial-confirmar")).toHaveCount(0);
  await expect(page.locator("#m-inicial-elegir")).toBeVisible();
  await page.click("#m-ficha-volver");
  await expect(page.locator("#m-ver")).toBeInViewport();
  await openSheetOf(page, "peregrina");
  await expect(page.locator("#m-inicial-elegir")).toContainText(
    t("ui.m.starter.choose", { name: "Peregrina" }),
  );
  expect((await account(page))?.starter).toBeUndefined();
});

for (const [w, h, font] of [
  [360, 640, "fallback"],
  [360, 640, "wide"],
  [390, 844, "wide"],
] as const)
  test(`${w}×${h}, ${font} font: the confirm fits on her sheet`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./#juego");
    if (font === "wide") await page.addStyleTag({ content: WIDE });
    await pastTitle(page);
    await openSheetOf(page, "peregrina");
    await page.click("#m-inicial-elegir");
    for (const id of ["#m-inicial-aviso", "#m-inicial-confirmar", "#m-inicial-otra"])
      await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
    // the confirm does not cover her unique skill
    const unique = await page.locator("#m-ficha-unica").boundingBox();
    const note = await page.locator("#m-inicial-aviso").boundingBox();
    expect(unique && note && unique.y + unique.height <= note.y + 1).toBe(true);
  });

test("chosen in another tab meanwhile: this one goes on with her, not with a dead button", async ({
  page,
}) => {
  await page.goto("./#juego");
  await pastTitle(page);
  await openSheetOf(page, "cernicala");
  await page.click("#m-inicial-elegir");
  await page.evaluate(([key, a]) => localStorage.setItem(key as string, JSON.stringify(a)), [
    ACCOUNT_KEY,
    {
      v: 1,
      feathers: 0,
      credited: [],
      firstGrade: [],
      starter: "caracara",
      owned: { caracara: 1 },
    },
  ] as const);
  await page.click("#m-inicial-confirmar");
  await expect(page.locator("#m-inicial")).toHaveCount(0);
  await expect(page.locator("#m-pestanas")).toBeVisible();
  const kept = await account(page);
  expect(kept.starter).toBe("caracara");
  expect(kept.owned).toEqual({ caracara: 1 });
});
