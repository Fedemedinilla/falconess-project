import { expect, type Page } from "@playwright/test";
import { t } from "./fixtures";
import { pastTitle, test } from "./mobile-helpers";

/**
 * «Gacha» (etapa 3, paso 6; owner 2026-12-21): the launch banner even, its odds and spark before
 * pulling, a pull paid from the feathers and drawn from the account's seed, and the spark bought.
 * The tests' account has its starter (`seedStarter`); `withAccount` adds feathers and a spark.
 */
test.use({ starter: null });

const ACCOUNT_KEY = "falconess.juego.cuenta";
const COST = 1800;
const POOL = "falconess-standard";
const WIDE = `*, *::before, *::after { font-family: "DejaVu Sans" !important; }`;

const account = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), ACCOUNT_KEY);

async function openGacha(page: Page, extra: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript(
    ({ key, extra }) => {
      // once per tab: a reload keeps what the pulls wrote
      if (sessionStorage.getItem("e2e.gacha") !== null) return;
      sessionStorage.setItem("e2e.gacha", "1");
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          feathers: 0,
          credited: [],
          firstGrade: [],
          starter: "peregrina",
          owned: { peregrina: 1 },
          ...extra,
        }),
      );
    },
    { key: ACCOUNT_KEY, extra },
  );
  await page.goto("./#juego");
  await pastTitle(page);
  await page.click("#m-pestana-gacha");
  await expect(page.locator("#m-gacha")).toBeVisible();
}

test("before pulling: the five at 20 %, the price, the spark and the half that carries", async ({
  page,
}) => {
  await openGacha(page);
  const odds = page.locator("#m-gacha-prob [data-odds]");
  expect(await odds.evaluateAll((ls) => ls.map((l) => l.getAttribute("data-odds")))).toEqual([
    "peregrina",
    "cernicala",
    "caracara",
    "alcotana",
    "eleonora",
  ]);
  for (const l of await odds.all())
    await expect(l).toContainText(t("ui.m.gacha.percent", { n: "20" }));
  await expect(page.locator('[data-odds="peregrina"]')).toContainText(
    t("ui.m.gacha.owned", { n: 1 }),
  );
  await expect(page.locator('[data-odds="eleonora"]')).toContainText(t("ui.m.gacha.notOwned"));
  await expect(page.locator("#m-gacha-chispa")).toContainText(
    t("ui.m.gacha.spark", { n: 0, max: 25 }),
  );
  await expect(page.locator("#m-gacha-pasan")).toHaveText(t("ui.m.gacha.spark.carry"));
  // no feathers: both pulls off, and how many are missing
  await expect(page.locator("#m-gacha-1")).toBeDisabled();
  await expect(page.locator("#m-gacha-10")).toBeDisabled();
  await expect(page.locator("#m-gacha-faltan")).toHaveText(t("ui.m.gacha.short", { n: "1800" }));
  await expect(page.locator("#m-gacha-canjear")).toHaveCount(0);
});

test("ten pulls pay 18 000 feathers, give ten copies and ten spark points, from a seed kept once", async ({
  page,
}) => {
  await openGacha(page, { feathers: COST * 11 });
  await expect(page.locator("#m-gacha-10")).toBeEnabled();
  await page.click("#m-gacha-10");
  const rows = page.locator("#m-gacha-resultado [data-gacha-result]");
  await expect(rows).toHaveCount(10);
  const after = await account(page);
  expect(after.feathers).toBe(COST);
  expect(after.pulls).toBe(10);
  expect(after.spark).toEqual({ pool: POOL, points: 10 });
  expect(typeof after.seed).toBe("string");
  const copies = Object.values(after.owned as Record<string, number>).reduce((a, b) => a + b, 0);
  expect(copies).toBe(11);
  // a Falconess the account did not have says «Nueva» once; Peregrina, hers already, never
  const got = await rows.evaluateAll((ls) =>
    ls.map((l) => [l.getAttribute("data-gacha-result"), l.textContent ?? ""] as const),
  );
  for (const [id, text] of got)
    if (id === "peregrina") expect(text).toContain(t("ui.m.gacha.copy"));
  await expect(page.locator("#m-franja")).toContainText(String(COST));
  await page.click("#m-gacha-seguir");
  await expect(page.locator("#m-gacha-chispa")).toContainText(
    t("ui.m.gacha.spark", { n: 10, max: 25 }),
  );
  // one more pull keeps the seed and counts on
  await page.click("#m-gacha-1");
  await expect(rows).toHaveCount(1);
  const last = await account(page);
  expect(last.seed).toBe(after.seed);
  expect(last.pulls).toBe(11);
  expect(last.feathers).toBe(0);
});

test("a full spark buys the Falconess she picks", async ({ page }) => {
  await openGacha(page, { spark: { pool: POOL, points: 25 } });
  await page.click("#m-gacha-canjear");
  await expect(page.locator("#m-chispa-elegir")).toBeVisible();
  await page.click("#m-chispa-volver");
  await page.click("#m-gacha-canjear");
  await page.click("#m-chispa-eleonora");
  await expect(page.locator('#m-gacha-resultado [data-gacha-result="eleonora"]')).toContainText(
    t("ui.m.gacha.new"),
  );
  const after = await account(page);
  expect(after.owned).toEqual({ peregrina: 1, eleonora: 1 });
  expect(after.spark).toEqual({ pool: POOL, points: 0 });
  await page.click("#m-gacha-seguir");
  await expect(page.locator("#m-gacha-canjear")).toHaveCount(0);
  // and «Colección» counts her
  await page.click("#m-pestana-collection");
  await expect(page.locator("#m-coleccion-cuenta")).toHaveText("2 / 5");
});

for (const [w, h, font] of [
  [360, 640, "fallback"],
  [360, 640, "wide"],
  [390, 844, "wide"],
] as const)
  test(`${w}×${h}, ${font} font: the pull buttons and the spark fit`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openGacha(page, { feathers: COST * 10 });
    if (font === "wide") await page.addStyleTag({ content: WIDE });
    for (const id of ["#m-gacha-1", "#m-gacha-10", "#m-pestanas"])
      await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
    // the panel scrolls to the spark instead of pushing the buttons out
    await page.locator("#m-gacha-pasan").scrollIntoViewIfNeeded();
    await expect(page.locator("#m-gacha-pasan")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#m-gacha-10")).toBeInViewport({ ratio: 1 });
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(scroll, "no side scroll").toBe(false);
  });
