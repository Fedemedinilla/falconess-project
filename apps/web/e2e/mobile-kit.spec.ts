import AxeBuilder from "@axe-core/playwright";
import { expect, t, test, textPattern } from "./fixtures";
import {
  continueRun,
  openSheet,
  passStartCard,
  pastTitle,
  settle,
  skipScene,
  startMobile,
  toHeirs,
} from "./mobile-helpers";

/**
 * F-10.7a (ADR-0028 §8, owner 2026-12-19): the v5 workshop marks her kit, shows a hint's price and
 * lists a gold she cannot learn yet greyed, «Pide pista». A v5 run of Peregrina (the browser plays
 * the ruleset its save names), seed `kit-1`, at week 11: she learned «lead-kick», which is not in
 * her kit (closer-kick, clean-start-v5), so its gold needs a hint she does not have; her kit's
 * whites start with the kit's hint (200 ‰). Written with the sim on 2026-12-19 (ef62849). Its
 * `start` has no repertoire's mark (ADR-0042): it is the season of a player who was halfway through
 * one, and she keeps the open workshop, with its filter. The marked ones are at the end.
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
async function openWorkshop(
  page: import("@playwright/test").Page,
  save: { inputs: readonly unknown[] } = SAVE,
): Promise<void> {
  await page.addInitScript((text) => {
    if (localStorage.getItem("falconess.pruebas.partida") === null)
      localStorage.setItem("falconess.pruebas.partida", text);
  }, JSON.stringify(save));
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
  // what only a season with her repertoire shows (ADR-0042) is not here
  await expect(page.locator("#m-taller-sabe, #m-taller-herencia")).toHaveCount(0);
  const rows = page.locator('li:has([id^="m-habilidad-"])');
  // F-10.8: the list goes by moment; in each, her kit's whites come first among what suits her,
  // each tagged and at the hint's price (80 → 64)
  const start = page.locator('section[data-phase="start"] li:has([id^="m-habilidad-"])');
  const final = page.locator('section[data-phase="final"] li:has([id^="m-habilidad-"])');
  await expect(start.nth(0)).toHaveAttribute("data-kit", "true");
  await expect(final.nth(0)).toHaveAttribute("data-kit", "true");
  await expect(final.nth(1)).not.toHaveAttribute("data-kit", "true");
  const kick = page.locator("li:has(#m-habilidad-closer-kick)");
  await expect(kick).toContainText(t("ui.m.skills.kit"));
  await expect(kick).toContainText(t("ui.m.skills.hint", { pct: 20 }));
  await expect(page.locator("#m-habilidad-closer-kick s")).toHaveText("80");
  await expect(page.locator("#m-habilidad-closer-kick b")).toHaveText(
    t("ui.workshop.skills.cost", { cost: 64 }),
  );
  // a white outside her kit has no tag and its own price
  await expect(page.locator("li:has(#m-habilidad-lead-kick)")).toHaveCount(0);
  const plain = final.nth(1);
  await expect(plain).not.toContainText(t("ui.m.skills.kit"));
  await expect(rows.first()).toBeVisible();
  // the gold over «lead-kick»: last of its moment, greyed, its button off and saying why
  const gold = page.locator("#m-habilidad-lead-kick-gold");
  await expect(final.last()).toHaveAttribute("data-locked", "true");
  await expect(gold).toBeDisabled();
  await expect(gold).toContainText(t("ui.m.skills.locked"));
  await gold.click({ force: true });
  await expect(gold).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#m-taller-confirmar")).toBeDisabled();
});

test("F-10.8: the v5 workshop by moment, with her letter for each condition", async ({ page }) => {
  await openWorkshop(page);
  // the moments in race order, each with its title
  const phases = await page
    .locator("section[data-phase]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("data-phase")));
  expect(phases).toEqual(["start", "middle", "final", "any"]);
  await expect(page.locator("#m-taller-momento-final")).toContainText(t("ui.m.skills.phase.final"));
  // «Remate largo» runs as Remate, her A: green; «Salto de acecho», her C: amber
  const kick = page.locator("li:has(#m-habilidad-closer-kick)");
  await expect(kick).toHaveAttribute("data-fit", "good");
  await expect(kick.locator("[data-cond]")).toHaveText(`${t("position.closer")} A`);
  await expect(kick).toContainText(t("ui.m.skills.effect.speed"));
  await expect(page.locator("li:has(#m-habilidad-stalk-kick)")).toHaveAttribute("data-fit", "some");
  // a distance names her letter too: the Long is her C
  await expect(page.locator("li:has(#m-habilidad-long-kick) [data-cond]")).toHaveText(
    `${t("ui.flight.distance.long")} C`,
  );
  // a generic skill has no condition
  await expect(page.locator("li:has(#m-habilidad-curve-breath) [data-cond]")).toHaveCount(0);
});

test("F-10.8: «Para Peregrina» folds what does not suit her, «Todas» shows it", async ({
  page,
}) => {
  await openWorkshop(page);
  const mine = page.locator("#m-taller-para-ella");
  await expect(mine).toHaveText(t("ui.m.skills.forHer", { name: t("falconess.peregrina") }));
  await expect(mine).toHaveAttribute("aria-pressed", "true");
  // «Hueco en la rueda» runs as Pelotón, her E: folded
  await expect(page.locator("#m-habilidad-pack-kick")).toHaveCount(0);
  const more = page.locator("#m-taller-ver-ocultas");
  await expect(more).toHaveText(textPattern("ui.m.skills.hidden"));
  await more.click();
  await expect(page.locator("#m-taller-todas")).toHaveAttribute("aria-pressed", "true");
  const pack = page.locator("li:has(#m-habilidad-pack-kick)");
  await expect(pack).toHaveAttribute("data-fit", "poor");
  await expect(pack.locator("[data-cond]")).toHaveText(`${t("position.pack")} E`);
  await expect(more).toHaveCount(0);
  // and back: folded again
  await mine.click();
  await expect(page.locator("#m-habilidad-pack-kick")).toHaveCount(0);
  await expect(more).toBeVisible();
});

test("the v5 workshop says what each skill does before buying it, as the purchase's notice does", async ({
  page,
}) => {
  // the same run with a rest in place of its visit to the workshop: she has the points for a skill
  await openWorkshop(page, { ...SAVE, inputs: [...SAVE.inputs.slice(0, -1), { kind: "rest" }] });
  await page.click("#m-taller-todas");
  // every skill on sale, the greyed golds too, has its line
  const rows = page.locator('li:has([id^="m-habilidad-"])');
  expect(await rows.count()).toBeGreaterThan(20);
  const without = await rows.evaluateAll((els) =>
    els
      .filter((li) => !li.querySelector("[data-brief]")?.textContent?.trim())
      .map((li) => li.querySelector("button")?.id),
  );
  expect(without).toEqual([]);
  const line = page.locator("li:has(#m-habilidad-closer-kick) [data-brief]");
  await expect(line).toHaveText(t("skill.closer-kick.brief"));
  await expect(line).toBeVisible();
  const before = (await line.textContent()) ?? "";
  // bought, the notice repeats the same words
  await page.click("#m-habilidad-closer-kick");
  await page.click("#m-taller-confirmar");
  await expect(page.locator('[data-skill="closer-kick"] small')).toHaveText(before);
});

test("F-10.8: the grouped workshop passes axe", async ({ page }) => {
  await openWorkshop(page);
  await page.click("#m-taller-todas");
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual(
    [],
  );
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
    await page.click("#m-taller-todas");
    for (const id of [
      "closer-kick",
      "lead-kick-gold",
      "pack-kick",
      "long-kick",
      "clean-start-v5",
    ]) {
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

/** A box a v5 season can leave: its Falconess, her best position and what it carries. */
const box = (falconessId: string, position: string, skills: string[], unique?: string) => ({
  id: `kit-${falconessId}`,
  rulesetVersion: "v5",
  falconessId,
  grade: "A",
  factors: {
    stat: { stat: "agility", stars: 3 },
    aptitude: { kind: "position", key: position, letter: "A", stars: 2 },
    skills,
    skillStars: skills.map(() => 2),
    ...(unique === undefined ? {} : { unique: { skill: unique, stars: 2 } }),
    frameAffinity: "koryu",
  },
  charges: 2,
  seed: `kit-${falconessId}`,
  inputsHash: "h",
});

