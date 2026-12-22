import { expect, type Page } from "@playwright/test";
import { t } from "./fixtures";
import { continueRun, openSheet, pastTitle, seedRun, test, toHeirs } from "./mobile-helpers";

/**
 * One gesture, one decision (owner rule F50, src/ui/tap.ts) where it was missing (audit of
 * 2026-12-22): the second click of a double tap lands on whatever the first one mounted, so a
 * double tap on the gacha paid another roll, hid the one just paid or spent the spark on whoever
 * was under the finger; on the full inventory it took out a second box; and on «Nueva temporada»
 * it confirmed by itself.
 */
test.use({ starter: null, viewport: { width: 360, height: 640 } });

const ACCOUNT_KEY = "falconess.juego.cuenta";
const COST = 1800;
const POOL = "falconess-standard";

const account = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), ACCOUNT_KEY);

async function seed(page: Page, entries: Record<string, unknown>): Promise<void> {
  await page.addInitScript((e) => {
    // once per tab: a reload keeps what the page wrote
    if (sessionStorage.getItem("e2e.taps") !== null) return;
    sessionStorage.setItem("e2e.taps", "1");
    for (const [k, v] of Object.entries(e)) localStorage.setItem(k, JSON.stringify(v));
  }, entries);
}

const owner = (extra: Record<string, unknown> = {}) => ({
  v: 1,
  feathers: COST * 40,
  credited: [],
  firstGrade: [],
  starter: "peregrina",
  owned: { peregrina: 1 },
  seed: "00aa",
  ...extra,
});

async function openGacha(page: Page, extra: Record<string, unknown> = {}): Promise<void> {
  await seed(page, { [ACCOUNT_KEY]: owner(extra) });
  await page.goto("./#juego");
  await pastTitle(page);
  await page.click("#m-pestana-gacha");
  await expect(page.locator("#m-gacha")).toBeVisible();
}

/** A double tap near `id`'s right end: its middle can fall in the gap between two buttons. */
async function twice(page: Page, id: string): Promise<void> {
  await page.locator(id).scrollIntoViewIfNeeded();
  const b = await page.locator(id).boundingBox();
  if (!b) throw new Error(`no ${id}`);
  await page.mouse.dblclick(b.x + b.width - Math.min(60, b.width / 4), b.y + b.height / 2);
}

test("«Tirar 10» twice pays once and leaves the result on screen", async ({ page }) => {
  await openGacha(page);
  await twice(page, "#m-gacha-10");
  await expect(page.locator("#m-gacha-resultado")).toBeVisible();
  const after = await account(page);
  expect(after.pulls).toBe(10);
  expect(after.feathers).toBe(COST * 30);
});

test("«Seguir» twice does not pull again", async ({ page }) => {
  await openGacha(page);
  await page.click("#m-gacha-1");
  await twice(page, "#m-gacha-seguir");
  await expect(page.locator("#m-gacha-prob")).toBeVisible();
  expect((await account(page)).pulls).toBe(1);
});

test("«Canjear la chispa» twice only opens the choice", async ({ page }) => {
  await openGacha(page, { spark: { pool: POOL, points: 25 } });
  await twice(page, "#m-gacha-canjear");
  await expect(page.locator("#m-chispa-elegir")).toBeVisible();
  expect((await account(page)).spark.points).toBe(25);
});

test("«Volver» twice does not pull", async ({ page }) => {
  await openGacha(page, { spark: { pool: POOL, points: 25 } });
  await page.click("#m-gacha-canjear");
  await twice(page, "#m-chispa-volver");
  await expect(page.locator("#m-gacha-prob")).toBeVisible();
  expect((await account(page)).pulls ?? 0).toBe(0);
});

test("another tab spent the feathers: the pull does nothing and the tab says so", async ({
  page,
  context,
}) => {
  await openGacha(page, { feathers: COST * 11 });
  // the other tab pulls ten: this one still shows its old feathers
  const other = await context.newPage();
  await other.goto("./#juego");
  await other.evaluate(([key, a]) => localStorage.setItem(key as string, JSON.stringify(a)), [
    ACCOUNT_KEY,
    owner({ feathers: COST, pulls: 10 }),
  ] as const);
  await expect(page.locator("#m-gacha-10")).toBeEnabled();
  await page.click("#m-gacha-10");
  await expect(page.locator("#m-gacha-10")).toBeDisabled();
  await expect(page.locator("#m-franja")).toContainText(String(COST));
  expect((await account(page)).pulls).toBe(10);
});

test("the browser refuses to keep the pull: nothing is paid, and the tab says so", async ({
  page,
}) => {
  await openGacha(page);
  await page.evaluate((key) => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (k === key) throw new DOMException("full", "QuotaExceededError");
      set.call(this, k, v);
    };
  }, ACCOUNT_KEY);
  await page.click("#m-gacha-10");
  await expect(page.locator("#m-gacha-sin-guardar")).toHaveText(t("ui.m.gacha.unsaved"));
  await expect(page.locator("#m-gacha-resultado")).toHaveCount(0);
  expect((await account(page)).feathers).toBe(COST * 40);
});

test("a double tap on a full inventory takes one box out, not two", async ({ page }) => {
  const box = (id: string) => ({
    id,
    rulesetVersion: "v3",
    falconessId: "cernicala",
    grade: "B",
    factors: {
      stat: { stat: "agility", stars: 2 },
      aptitude: { kind: "position", key: "closer", letter: "A", stars: 2 },
      skills: [],
      frameAffinity: "koryu",
    },
    seed: id,
    inputsHash: "h",
    charges: 2,
  });
  await seed(page, {
    [ACCOUNT_KEY]: owner({ feathers: 0 }),
    "falconess.juego.cajas": Array.from({ length: 20 }, (_, i) => box(`kept-${i}`)),
    // three waiting: the list stays up after the first tap
    "falconess.juego.cajas-nuevas": [box("new-a"), box("new-b"), box("new-c")],
  });
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  await expect(page.locator("#m-inventario-lleno")).toBeVisible();
  await twice(page, '[data-box="new-a"] [data-action="break"]');
  const left = await page.evaluate(() =>
    ["falconess.juego.cajas", "falconess.juego.cajas-nuevas"]
      .flatMap((k) => JSON.parse(localStorage.getItem(k) ?? "[]"))
      .map((b: { id: string }) => b.id),
  );
  expect(left).toHaveLength(22);
  expect(left).not.toContain("new-a");
});

test("«Nueva temporada» twice asks, and does not answer itself", async ({ page }) => {
  await seed(page, { [ACCOUNT_KEY]: owner() });
  await seedRun(page, "peregrina-w10");
  await page.goto("./");
  await continueRun(page);
  await page.click("#m-menu");
  await page.click("#m-grupo-partida");
  await expect(page.locator("#m-partida-hoja[open]")).toBeVisible();
  await twice(page, "#m-nueva");
  await expect(page.locator("#m-nueva-si")).toBeVisible();
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toHaveCount(0);
});
