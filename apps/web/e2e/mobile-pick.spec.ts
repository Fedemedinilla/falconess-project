import { expect, type Page } from "@playwright/test";
import { t } from "./fixtures";
import { openSheet, pastTitle, seedTestBoxes, test } from "./mobile-helpers";

/**
 * The start in steps (owner 2026-12-04, R3): the triptych, the sheet it opens into, the
 * inheritance as a screen of its own. The face of every Falconess shows in her slice, her line
 * shows whole on the sheet, and the heading's plates pass (the one leaving to the left, her name
 * coming in from the right).
 */
const RUNNERS = ["peregrina", "cernicala", "caracara"] as const;
const steps = (page: Page) => page.locator("#m-elegir");

test("pick, sheet and back: the slices open and fold, and the heading follows", async ({
  page,
}) => {
  await page.goto("./");
  await pastTitle(page);
  await expect(steps(page)).toHaveAttribute("data-stage", "pick");
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toBeVisible();
  // one slice is open at a time, and a tap opens another
  await page.click("#m-elegir-caracara");
  await expect(page.locator("#m-elegir-caracara")).toHaveAttribute("aria-pressed", "true");
  for (const id of ["peregrina", "cernicala"])
    await expect(page.locator(`#m-elegir-${id}`)).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#m-ver")).toHaveText(`${t("ui.m.pick.see", { name: "Caracara" })} ▸`);
  // her sheet: the plates pass, her name is the heading and holds the focus
  await page.click("#m-ver");
  await expect(steps(page)).toHaveAttribute("data-stage", "sheet");
  // CSS modules suffix the keyframes' names
  const names = await page.evaluate(() =>
    document.getAnimations().map((a) => (a as CSSAnimation).animationName ?? ""),
  );
  for (const name of ["plateOutLeft", "plateInRight"])
    expect(
      names.some((n) => n.includes(name)),
      name,
    ).toBe(true);
  await expect(page.getByRole("heading", { name: "Caracara" })).toBeFocused();
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toHaveCount(0);
  await expect(page.locator("#m-ficha-frase")).toHaveText(`«${t("ui.m.pick.quote.caracara")}»`);
  // the other slices fold away while the sheet shows
  await expect(page.locator("#m-elegir-peregrina")).toHaveCSS("opacity", "0");
  // «Volver», then Escape from a second sheet
  await page.click("#m-ficha-volver");
  await expect(steps(page)).toHaveAttribute("data-stage", "pick");
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toBeFocused();
  await openSheet(page, "cernicala");
  await page.keyboard.press("Escape");
  await expect(steps(page)).toHaveAttribute("data-stage", "pick");
});

test("a tap on the open slice opens her sheet", async ({ page }) => {
  await page.goto("./");
  await pastTitle(page);
  const open = page.locator('#m-elegir [id^="m-elegir-"][aria-pressed="true"]');
  await open.click();
  await expect(steps(page)).toHaveAttribute("data-stage", "sheet");
});

test("with boxes the sheet leads to the inheritance, and back", async ({ page }) => {
  await seedTestBoxes(page);
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await expect(page.locator("#m-ficha-empezar")).toContainText(t("ui.m.pick.season"));
  await page.click("#m-ficha-empezar");
  await expect(page.locator("#m-herencia-paso")).toBeVisible();
  await expect(page.locator("#m-herencia")).toBeVisible();
  await expect(page.locator("#m-herencia-corredora")).toContainText("Peregrina");
  await expect(page.locator("#m-empezar")).toContainText(
    t("ui.m.pick.start", { name: "Peregrina" }),
  );
  await page.click("#m-herencia-volver");
  await expect(steps(page)).toHaveAttribute("data-stage", "sheet");
  await page.click("#m-ficha-empezar");
  await page.keyboard.press("Escape");
  await expect(steps(page)).toHaveAttribute("data-stage", "sheet");
});

test("without boxes the sheet starts the season", async ({ page }) => {
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "cernicala");
  await page.click("#m-ficha-empezar");
  await expect(page.locator("#m-semana")).toBeVisible();
});

test("reduced motion: the sheet is there at once, with no plate passing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await pastTitle(page);
  await page.click("#m-ver");
  const running = await page.evaluate(
    () =>
      document.getAnimations().filter((a) => (a.effect?.getComputedTiming().duration ?? 0) !== 0)
        .length,
  );
  expect(running).toBe(0);
  await expect(page.locator("#m-ficha")).toBeInViewport();
});

for (const [w, h] of [
  [360, 640],
  [390, 844],
] as const)
  test(`${w}×${h}: every face shows in her slice and every line on her sheet`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    await pastTitle(page);
    for (const id of RUNNERS) {
      // her face: the point (fx, fy) of her splash, inside the top of her open slice and of each
      // closed one, never under a closed slice's name
      // a tap on the open slice would open her sheet: only a closed one is tapped
      const slice = page.locator(`#m-elegir-${id}`);
      if ((await slice.getAttribute("aria-pressed")) !== "true") await slice.click();
      await expect(slice).toHaveAttribute("aria-pressed", "true");
      for (const other of RUNNERS) {
        const face = await page.locator(`#m-elegir-${other}`).evaluate((el) => {
          const img = el.querySelector("img");
          const name = el.querySelector("span");
          const css = getComputedStyle(el);
          if (!img || !name) return undefined;
          const box = el.getBoundingClientRect();
          const pic = img.getBoundingClientRect();
          const label = name.getBoundingClientRect();
          const x = pic.left + Number(css.getPropertyValue("--sl-fx")) * pic.width;
          const y = pic.top + Number(css.getPropertyValue("--sl-fy")) * pic.height;
          const underName =
            getComputedStyle(name).opacity !== "0" &&
            x > label.left &&
            x < label.right &&
            y > label.top &&
            y < label.bottom;
          return { x, y, box, underName };
        });
        expect(face, other).toBeDefined();
        if (!face) continue;
        expect(face.x, `${other} face x`).toBeGreaterThan(face.box.left + 8);
        expect(face.x, `${other} face x`).toBeLessThan(face.box.right - 8);
        expect(face.y, `${other} face y`).toBeGreaterThan(face.box.top + 20);
        expect(face.y, `${other} face y`).toBeLessThan(face.box.top + face.box.height * 0.4);
        expect(face.underName, `${other} name over her face`).toBe(false);
      }
      // her line, whole, inside the sheet without scrolling it
      await page.click("#m-ver");
      const fits = await page.evaluate(() => {
        const sheet = document.querySelector("#m-ficha")?.getBoundingClientRect();
        const line = document.querySelector("#m-ficha-frase")?.getBoundingClientRect();
        return sheet && line ? line.bottom <= sheet.bottom + 0.5 : false;
      });
      expect(fits, `${id}'s line on her sheet`).toBe(true);
      await page.click("#m-ficha-volver");
    }
  });
