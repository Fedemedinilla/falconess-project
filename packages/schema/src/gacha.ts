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
