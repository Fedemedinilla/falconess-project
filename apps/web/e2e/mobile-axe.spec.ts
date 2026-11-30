import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { continueRun, seedRun, startMobile, test, toPosition, toResult } from "./mobile-helpers";

/**
 * Accessibility (plan task 10): axe over the phone game's screens — the week menu, each sheet it
 * opens, the position card, the race and its result — at the two phone sizes. A `serious` or
 * `critical` violation fails, unless it is one of the EXCEPTIONS below: the ones whose fix would
 * change the design, left for the owner to decide, each for one rule on one element only.
 */

/** A violation axe reports that is known and left on purpose: one rule, on the elements it names. */
type Exception = {
  readonly rule: string;
  /** Matches the CSS path axe gives the element (its `target`, joined with " > " for frames). */
  readonly target: RegExp;
  /** Only on this screen (the name `scan` gives it), where the target alone is too wide. */
  readonly on?: string;
  /** Why it stays: what fixing it would change in the design. */
  readonly why: string;
};

const EXCEPTIONS: readonly Exception[] = [
  {
    // WCAG 2.5.3: the bar shows «Entrenar» and the boosted trainings as abbreviated chips («INT»,
    // «RES»), and its name says them in full («Entrenar. Potenciados esta semana: Simulador,
    // Resistencia»). Passing would put the chips' abbreviations, in the chips' order, into what a
    // screen reader reads, or the full names onto the chips: the owner's call.
    rule: "label-content-name-mismatch",
    target: /^#m-entrenar$/,
    why: "the boosted chips are abbreviations; the name says them in full",
  },
  {
    // WCAG 2.5.3: the track card shows its profile, its distance class and «Pide VEL B…» in
    // abbreviations; its name is what it does, «Ver la pista: Sprint» or «Planear la carrera:
    // Sprint» (owner 2026-11-18 and 2026-11-28; mobile-flow.spec.ts checks it). Passing would read
    // those abbreviations out or drop the name the owner chose: the owner's call.
    rule: "label-content-name-mismatch",
    target: /^#m-(precarrera-)?pista$/,
    why: "the card's name says what it opens, not its abbreviated contents",
  },
  {
    // The chat's header is the Falconess' own color (Peregrina's #c0392b): its subtitle, at 85 %
    // opacity, reads 4.33:1 at 12 px, under 4.5:1. A brand color and its tint: the owner's call.
    rule: "color-contrast",
    target: /^small$/,
    on: "Chat",
    why: "the subtitle's tint over the Falconess' color in the chat header",
  },
  {
    // The chat's «Cerrar» is white on a 20 % white wash over that same color: 3.86:1 at 13 px.
    rule: "color-contrast",
    target: /^#m-chat-cerrar$/,
    on: "Chat",
    why: "the close button's wash over the Falconess' color in the chat header",
  },
];

const SIZES = [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
] as const;

/** Until no finite animation runs (a sheet's 220 ms rise, a fade): axe reads the colors at rest. */
async function calm(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) =>
          a.playState !== "running" ||
          a.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY,
      ),
  );
}

