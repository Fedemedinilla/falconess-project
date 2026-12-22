import { z } from "zod";
import { Aptitude, Distance, Grade, Position, RulesetVersion, Slug, StatName } from "./core.js";

const Stars = z.number().int().min(1).max(3);

/** A box's factors (BRIEF §8): Umamusume's blue, red and green, plus the frame affinity. */
export const BoxFactors = z.strictObject({
  stat: z.strictObject({ stat: StatName, stars: Stars }),
  aptitude: z.discriminatedUnion("kind", [
    /** A race position's letter (ADR-0008; it was the wing style's before). */
    z.strictObject({
      kind: z.literal("position"),
      key: Position,
      letter: Aptitude,
      stars: Stars,
    }),
  ]),
  /**
   * v3 (owner 2026-11-09): one of her birth distance letters. A child's season lifts that
   * distance one step, capped at B (never up to a specialist's A); absent in v1 and v2 boxes.
   * ADR-0020: drawn among her A distances.
   */
  distance: z.strictObject({ key: Distance, letter: Aptitude }).optional(),
  skills: z.array(Slug).max(3),
  /** ADR-0020: the stars of each skill in `skills`, in the same order; absent in older boxes (1★). */
  skillStars: z.array(Stars).max(3).optional(),
  /** ADR-0020: her unique skill, kept by chance from grade A: a child may learn it. */
  unique: z.strictObject({ skill: Slug, stars: Stars }).optional(),
  frameAffinity: Slug,
});
export type BoxFactors = z.infer<typeof BoxFactors>;

/** ADR-0020: a parent of the box, kept with her own factors (the child's grandparent). */
export const BoxAncestor = z.strictObject({ falconessId: Slug, factors: BoxFactors });
export type BoxAncestor = z.infer<typeof BoxAncestor>;

/** Inheritance record produced at season end. Umamusume's blue/red/green factors. */
export const BlackBox = z.strictObject({
  id: z.string().min(1),
  rulesetVersion: RulesetVersion,
  falconessId: Slug,
  grade: Grade,
  factors: BoxFactors,
  /** ADR-0020: the box's own parents, worth less to a child (her grandparents); two generations. */
  ancestors: z.array(BoxAncestor).max(2).optional(),
  /** ADR-0020 (flujo-de-juego §4): uses left as a random Falconess's parent; absent in older boxes. */
  charges: z.number().int().min(0).max(2).optional(),
  seed: z.string().min(1),
  /**
   * FNV-1a of the inputs' JSON (`stableInputsHash`), to verify a replay. It follows the order of
   * the keys, which is `RunInput`'s: inputs read back from a store go through `RunInput.parse`.
   */
  inputsHash: z.string().min(1),
});
export type BlackBox = z.infer<typeof BlackBox>;
