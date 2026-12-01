import type { BlackBox } from "@falconess/schema";

/**
 * The rank-1200 (Exigente) season is never locked: the select screen recommends the power it asks
 * for (owner 2026-11-30, temporada-de-farmeo §3), as the stars of her two parents' stat factors.
 * Measured 2026-12-01: the attentive player (no owner scale) passing every Exigente goal, 400
 * seasons each, parents' stars 0 / 1 / 2 / 3 —
 * Peregrina 47 / 61 / 64 / 73 %, Cernícala 20 / 37 / 52 / 62 %, Caracara 15 / 25 / 38 / 55 %.
 * The recommendation is the fewest stars that pass about half the time.
 */
export const RANK_RECOMMENDED_STARS: Readonly<Record<string, 1 | 2 | 3>> = {
  peregrina: 1,
  cernicala: 2,
  caracara: 3,
};

export type RankRecommendation = {
  /** Stars each of the two parents' stat factors should have. */
  readonly stars: 1 | 2 | 3;
  /** The chosen parents' stat stars. */
  readonly have: readonly number[];
  readonly met: boolean;
};

/** What the select screen says before a rank-1200 season of `falconessId` with these parents. */
export function rankRecommendation(
  falconessId: string,
  parents: readonly BlackBox[],
): RankRecommendation {
  const stars = RANK_RECOMMENDED_STARS[falconessId] ?? 3;
  const have = parents.map((p) => p.factors.stat.stars);
  return { stars, have, met: have.length >= 2 && have.every((n) => n >= stars) };
}
