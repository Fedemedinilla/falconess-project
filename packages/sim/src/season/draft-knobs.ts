import type { StatName, TrainingKind } from "@falconess/schema";
import { STAT_NAMES, TrainingKind as TrainingKindEnum } from "@falconess/schema";
import type { Ruleset } from "../rulesets/index.js";

/**
 * Season knobs of a draft ruleset (docs/design/stats-con-verbo.md §5, training pairs): they live
 * outside `rulesets/` while they are measured, like the technique knobs. A ruleset carries them as
 * a `seasonKnobs` field (v4, ADR-0027), read here by shape; without it (v1, v2, v3) every season reads
 * `SEASON_KNOBS_OFF`, which changes nothing byte for byte.
 */
export type SeasonKnobs = {
  /**
   * Grit: courage takes part of every training's failure chance away,
   * `fail × (1000 − fl(gritPm × min(C, 1200), 1200)) / 1000` with one floor. 0 = off.
   */
  readonly gritPm: number;
  /** Tertiary gains: per training, stat → ‰ of the training's base gain (after the secondary). */
  readonly tertiary: Readonly<
    Partial<Record<TrainingKind, Readonly<Partial<Record<StatName, number>>>>>
  >;
};

export const SEASON_KNOBS_OFF: SeasonKnobs = { gritPm: 0, tertiary: {} };

const isInt = (v: unknown, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;

/** The season knobs a ruleset carries, or `SEASON_KNOBS_OFF`. A malformed field throws. */
export function seasonKnobsOf(ruleset: Ruleset): SeasonKnobs {
  if (!("seasonKnobs" in ruleset)) return SEASON_KNOBS_OFF;
  const t: unknown = ruleset.seasonKnobs;
  if (typeof t !== "object" || t === null) throw new Error("ruleset.seasonKnobs is not an object");
  const grit: unknown = "gritPm" in t ? t.gritPm : 0;
  if (!isInt(grit, 1000)) throw new Error("seasonKnobs.gritPm must be an integer in [0, 1000]");
  const raw: unknown = "tertiary" in t ? t.tertiary : {};
  if (typeof raw !== "object" || raw === null)
    throw new Error("seasonKnobs.tertiary is not an object");
  const tertiary: Partial<Record<TrainingKind, Partial<Record<StatName, number>>>> = {};
  for (const [kind, row] of Object.entries(raw)) {
    const k = TrainingKindEnum.safeParse(kind);
    if (!k.success) throw new Error(`seasonKnobs.tertiary: unknown training ${kind}`);
    if (typeof row !== "object" || row === null) throw new Error(`seasonKnobs.tertiary.${kind}`);
    const out: Partial<Record<StatName, number>> = {};
    for (const [stat, pm] of Object.entries(row)) {
      const s = STAT_NAMES.find((x) => x === stat);
      if (s === undefined || !isInt(pm, 2000))
        throw new Error(`seasonKnobs.tertiary.${kind}.${stat} must be a stat with ‰ in [0, 2000]`);
      out[s] = pm;
    }
    tertiary[k.data] = out;
  }
  return { gritPm: grit, tertiary };
}

/** A draft: `base` with the given season knobs (the rest off). */
export function withSeasonKnobs<B extends Ruleset>(
  base: B,
  knobs: Partial<SeasonKnobs>,
): B & { readonly seasonKnobs: SeasonKnobs } {
  return { ...base, seasonKnobs: { ...SEASON_KNOBS_OFF, ...knobs } };
}

/** The grit factor ‰ on a failure chance (1000 = none). */
export function gritFactorPm(K: SeasonKnobs, courage: number): number {
  if (K.gritPm === 0) return 1000;
  return 1000 - Math.floor((K.gritPm * Math.min(Math.max(0, courage), 1200)) / 1200);
}