/** Caracara's brings a gold and her unique, Cernícala's a white: none of them is Peregrina's. */
const HEIRLOOMS = [
  box("caracara", "pack", ["pack-breath-gold"], "scavenger-stride-v5"),
  box("cernicala", "stalk", ["stalk-kick"]),
];

/**
 * ADR-0042: a season of Peregrina with her repertoire's mark and those two parents, at week 10 with
 * 135 points. By then Altair's bond is at 100, and as its own gold is not hers it taught her
 * «lead-kick-gold» (seed found with the sim on 2026-12-23; the log names it, `hints`).
 */
const MARKED = {
  schemaVersion: 1,
  rulesetVersion: "v5",
  seed: "herencia-5",
  inputs: [
    {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: HEIRLOOMS,
      repertoire: true,
    },
    ...Array.from({ length: 9 }, () => ({ kind: "train:simulator" })),
  ],
};

/** The skills on sale in `scope`, by id. */
const onSale = (page: import("@playwright/test").Page, scope = "") =>
  page
    .locator(`${scope} [id^="m-habilidad-"]`)
    .evaluateAll((els) => els.map((el) => el.id.replace("m-habilidad-", "")).sort());

/** Her other seven whites: she starts with «sprint-kick» (`packages/content/calendars/v5.json`). */
const HER_WHITES = [
  "clean-start-v5",
  "curve-breath",
  "gravity-friend",
  "lead-breath",
  "lead-kick",
  "mile-kick",
  "second-wind",
];

