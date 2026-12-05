import { z } from "zod";
import { Grade, Rarity, Slug, Version } from "./core.js";

/**
 * Out of scope for the MVP (ADR-0001) but kept as the open door: pools, rates, pity and selector.
 * Anti pay-to-win invariant 1 is enforced structurally: items may only be falconess or frame ids
 * (checked in buildContentIndex), never parts or quirks.
 */
export const GachaPool = z
  .strictObject({
    id: Slug,
    version: Version,
    kind: z.enum(["falconess", "frames"]),
    /** Per-mille rates by rarity; must sum to 1000. */
    rates: z.record(Rarity, z.number().int().min(0).max(1000)),
    /**
     * The hard spark's price in spark points (one per pull): that many points buy a featured item
     * (`sparkExchange` in packages/sim, E2). Not a counter that raises the rates (no soft pity).
     */
    pity: z.number().int().min(10).max(200),
    /** Number of frames the player may mark for the guaranteed SSR (frames pool only). */
    selectorSize: z.number().int().min(0).max(4).default(0),
    items: z.array(Slug).min(1),
    featured: z.array(Slug).default([]),
    /**
     * Per-mille share of the top rarity's pulls that land on a featured item (ADR-0021); the rest
     * are drawn evenly among `items` of that rarity. Missing: no featured share.
     */
    featuredSharePm: z.number().int().min(0).max(1000).optional(),
  })
  .refine((p) => Object.values(p.rates).reduce((a, b) => a + b, 0) === 1000, {
    message: "rates must sum to 1000",
  });
export type GachaPool = z.infer<typeof GachaPool>;

/** Thresholds that rise strictly: each level asks for more than the one before. */
const rising = (xs: readonly number[]) => xs.every((x, i) => i === 0 || x > (xs[i - 1] ?? x));

/**
 * What raises a Falconess's level from her copies (ADR-0022 §4). An SR's level points are her copies
 * after the first plus her completed seasons; an SSR's copies after the first only unlock
 * cosmetics, never power.
 */
export const AccountLevels = z
  .strictObject({
    /** The points each SR level asks for, level 1 first (always 0): `[0, 2, 5, 10, 20]`. */
    srPoints: z
      .array(z.number().int().min(0))
      .min(2)
      .max(10)
      .refine((xs) => xs[0] === 0 && rising(xs), { message: "starts at 0 and rises" }),
    /** The extra copies each SSR cosmetic level asks for, level 2 first: `[1, 3, 5]`. */
    ssrExtraCopies: z
      .array(z.number().int().min(1))
      .min(1)
      .max(10)
      .refine(rising, { message: "rises" }),
    /**
     * The growth ‰ an SR's level adds to every stat in a season, level 1 first (always 0):
     * `[0, 10, 20, 30, 40]` (docs/formulas.md, «Nivel de una SR»). Missing: levels add nothing.
     */
    srGrowthPm: z
      .array(z.number().int().min(0).max(300))
      .min(2)
      .max(10)
      .refine((xs) => xs[0] === 0 && xs.every((x, i) => i === 0 || x >= (xs[i - 1] ?? 0)), {
        message: "starts at 0 and never falls",
      })
      .optional(),
  })
  .refine((l) => l.srGrowthPm === undefined || l.srGrowthPm.length === l.srPoints.length, {
    message: "srGrowthPm has one entry per SR level",
    path: ["srGrowthPm"],
  });
export type AccountLevels = z.infer<typeof AccountLevels>;

export const AccountEconomy = z.strictObject({
  /** Silver feathers for dismantling a box, by the box's grade, for each charge it has left. */
  dismantlePerCharge: z.record(Grade, z.number().int().min(0)),
  /** How many black boxes the account keeps (docs/design/flujo-de-juego.md §4.9). */
  boxSlots: z.number().int().min(1).max(200),
  /** Energy bottles earned by playing; bottles bought are a store matter (ADR-0021). */
  bottles: z.strictObject({
    /** Bottles for the first principal's season finished each day (the device's day). */
    daily: z.number().int().min(0).max(5),
    /** Bottles, once per principal, for her first season with at least `firstGrade`. */
    firstGrade: Grade,
    firstGradeBottles: z.number().int().min(0).max(5),
  }),
  /** The copies' levels (ADR-0022 §4). Missing: no levels. */
  levels: AccountLevels.optional(),
});
export type AccountEconomy = z.infer<typeof AccountEconomy>;

export const Economy = z.strictObject({
  version: Version,
  pullCost: z.number().int().min(1),
  premiumEnabled: z.literal(false),
  /** Feathers awarded at season end by grade, G…SS. */
  feathersByGrade: z.record(
    z.enum(["G", "F", "E", "D", "C", "B", "A", "S", "SS"]),
    z.number().int().min(0),
  ),
  /**
   * The feathers a season pays by grade for one ruleset version, over `feathersByGrade` (ADR-0021,
   * «Números aplicados»): v3 has its own; v1 and v2 keep `feathersByGrade`, which their recorded
   * runs hold.
   */
  feathersByRuleset: z
    .record(z.string().min(1), z.record(Grade, z.number().int().min(0)))
    .optional(),
  /** Scrap for re-rolling quirks: base × (1 + rerollsThisSeason). */
  rerollBaseScrap: z.number().int().min(1),
  pools: z.array(GachaPool),
  /**
   * The player's account outside a season (ADR-0021): the silver feathers a dismantled box gives,
   * how many boxes are kept, and the energy bottles earned by playing. Missing: none of it.
   */
  account: AccountEconomy.optional(),
});
export type Economy = z.infer<typeof Economy>;
