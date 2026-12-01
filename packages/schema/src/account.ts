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
});
export type AccountState = z.infer<typeof AccountState>;
