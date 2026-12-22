import { expect, type Page } from "@playwright/test";
import { pastTitle, test } from "./mobile-helpers";

/**
 * «Colección» (R4, owner 2026-12-21; mocks B and A): the five as cards, hers the account's own
 * (her starter and what the gacha gave, paso 6), filters by distance, her sheet with her level from her copies (ADR-0026 §6)
 * and, from level 2, her wallpaper.
 */
const ACCOUNT_KEY = "falconess.juego.cuenta";

async function openCollection(page: Page, owned?: Record<string, number>): Promise<void> {
  // always its own account: the tests' one has the five (`seedStarter`)
  await page.addInitScript(
    ({ key, owned }) => {
      // with the starter the tests' account has (`seedStarter`), whichever script runs first
      if (sessionStorage.getItem("e2e.owned") !== null) return;
      sessionStorage.setItem("e2e.owned", "1");
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          feathers: 0,
          credited: [],
          firstGrade: [],
          starter: "peregrina",
          owned: { peregrina: 1, ...owned },
        }),
      );
    },
    { key: ACCOUNT_KEY, owned: owned ?? {} },
  );
  await page.goto("./#juego");
  await pastTitle(page);
  await page.click("#m-pestana-collection");
  await expect(page.locator("#m-coleccion")).toBeVisible();
}

const cards = (page: Page) => page.locator("#m-coleccion-grilla [data-card]");

test("a new account sees the five, only her starter as hers (1 / 5)", async ({ page }) => {
  await openCollection(page);
  const ids = await cards(page).evaluateAll((cs) => cs.map((c) => c.getAttribute("data-card")));
  expect(ids).toEqual(["peregrina", "cernicala", "caracara", "alcotana", "eleonora"]);
  await expect(page.locator("#m-coleccion-cuenta")).toHaveText("1 / 5");
  await expect(page.locator("#m-coleccion-grilla [data-owned]")).toHaveCount(1);
  await expect(page.locator('[data-card="peregrina"]')).toHaveAttribute(
    "aria-label",
    "Peregrina, nivel 1",
  );
  await expect(page.locator('[data-card="cernicala"]')).toHaveAttribute(
    "aria-label",
    "Cernícala, todavía no es tuya",
  );
  await expect(page.locator('[data-card="alcotana"]')).toHaveAttribute(
    "aria-label",
    "Alcotana, todavía no es tuya",
  );
});

test("filters by distance", async ({ page }) => {
  await openCollection(page);
  const ids = () => cards(page).evaluateAll((cs) => cs.map((c) => c.getAttribute("data-card")));
  await page.click("#m-coleccion-short");
  expect((await ids()).sort()).toEqual(["alcotana", "peregrina"]);
  await page.click("#m-coleccion-medium");
  expect(await ids()).toEqual(["cernicala"]);
  await page.click("#m-coleccion-long");
  expect((await ids()).sort()).toEqual(["caracara", "eleonora"]);
  await page.click("#m-coleccion-todas");
  await expect(cards(page)).toHaveCount(5);
});

test("her sheet: level 1 with one copy, the wallpaper locked; «Correr» picks her", async ({
  page,
}) => {
  await openCollection(page, { caracara: 1 });
  await page.click('[data-card="caracara"]');
  await expect(page.locator("#m-ficha")).toHaveAttribute("data-ficha", "caracara");
  await expect(page.locator("#m-ficha-nivel")).toHaveText("Nv 1");
  await expect(page.locator("#m-ficha-copias")).toHaveText("1 copia");
  await expect(page.locator("#m-ficha-barra")).toHaveAttribute("aria-label", "Nivel 1 de 4");
  await expect(page.locator("#m-ficha-fondo")).toBeDisabled();
  await expect(page.locator("#m-ficha-fondo")).toContainText("Se desbloquea en el Nv 2");
  await page.click("#m-ficha-correr");
  await expect(page.locator("#m-pestana-home")).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#m-elegir-caracara")).toHaveAttribute("aria-pressed", "true");
});

test("a Falconess not yet hers has no «Correr» and says so", async ({ page }) => {
  await openCollection(page);
  await page.click('[data-card="eleonora"]');
  await expect(page.locator("#m-ficha-no-tuya")).toBeVisible();
  await expect(page.locator("#m-ficha-correr")).toHaveCount(0);
  await page.click("#m-ficha-volver");
  await expect(cards(page)).toHaveCount(5);
});

test("three copies give level 2, a half-filled third segment and her wallpaper", async ({
  page,
}) => {
  await openCollection(page, { peregrina: 3 });
  await page.click('[data-card="peregrina"]');
  await expect(page.locator("#m-ficha-nivel")).toHaveText("Nv 2");
  await expect(page.locator("#m-ficha-copias")).toHaveText("3 copias");
  const fills = await page
    .locator("#m-ficha-barra [data-fill]")
    .evaluateAll((s) => s.map((e) => e.getAttribute("data-fill")));
  expect(fills).toEqual(["1", "1", "0.5", "0"]);
  await page.click("#m-ficha-fondo");
  const view = page.locator("#m-fondo");
  await expect(view).toBeVisible();
  await expect(view.locator("img")).toHaveAttribute("alt", "Fondo de pantalla de Peregrina");
  expect(
    await view
      .locator("img")
      .evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth)),
  ).toBeGreaterThan(0);
  await expect(page.locator("#m-fondo-bajar")).toHaveAttribute(
    "download",
    "falconess-peregrina.webp",
  );
  await page.click("#m-fondo-cerrar");
  await expect(view).toHaveCount(0);
});

test("the help explains copies and levels in one line", async ({ page }) => {
  await openCollection(page);
  await page.click("#m-coleccion-ayuda");
  await expect(page.locator("#m-coleccion-hoja")).toContainText("Nunca cambian sus stats.");
  await page.click("#m-coleccion-hoja-ok");
  await expect(page.locator("#m-coleccion-hoja")).toHaveCount(0);
});
