/**
 * The new numbers of a season (owner 2026-12-27): the leaner stats (ADR-0046) and two companions
 * (ADR-0047). No season of the game starts with them yet, so a measure asks for them: the draft
 * `numeros-nuevos` in `pnpm balance:barandas`, `--new-numbers` in the reports.
 */
import type { RunInput } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";

type StartInput = Extract<RunInput, { kind: "start" }>;

/**
 * The companions the reference player chooses, whoever she raises: Kōryū (Agility, Intelligence)
 * and Altair (Intelligence). Of the six pairs of `REFERENCE_HANGAR` it leaves the highest stats for
 * each of the ten in both difficulties, and no other passes clearly more seasons
 * (docs/design/medida-companeras.md).
 */
export const REFERENCE_PAIR: readonly [string, string] = ["koryu", "altair"];

/** `start` with the new numbers when a measure asks for them (`on`), or the same start. */
export function newNumbers(ctx: SimContext, start: StartInput, on: boolean): StartInput {
  if (!on) return start;
  if (ctx.ruleset.season.leanStats === undefined || ctx.ruleset.season.companions === undefined)
    throw new Error(`ruleset ${ctx.ruleset.version} has no new numbers (ADR-0046, ADR-0047)`);
  // last, where the schema has them: the box hashes the inputs with their keys in its order
  return { ...start, leanStats: true, companions: [...REFERENCE_PAIR] };
}
