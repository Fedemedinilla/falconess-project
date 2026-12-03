import { z } from "zod";
import { Slug } from "./core.js";

/**
 * The player's account outside a season (ADR-0021): the silver feathers («plumas plateadas») and
 * what has been paid already, so a season is paid once. Kept in the browser until there is a
 * server; then the server keeps it (docs/design/economia-roadmap.md, E3).
 */
export const AccountState = z.strictObject({
  v: z.literal(1),
  /** Silver feathers: the in-game currency, earned by playing. */
  feathers: z.number().int().min(0),
  /** The ids of the last seasons already paid (their black box's id), newest first. */
  credited: z.array(z.string().min(1)).max(50),
  /** The device's day (YYYY-MM-DD) whose daily bottle was given, if any. */
  dailyDay: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  /** The principals whose first-grade bottle was given. */
  firstGrade: z.array(Slug),
  /**
   * The SSR the player chose to start with (ADR-0022 §3). Missing: the choice is still to be
   * offered.
   */
  starter: Slug.optional(),
  /** Copies of each Falconess the account has, the first one included (ADR-0022 §4). */
  owned: z.record(Slug, z.number().int().min(1)).default({}),
  /** Seasons completed (week 48) with each SR: each one counts as a copy for her level. */
  srSeasons: z.record(Slug, z.number().int().min(0)).default({}),
  /**
   * The spark points of one banner (ADR-0022 §2): they cap at the pool's price, and half of them,
   * rounded down, pass to the next banner. Missing: no points.
   */
  spark: z.strictObject({ pool: Slug, points: z.number().int().min(0).max(200) }).optional(),
});
export type AccountState = z.infer<typeof AccountState>;
