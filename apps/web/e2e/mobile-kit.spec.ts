import { expect, t, test, textPattern } from "./fixtures";
import { continueRun, settle, skipScene } from "./mobile-helpers";

/**
 * F-10.7a (ADR-0028 §8, owner 2026-12-19): the v5 workshop marks her kit, shows a hint's price and
 * lists a gold she cannot learn yet greyed, «Pide pista». A v5 run of Peregrina (the browser plays
 * the ruleset its save names), seed `kit-1`, at week 11: she learned «lead-kick», which is not in
 * her kit (closer-kick, clean-start-v5), so its gold needs a hint she does not have; her kit's
 * whites start with the kit's hint (200 ‰). Written with the sim on 2026-12-19 (ef62849).
 */
const SAVE = {
  schemaVersion: 1,
  rulesetVersion: "v5",
  seed: "kit-1",
  inputs: [
    {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    },
    { kind: "train:technique" },
    { kind: "train:agility" },
    { kind: "train:technique" },
    { kind: "rest" },
    { kind: "train:agility" },
    { kind: "train:technique" },
    { kind: "rest" },
    { kind: "train:agility" },
    { kind: "train:technique" },
    { kind: "train:agility" },
    { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId: "lead-kick" }] },
  ],
};

/** The menu of that week, with any scene in the way skipped. */
async function openWorkshop(page: import("@playwright/test").Page): Promise<void> {
  await page.addInitScript((text) => {
    if (localStorage.getItem("falconess.pruebas.partida") === null)
      localStorage.setItem("falconess.pruebas.partida", text);
  }, JSON.stringify(SAVE));
  await page.goto("./");
  await continueRun(page);
  for (let i = 0; i < 4 && (await skipScene(page)); i++) await settle(page);
  await settle(page);
  await page.click("#m-taller");
  await expect(page.locator("#m-taller-skills")).toHaveAttribute("aria-selected", "true");
}

/**
 * The tests stub the web fonts out; `wide` puts every text in DejaVu Sans, wider than the CI's
 * fallback, so the row is measured at its worst (as in mobile-pick.spec.ts).
 */
const WIDE = `*, *::before, *::after { font-family: "DejaVu Sans" !important; }`;

test("the v5 workshop: her kit first, the hint's price, a gold without a hint greyed", async ({
  page,
}) => {
  await openWorkshop(page);
  const rows = page.locator('li:has([id^="m-habilidad-"])');
  // her kit's two whites come first, each tagged and at the hint's price (80 → 64)
  await expect(rows.nth(0)).toHaveAttribute("data-kit", "true");
  await expect(rows.nth(1)).toHaveAttribute("data-kit", "true");
  await expect(rows.nth(2)).not.toHaveAttribute("data-kit", "true");
  const kick = page.locator("li:has(#m-habilidad-closer-kick)");
  await expect(kick).toContainText(t("ui.m.skills.kit"));
  await expect(kick).toContainText(t("ui.m.skills.hint", { pct: 20 }));
  await expect(page.locator("#m-habilidad-closer-kick s")).toHaveText("80");
  await expect(page.locator("#m-habilidad-closer-kick b")).toHaveText(
    t("ui.workshop.skills.cost", { cost: 64 }),
  );
  // a white outside her kit has no tag and its own price
  await expect(page.locator("li:has(#m-habilidad-lead-kick)")).toHaveCount(0);
  const plain = rows.nth(2);
  await expect(plain).not.toContainText(t("ui.m.skills.kit"));
  // the gold over «lead-kick»: listed last, greyed, its button off and saying why
  const gold = page.locator("#m-habilidad-lead-kick-gold");
  await expect(rows.last()).toHaveAttribute("data-locked", "true");
  await expect(gold).toBeDisabled();
  await expect(gold).toContainText(t("ui.m.skills.locked"));
  await gold.click({ force: true });
  await expect(gold).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#m-taller-confirmar")).toBeDisabled();
});

for (const [w, h, font] of [
  [360, 640, "fallback"],
  [360, 640, "wide"],
  [390, 844, "wide"],
  [1600, 900, "wide"],
] as const)
  test(`the kit's tags fit their row at ${w} × ${h} (${font})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openWorkshop(page);
    if (font === "wide") await page.addStyleTag({ content: WIDE });
    for (const id of ["closer-kick", "lead-kick-gold"]) {
      const row = page.locator(`li:has(#m-habilidad-${id})`);
      const fits = await row.evaluate((li) => {
        const r = li.getBoundingClientRect();
        return [...li.querySelectorAll("span, b, s, button")].every((el) => {
          const e = el.getBoundingClientRect();
          return (
            e.left >= r.left - 0.5 &&
            e.right <= r.right + 0.5 &&
            el.scrollWidth <= el.clientWidth + 1
          );
        });
      });
      expect(fits, id).toBe(true);
    }
  });

test("F-10.7b: the Cuadrillas panel says which gold each crew teaches at bond 100", async ({
  page,
}) => {
  // the phone: the panels open from the week's rail (wide screens show them beside the game)
  await page.setViewportSize({ width: 390, height: 844 });
  await openWorkshop(page);
  await page.click("#m-volver");
  await settle(page);
  await page.click("#m-leer-crews");
  const crews = page.locator("#m-panel-hoja[open] #m-cuadrillas-panel li[data-crew]");
  expect(await crews.count()).toBeGreaterThan(0);
  // every crew of her hangar has a gold; at week 11 no bond is at 100 yet
  for (const crew of await crews.all()) {
    const gold = crew.locator("small[data-gold]");
    await expect(gold).toHaveAttribute("data-gold", "bond");
    await expect(gold).toHaveText(textPattern("ui.m.crews.gold.bond"));
  }
});

/**
 * F-10.7b (ADR-0028 §12): a v5 run of Peregrina at her first week, seed `hint-1`: the Simulator
 * training has Altair's crew, which gives the hint of «stalk-break» (found with the sim on
 * 2026-12-19; the log names the crew, `hints`).
 */
const HINT_SAVE = {
  schemaVersion: 1,
  rulesetVersion: "v5",
  seed: "hint-1",
  inputs: [
    {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    },
  ],
};

for (const [w, h, font] of [
  [390, 844, "fallback"],
  [360, 640, "wide"],
  [1600, 900, "wide"],
] as const)
  test(`F-10.7b: the training's result puts the hint on the crew that gave it, ${w} × ${h} (${font})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((text) => {
      if (localStorage.getItem("falconess.pruebas.partida") === null)
        localStorage.setItem("falconess.pruebas.partida", text);
    }, JSON.stringify(HINT_SAVE));
    await page.goto("./");
    await continueRun(page);
    for (let i = 0; i < 4 && (await skipScene(page)); i++) await settle(page);
    await settle(page);
    if (font === "wide") await page.addStyleTag({ content: WIDE });
    await page.click("#m-entrenar");
    await page.dblclick("#m-entrenar-simulator");
    const card = page.locator('#m-resultado-cuadrillas [data-crew="altair"]');
    await expect(card).toBeVisible();
    const chip = card.locator('[data-hint="stalk-break"]');
    await expect(chip).toHaveText(textPattern("ui.m.crew.hint"));
    // the chip stays inside its card, whatever the font
    const fits = await card.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const c = el.querySelector("[data-hint]")?.getBoundingClientRect();
      return c !== undefined && c.left >= r.left - 0.5 && c.right <= r.right + 0.5;
    });
    expect(fits).toBe(true);
  });
