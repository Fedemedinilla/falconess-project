import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";
import { t } from "./fixtures";
import {
  openSheet,
  pastTitle,
  pickCompanions,
  seedTestBoxes,
  test,
  toHeirs,
} from "./mobile-helpers";
import { freezeAt, holdNewAnimations } from "./motion";

/**
 * The start in steps (owner 2026-12-04, R3): the triptych, the sheet it opens into, the
 * inheritance as a screen of its own. The face of every Falconess shows in her slice, her line
 * shows whole on the sheet, and the heading's plates pass (the one leaving to the left, her name
 * coming in from the right).
 */
const RUNNERS = ["peregrina", "cernicala", "caracara", "alcotana", "eleonora"] as const;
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
  // both plates move (transitions, so a turn mid-way goes back from where they are)
  const moving = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => (a as CSSTransition).transitionProperty === "transform")
      .map(
        (a) => ((a.effect as KeyframeEffect | null)?.target as HTMLElement | null)?.dataset.plate,
      )
      .filter(Boolean)
      .sort(),
  );
  expect(moving).toEqual(["pick", "sheet"]);
  await expect(page.getByRole("heading", { name: "Caracara" })).toBeFocused();
  await expect(page.getByRole("heading", { name: t("ui.m.pick.title") })).toHaveCount(0);
  await expect(page.locator("#m-ficha-frase")).toHaveText(`«${t("ui.m.pick.quote.caracara")}»`);
  // the other slices fold away while the sheet shows (to a hair above 0, so they stay drawn)
  await expect
    .poll(() =>
      page.locator("#m-elegir-peregrina").evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeLessThan(0.01);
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

test("with boxes: the sheet, the companions, the inheritance, and back", async ({ page }) => {
  await seedTestBoxes(page);
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await expect(page.locator("#m-ficha-empezar")).toContainText(t("ui.m.pick.season"));
  await toHeirs(page);
  await expect(page.locator("#m-herencia-paso")).toBeVisible();
  await expect(page.locator("#m-herencia")).toBeVisible();
  await expect(page.locator("#m-herencia-corredora")).toContainText("Peregrina");
  await expect(page.locator("#m-empezar")).toContainText(
    t("ui.m.pick.start", { name: "Peregrina" }),
  );
  await page.click("#m-herencia-volver");
  await expect(page.locator("#m-companeras [aria-pressed='true']")).toHaveCount(2);
  await page.click("#m-companeras-volver");
  await expect(steps(page)).toHaveAttribute("data-stage", "sheet");
  await toHeirs(page);
  await page.keyboard.press("Escape");
  await expect(page.locator("#m-companeras-paso")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(steps(page)).toHaveAttribute("data-stage", "sheet");
});

test("without boxes the companions start the season", async ({ page }) => {
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "cernicala");
  await pickCompanions(page);
  await page.click("#m-empezar");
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

/**
 * The tests stub the web fonts out, so the text falls back to the machine's own (the CI's sans is
 * wider than a dev container's): `wide` puts every text in DejaVu Sans, wider than both, so the
 * sheet is measured at its worst on any machine.
 */
const WIDE = `*, *::before, *::after { font-family: "DejaVu Sans" !important; }`;

for (const [w, h, font] of [
  [360, 640, "fallback"],
  [390, 844, "fallback"],
  [360, 640, "wide"],
  [390, 844, "wide"],
] as const)
  test(`${w}×${h}, ${font} font: every face shows in her slice and every line on her sheet`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    if (font === "wide") await page.addStyleTag({ content: WIDE });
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
      // her skill and her line, whole, inside the sheet, which never scrolls; her data above them
      // gives way to a wide font by scrolling, never by being cut
      await page.click("#m-ver");
      const sheet = await page.evaluate(() => {
        const box = document.querySelector<HTMLElement>("#m-ficha");
        const data = box?.querySelector<HTMLElement>("[data-sheet-data]");
        const whole = (sel: string) => {
          const r = document.querySelector(sel)?.getBoundingClientRect();
          const b = box?.getBoundingClientRect();
          return r && b ? r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5 : false;
        };
        return {
          line: whole("#m-ficha-frase"),
          unique: document.querySelector("#m-ficha-unica") ? whole("#m-ficha-unica") : "none",
          still: box ? box.scrollHeight <= box.clientHeight : false,
          dataReachable: data
            ? data.scrollHeight <= data.clientHeight || getComputedStyle(data).overflowY === "auto"
            : false,
        };
      });
      expect(sheet, `${id}'s sheet`).toEqual({
        line: true,
        unique: true,
        still: true,
        dataReachable: true,
      });
      await page.click("#m-ficha-volver");
    }
  });

/** Where a heading plate stands on the screen (its left), and whether it shows. */
const plates = (page: Page) =>
  page.evaluate(() =>
    ["pick", "sheet"].map((k) => {
      const el = document.querySelector(`#m-elegir [data-plate="${k}"]`);
      if (!el) return { left: Number.NaN, shown: false };
      return {
        left: el.getBoundingClientRect().left,
        shown: getComputedStyle(el).visibility === "visible",
      };
    }),
  );
const tapNow = (page: Page, sel: string) =>
  page.evaluate((q) => document.querySelector<HTMLElement>(q)?.click(), sel);

test("a double tap on a closed slice opens her slice, never her sheet (one gesture, one step)", async ({
  page,
}) => {
  await page.goto("./");
  await pastTitle(page);
  await page.dblclick("#m-elegir-caracara");
  await expect(page.locator("#m-elegir-caracara")).toHaveAttribute("aria-pressed", "true");
  await expect(steps(page)).toHaveAttribute("data-stage", "pick");
});

test("turned around mid-way, the plates go back from where they are, never from a start", async ({
  page,
}) => {
  await page.goto("./");
  await pastTitle(page);
  await holdNewAnimations(page);
  await page.click("#m-ver");
  await freezeAt(page, 260);
  const before = await plates(page);
  // «Volver» before the change ends: what moves turns around where it stands
  await tapNow(page, "#m-ficha-volver");
  await freezeAt(page, 0);
  const after = await plates(page);
  for (const [i, k] of ["pick", "sheet"].entries())
    expect(Math.abs((after[i]?.left ?? 0) - (before[i]?.left ?? 0)), `${k} plate`).toBeLessThan(4);
  // and the other way: open again mid-way back
  await freezeAt(page, 260);
  const back = await plates(page);
  await tapNow(page, "#m-ver");
  await freezeAt(page, 0);
  const again = await plates(page);
  for (const [i, k] of ["pick", "sheet"].entries())
    expect(Math.abs((again[i]?.left ?? 0) - (back[i]?.left ?? 0)), `${k} plate`).toBeLessThan(4);
});

test("her name waits outside the column before it comes in (it never parks on the screen's edge)", async ({
  page,
}) => {
  await page.goto("./");
  await pastTitle(page);
  const right = await page.evaluate(
    () => document.querySelector("[data-app]")?.getBoundingClientRect().right ?? 0,
  );
  await holdNewAnimations(page);
  await page.click("#m-ver");
  for (const ms of [0, 60, 120]) {
    await freezeAt(page, ms);
    const [, sheet] = await plates(page);
    expect(!sheet?.shown || (sheet?.left ?? 0) >= right, `at ${ms} ms`).toBe(true);
  }
});

test("with «Continuar» over the slices, her art keeps its size as her sheet opens (no zoom)", async ({
  page,
}) => {
  const { save } = JSON.parse(
    readFileSync(fileURLToPath(new URL("./saves/peregrina-w10.json", import.meta.url)), "utf8"),
  );
  await page.addInitScript((text) => {
    localStorage.setItem("falconess.pruebas.partida", text);
  }, JSON.stringify(save));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await pastTitle(page);
  await expect(page.locator("#m-continuar")).toBeVisible();
  const art = () =>
    page
      .locator('#m-elegir [aria-pressed="true"] img')
      .first()
      .evaluate((el) => el.getBoundingClientRect().height);
  const open = await art();
  await page.click("#m-ver");
  await expect(steps(page)).toHaveAttribute("data-stage", "sheet");
  expect(Math.abs((await art()) - open)).toBeLessThan(1);
});