/** Axe over the page as it is: no `serious` or `critical` violation but the EXCEPTIONS. */
async function scan(page: Page, where: string): Promise<void> {
  await calm(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  const found: string[] = [];
  for (const v of violations) {
    if (v.impact !== "serious" && v.impact !== "critical") continue;
    for (const node of v.nodes) {
      const target = node.target.map(String).join(" > ");
      const known = EXCEPTIONS.find(
        (e) => e.rule === v.id && e.target.test(target) && (e.on ?? where) === where,
      );
      if (known) {
        // in the report, so a run shows which exceptions still apply where
        test.info().annotations.push({
          type: "axe exception",
          description: `${v.id} at ${target} on ${where}: ${known.why}`,
        });
        continue;
      }
      found.push(
        `${v.id} (${v.impact}) at ${target}: ${node.failureSummary ?? v.help}\n${node.html}`,
      );
    }
  }
  expect.soft(found, `axe on ${where}`).toEqual([]);
}

/**
 * Opens a sheet with `open` (after `via`, if given), scans it and closes it: by Escape, or by its
 * `close` button (the chat, a `role="dialog"` layer rather than a `<dialog>`).
 */
async function sheet(
  page: Page,
  name: string,
  steps: {
    readonly via?: readonly string[];
    readonly open: string;
    readonly sheet: string;
    readonly close?: string;
  },
): Promise<void> {
  for (const s of steps.via ?? []) await page.click(s);
  await page.click(steps.open);
  await expect(page.locator(steps.close ? steps.sheet : `${steps.sheet}[open]`)).toBeVisible();
  await scan(page, name);
  if (steps.close) await page.click(steps.close);
  else await page.keyboard.press("Escape");
  await expect(page.locator(steps.sheet)).toHaveCount(0);
  await expect(page.locator("dialog")).toHaveCount(0);
}

for (const size of SIZES) {
  test.describe(`${size.width} × ${size.height}`, () => {
    test.use({ viewport: size, hasTouch: true });

    test("the week menu and each of its sheets", async ({ page }) => {
      test.setTimeout(120_000);
      await startMobile(page, "peregrina");
      await expect(page.locator("#m-entrenar")).toBeEnabled();
      await scan(page, "the week menu");
      // its track drawer, open
      if ((await page.locator("#m-pista-tab").getAttribute("aria-expanded")) !== "true")
        await page.click("#m-pista-tab");
      await expect(page.locator("#m-pista")).toBeVisible();
      await scan(page, "the week menu with its track drawer open");
      // «Menú» and what it opens
      await sheet(page, "Menú", { open: "#m-menu", sheet: "#m-menu-dialogo" });
      await sheet(page, "Ajustes", {
        via: ["#m-menu"],
        open: "#m-grupo-ajustes",
        sheet: "#m-ajustes-hoja",
      });
      await sheet(page, "Partida", {
        via: ["#m-menu"],
        open: "#m-grupo-partida",
        sheet: "#m-partida-hoja",
      });
      await sheet(page, "Chat", {
        via: ["#m-menu"],
        open: "#m-chat-abrir",
        sheet: "#m-chat",
        close: "#m-chat-cerrar",
      });
      await sheet(page, "Historia", {
        via: ["#m-menu"],
        open: "#m-historia-abrir",
        sheet: "#m-historia",
      });
      await sheet(page, "Temporadas anteriores", {
        via: ["#m-menu", "#m-grupo-partida"],
        open: "#m-temporadas",
        sheet: "#m-historial",
      });
      await sheet(page, "Exportar partida", {
        via: ["#m-menu", "#m-grupo-partida"],
        open: "#m-exportar-partida",
        sheet: "#m-exportar",
      });
      // the rail's reading panels
      for (const panel of ["guide", "goals", "crews", "log"])
        await sheet(page, `the ${panel} panel`, {
          open: `#m-leer-${panel}`,
          sheet: "#m-panel-hoja",
        });
      // a goal's track sheet, over the goals panel
      await page.click("#m-leer-goals");
      await page.locator("#m-metas [data-turn]").first().click();
      await expect(page.locator("#m-pista-dialogo[open]")).toBeVisible();
      await scan(page, "a goal's track sheet");
      await page.click("#m-pista-cerrar");
      await page.click("#m-panel-hoja-cerrar");
      await expect(page.locator("dialog")).toHaveCount(0);
      // the outing's sheet
      await sheet(page, "the outing", { open: "#m-salida", sheet: "#m-salida-cuadrilla" });
    });

    test("the position card, the race and its result", async ({ page }) => {
      test.setTimeout(120_000);
      await seedRun(page, "peregrina-w10");
      await page.goto("./");
      await continueRun(page);
      await expect(page.locator("#m-descansar")).toBeEnabled();
      await scan(page, "a race week's menu");
      await page.click("#m-descansar");
      await toPosition(page);
      await scan(page, "the position card");
      await page.click("#m-correr");
      await expect(page.locator("#m-carrera-vuelo")).toBeVisible();
      await scan(page, "the race");
      await page.click("#m-saltar");
      await toResult(page);
      await scan(page, "the result");
    });
  });
}