test("ADR-0042: a new season sells only her repertoire, with no filter", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startMobile(page, "peregrina", { parents: 0 });
  await settle(page);
  await page.click("#m-taller");
  await expect(page.locator("#m-taller-skills")).toHaveAttribute("aria-selected", "true");
  expect(await onSale(page)).toEqual(HER_WHITES);
  // the list is already hers: nothing to filter and nothing folded, with her letters as before
  await expect(page.locator("#m-taller-para-ella, #m-taller-todas")).toHaveCount(0);
  await expect(page.locator("#m-taller-ver-ocultas")).toHaveCount(0);
  await expect(page.locator("li:has(#m-habilidad-mile-kick) [data-cond]")).toHaveText(
    `${t("ui.flight.distance.mile")} A`,
  );
  // what she starts with takes two places, and the screen says which skills they are
  await expect(page.locator("#m-taller-sabe")).toHaveText(
    t("ui.m.skills.known", { list: `${t("skill.stoop-strike")}, ${t("skill.sprint-kick")}` }),
  );
  await expect(page.locator("#m-taller-puntos + span")).toContainText(
    t("ui.workshop.skillCap.value", { n: 2, cap: 6 }),
  );
  // with no boxes there is no inheritance
  await expect(page.locator("#m-taller-herencia")).toHaveCount(0);
});

test("ADR-0042: a new season with parents shows what they opened, by name", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((boxes) => {
    if (localStorage.getItem("falconess.juego.cajas") === null)
      localStorage.setItem("falconess.juego.cajas", boxes);
  }, JSON.stringify(HEIRLOOMS));
  await page.goto("./");
  await pastTitle(page);
  await openSheet(page, "peregrina");
  await toHeirs(page);
  for (const { id } of HEIRLOOMS) await page.click(`[data-box="${id}"]`);
  await page.click("#m-empezar");
  await expect(page.locator("#m-capitulo")).toBeVisible();
  await skipScene(page);
  await passStartCard(page);
  await settle(page);
  await page.click("#m-taller");
  const heirs = "#m-taller-herencia";
  await expect(page.locator(heirs)).toContainText(t("ui.m.skills.inherited"));
  await expect(page.locator(heirs)).toContainText(t("ui.m.skills.inherited.note"));
  // the gold opened its white, which goes under the name of who brought the gold
  expect(await onSale(page, heirs)).toEqual(["pack-breath", "scavenger-stride-v5", "stalk-kick"]);
  const from = (id: string) => page.locator(`li:has(#m-habilidad-${id}) [data-from]`);
  const of = (id: string) => t("ui.m.skills.inherited.from", { names: t(`falconess.${id}`) });
  await expect(from("pack-breath")).toHaveText(of("caracara"));
  await expect(from("scavenger-stride-v5")).toHaveText(of("caracara"));
  await expect(from("stalk-kick")).toHaveText(of("cernicala"));
  // and her moments keep only hers
  expect(await onSale(page, "section[data-phase]")).toEqual(HER_WHITES);
});

test("ADR-0042: she learns what she inherited, and a reload keeps it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openWorkshop(page, MARKED);
  const heirs = "#m-taller-herencia";
  await page.click("#m-habilidad-pack-breath");
  await page.click("#m-taller-confirmar");
  await expect(page.locator('[data-skill="pack-breath"]')).toBeVisible();
  await page.reload();
  await continueRun(page);
  await settle(page);
  await page.click("#m-taller");
  await expect(page.locator("#m-taller-sabe")).toContainText(t("skill.pack-breath"));
  // the gold Caracara's box brought goes over that white: now it is on sale, still in her name
  expect(await onSale(page, heirs)).toEqual([
    "pack-breath-gold",
    "scavenger-stride-v5",
    "stalk-kick",
  ]);
  await expect(page.locator("li:has(#m-habilidad-pack-breath-gold) [data-from]")).toHaveText(
    t("ui.m.skills.inherited.from", { names: t("falconess.caracara") }),
  );
});

test("ADR-0042: the workshop with an inheritance passes axe", async ({ page }) => {
  await openWorkshop(page, MARKED);
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual(
    [],
  );
});

