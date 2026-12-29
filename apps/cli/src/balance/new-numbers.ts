/**
 * The start of a season as the game makes it since ADR-0049: the leaner stats (ADR-0046) and two
 * companions (ADR-0047), and since ADR-0055 a rival's technique and the wide repertoire. Every measure and `pnpm play` start theirs here. The game asks the player
 * for the pair; a measure has the reference player's.
 */
import type { RunInput } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";

type StartInput = Extract<RunInput, { kind: "start" }>;
type Pair = readonly [string, string];

/**
 * The companions the reference player chooses, whoever she raises: Kōryū (Agility, Intelligence)
 * and Altair (Intelligence). Of the six pairs of `REFERENCE_HANGAR` it leaves the highest stats for
 * each of the ten in both difficulties, and no other passes clearly more seasons
 * (docs/design/medida-companeras.md).
 */
export const REFERENCE_PAIR: Pair = ["koryu", "altair"];

/** The makers of a start's hangar, in its order: the crews a pair is chosen from. */
export const makersOf = (ctx: SimContext, start: StartInput): string[] => [
  ...new Set(start.hangar.map((id) => ctx.content.getFrame(id).manufacturer)),
];

/** The reference pair, or the first two crews of a hangar without it; none where there are not two. */
function usualPair(makers: readonly string[]): Pair | undefined {
  if (REFERENCE_PAIR.every((m) => makers.includes(m))) return REFERENCE_PAIR;
  const [first, second] = makers;
  return first === undefined || second === undefined ? undefined : [first, second];
}

/** `start` with the new numbers and `pair`, or the same start where the ruleset has none (v1-v4). */
export function newNumbers(
  ctx: SimContext,
  start: StartInput,
  pair: Pair | undefined = usualPair(makersOf(ctx, start)),
): StartInput {
  if (ctx.ruleset.season.leanStats === undefined || ctx.ruleset.season.companions === undefined)
    return start;
  // last, where the schema has them: the box hashes the inputs with their keys in its order
  return {
    ...start,
    leanStats: true,
    ...(pair === undefined ? {} : { companions: [...pair] as [string, string] }),
    shortEvents: true,
    // a rival teaches after an optional race, so only a season that has them
    ...(start.optionalRaces === undefined ||
    ctx.ruleset.season.optionalRaces?.rivalHint === undefined
      ? {}
      : { rivalHints: true as const }),
    ...(ctx.ruleset.skills?.wide === undefined ? {} : { wideRepertoire: true as const }),
  };
}
