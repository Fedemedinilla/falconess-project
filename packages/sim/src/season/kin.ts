import type { BlackBox, RunInput, SeasonState } from "@falconess/schema";
import type { SimContext } from "./context.js";
import { startSeason } from "./start.js";

/**
 * Why a box may not be a parent (ADR-0022 §5): `self`, it is of the Falconess that runs; `twin`,
 * the other parent is already of its Falconess. The grandparents are never checked.
 */
export type KinProblem = {
  readonly kind: "self" | "twin";
  readonly boxId: string;
  readonly falconessId: string;
};

/** Every reason these parents may not go with `falconessId`, in the parents' order; none if they may. */
export function kinProblems(falconessId: string, parents: readonly BlackBox[]): KinProblem[] {
  const problems: KinProblem[] = [];
  for (const p of parents)
    if (p.falconessId === falconessId)
      problems.push({ kind: "self", boxId: p.id, falconessId: p.falconessId });
  parents.forEach((p, i) => {
    if (parents.slice(0, i).some((q) => q.falconessId === p.falconessId))
      problems.push({ kind: "twin", boxId: p.id, falconessId: p.falconessId });
  });
  return problems;
}

/**
 * A new season (owner 2026-12-03: the kin rule «en las temporadas nuevas y en todos lados»):
 * `startSeason` after checking the parents, throwing with the reasons when they may not go. A
 * stored run replays with `startSeason`, unchecked, so the seasons begun before the rule still load.
 */
export function newSeason(
  ctx: SimContext,
  seed: string,
  input: Extract<RunInput, { kind: "start" }>,
): SeasonState {
  const problems = kinProblems(input.falconessId, input.parents);
  if (problems.length > 0)
    throw new Error(
      `parents not allowed for ${input.falconessId}: ${problems
        .map((p) => `${p.kind} ${p.boxId} (${p.falconessId})`)
        .join(", ")}`,
    );
  return startSeason(ctx, seed, input);
}