for (const [w, h, font] of [
  [360, 640, "fallback"],
  [360, 640, "wide"],
  [390, 844, "wide"],
  [1600, 900, "wide"],
] as const)
  test(`ADR-0042: nothing is cut in her workshop at ${w} × ${h} (${font})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    // four names on one row is the most a pair of parents with theirs can bring
    const [first, ...rest] = MARKED.inputs;
    const [caracara, cernicala] = HEIRLOOMS;
    const elder = (falconessId: string) => ({
      falconessId,
      factors: box(falconessId, "lead", ["stalk-kick", "pack-breath-gold"]).factors,
    });
    const parents = [
      { ...caracara, ancestors: [elder("eleonora"), elder("alcotana")] },
      { ...cernicala, ancestors: [elder("chimanga")] },
    ];
    await openWorkshop(page, { ...MARKED, inputs: [{ ...first, parents }, ...rest] });
    if (font === "wide") await page.addStyleTag({ content: WIDE });
    await expect(page.locator("li:has(#m-habilidad-stalk-kick) [data-from]")).toHaveText(
      t("ui.m.skills.inherited.from", { names: "Cernícala, Eleonora, Alcotana y Chimanga" }),
    );
    const cut = await page.locator("#m-taller-sabe").evaluate((known) => {
      const body = known.parentElement;
      if (!body) return ["no body"];
      const out: string[] = [];
      const inside = (el: Element, box: DOMRect, name: string) => {
        const e = el.getBoundingClientRect();
        const wide = e.left < box.left - 0.5 || e.right > box.right + 0.5;
        // text cut inside its own box (0: an inline element has no box of its own to measure)
        const clipped = el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1;
        if (wide || clipped) out.push(`${name}: ${el.tagName} ${el.textContent}`);
      };
      inside(known, body.getBoundingClientRect(), "known");
      for (const li of body.querySelectorAll("li"))
        for (const el of li.querySelectorAll("span, b, s, button"))
          inside(el, li.getBoundingClientRect(), li.querySelector("button")?.id ?? "?");
      // no block of the column over the next one, and each as tall as what it holds
      const blocks = [...body.children];
      blocks.forEach((el, i) => {
        const next = blocks[i + 1]?.getBoundingClientRect();
        if (next && el.getBoundingClientRect().bottom > next.top + 0.5) out.push(`over: ${el.id}`);
        if (el.scrollHeight > el.clientHeight + 1) out.push(`shrunk: ${el.id || el.tagName}`);
      });
      // and it scrolls, down to the last inherited row
      body.scrollTop = body.scrollHeight;
      const last = [...body.querySelectorAll("#m-taller-herencia li")].at(-1);
      const bottom = last?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY;
      if (body.scrollTop === 0) out.push("the column does not scroll");
      if (bottom > body.getBoundingClientRect().bottom + 0.5) out.push("the last row is cut");
      return out;
    });
    expect(cut).toEqual([]);
  });

test("ADR-0042: Cuadrillas names the gold a bond really taught, and promises none it cannot", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openWorkshop(page, MARKED);
  await page.click("#m-volver");
  await settle(page);
  await page.click("#m-leer-crews");
  const gold = (crew: string) =>
    page.locator(`#m-panel-hoja[open] li[data-crew="${crew}"] small[data-gold]`);
  // Altair's own («stalk-break-gold») is not hers: it taught her «lead-kick-gold», which the
  // workshop does not list until she learns «lead-kick»
  const named = { gold: t("skill.lead-kick-gold") };
  await expect(gold("altair")).toHaveText(t("ui.m.crews.gold.waits", named));
  // Kōryū's is not hers either, and Steinhaus's is the one Altair already taught
  for (const crew of ["koryu", "steinhaus"]) {
    await expect(gold(crew)).toHaveAttribute("data-gold", "hers");
    await expect(gold(crew)).toHaveText(textPattern("ui.m.crews.gold.hers"));
  }
  // she learns it, and the panel says the gold is there: it is
  await page.keyboard.press("Escape");
  await settle(page);
  await page.click("#m-taller");
  await expect(page.locator("#m-habilidad-lead-kick-gold")).toHaveCount(0);
  await page.click("#m-habilidad-lead-kick");
  await page.click("#m-taller-confirmar");
  await expect(page.locator('[data-skill="lead-kick"]')).toBeVisible();
  await page.reload();
  await continueRun(page);
  await settle(page);
  await page.click("#m-leer-crews");
  await expect(gold("altair")).toHaveText(t("ui.m.crews.gold.taught", named));
  await page.keyboard.press("Escape");
  await settle(page);
  await page.click("#m-taller");
  const listed = page.locator("li:has(#m-habilidad-lead-kick-gold)");
  await expect(listed).toBeVisible();
  await expect(listed).not.toHaveAttribute("data-locked", "true");
});
