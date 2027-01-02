import { formatFixed } from "./format";

/**
 * The scale of every distance and speed a player reads (ADR-0058). The engine, the logs, the content
 * and the CLI stay in engine metres; only what the screen says goes through here, so the whole game
 * changes its scale in one place. `tests/repo/shown-scale.test.ts` fails when a file of
 * `apps/web/src` does this arithmetic by itself.
 *
 * Every function multiplies first and rounds last: 24,4 m of the engine times three are 73 m, not 72.
 */
export const SHOWN_SCALE = 3;

/** A value in engine metres, m/s or m/s² as the player sees it, still unrounded. */
export const toShown = (value: number): number => value * SHOWN_SCALE;

/** mm as metres: metres(1200000) = "3600", metres(1234, 2) = "3,70". */
export const metres = (mm: number, decimals = 0): string =>
  formatFixed(toShown(mm), 1000, decimals);

/** A round distance as the player reads it, in metres, back to engine mm: where a scale puts its marks. */
export const shownMm = (shownM: number): number => (shownM * 1000) / SHOWN_SCALE;

/** mm as a whole number of metres, for a count that runs every frame or a text that formats it. */
export const wholeMetres = (mm: number): number => Math.round(toShown(mm) / 1000);

/** mm/s as m/s, and mm/s² as m/s². */
export const mps = (mms: number, decimals = 1): string => formatFixed(toShown(mms), 1000, decimals);

/** mm/s as whole km/h. */
export const kmh = (mms: number): number => Math.round((toShown(mms) * 3.6) / 1000);
