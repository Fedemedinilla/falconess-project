import { floorDiv } from "@falconess/rng";
import { APTITUDES, type Aptitude } from "@falconess/schema";
import type { Ruleset } from "../rulesets/index.js";
import { PH_FINAL } from "./units.js";

/**
 * Distance letters like Umamusume (docs/design/stats-con-verbo.md §5.3): in the final third (the
 * final phase, `finalStart` = 2L/3) her letter for the course's distance scales the agility her
 * cruise reads, `fl(A × finalAgiPm[letter], 1000)`. A draft ruleset carries it as an extra `letters`
 * field, read here by shape; without it (v1, v2, v3) nothing changes.
 */
export type LetterKnobs = {
  /** ‰ of agility in the final phase per letter S..G; B (the rivals' letter) is 1000. */
  readonly finalAgiPm: readonly number[];
};

/**
 * Umamusume's distance proficiency on the speed term, `√(500 × Speed) × m` with S..G m = 1.05, 1.0,
 * 0.9, 0.8, 0.6, 0.4, 0.2, 0.1, as the stat it is worth (m² ‰), relative to B (our rivals):
 * `round(1000 × m² / 0.81)`.
 */
export const LETTERS_UMA: LetterKnobs = {
  finalAgiPm: [1361, 1235, 1000, 790, 444, 198, 49, 12],
};

/** Highest ‰ a letter may take (agility ≤ 2000: the product stays a small integer). */
export const LETTER_MAX_PM = 2000;

/** The knobs a ruleset carries, or null. A malformed `letters` field throws. */
export function lettersOf(ruleset: Ruleset): LetterKnobs | null {
  if (!("letters" in ruleset)) return null;
  const t: unknown = ruleset.letters;
  if (typeof t !== "object" || t === null) throw new Error("ruleset.letters is not an object");
  const pm: unknown = "finalAgiPm" in t ? t.finalAgiPm : undefined;
  if (
    !Array.isArray(pm) ||
    pm.length !== APTITUDES.length ||
    !pm.every((v) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= LETTER_MAX_PM)
  )
    throw new Error(
      `ruleset.letters.finalAgiPm must be ${APTITUDES.length} integers in [0, ${LETTER_MAX_PM}]`,
    );
  return { finalAgiPm: pm.slice() };
}

/** A draft: `base` with the given letter knobs. */
export function withLetters<B extends Ruleset>(
  base: B,
  knobs: LetterKnobs,
): B & { readonly letters: LetterKnobs } {
  return { ...base, letters: { finalAgiPm: [...knobs.finalAgiPm] } };
}

/** The agility her cruise reads in phase `ph` with letter `letter` (none = B). */
export function letterAgility(
  K: LetterKnobs | null,
  agility: number,
  letter: Aptitude | undefined,
  ph: number,
): number {
  if (K === null || ph !== PH_FINAL) return agility;
  const pm = K.finalAgiPm[APTITUDES.indexOf(letter ?? "B")] ?? 1000;
  return pm === 1000 ? agility : floorDiv(agility * pm, 1000);
}
