import { Rng } from "@falconess/rng";
import type { TrainingKind } from "@falconess/schema";
import { type Draft, logHint, type SimContext } from "./context.js";
import { canBond, crewSyncOf } from "./crew-sync.js";
import { bondGoldFor, crewHintPool, crewHintsWhite } from "./repertoire.js";
import { goldFor, goldOf, kitOf, raiseHint } from "./workshop.js";

const TRAINING_KINDS: readonly TrainingKind[] = [
  "train:agility",
  "train:stamina",
  "train:technique",
  "train:risk-flight",
  "train:simulator",
];

export function hangarManufacturers(ctx: SimContext, d: Pick<Draft, "hangar">): string[] {
  const out: string[] = [];
  for (const frameId of d.hangar) {
    const m = ctx.content.getFrame(frameId).manufacturer;
    if (!out.includes(m)) out.push(m);
  }
  return out;
}

export function bondLevel(ctx: SimContext, bond: number): number {
  return Math.floor(bond / ctx.ruleset.season.bondLevelStep);
}

/**
 * Roll which crews show up this turn and for which trainings (BRIEF §8, hangar). Order is fixed
 * (hangar order, then training kind order) so the draw sequence is reproducible.
 */
export function rollCrewPresence(ctx: SimContext, d: Draft, rng: Rng): void {
  const presence: Record<string, string[]> = {};
  for (const kind of TRAINING_KINDS) presence[kind] = [];
  for (const mfrId of hangarManufacturers(ctx, d)) {
    const m = ctx.content.getManufacturer(mfrId);
    const p =
      ctx.ruleset.season.crewPresenceBase +
      ctx.ruleset.season.crewPresencePerBondLevel * bondLevel(ctx, d.bond[mfrId] ?? 0);
    if (!rng.chancePermille("training", p)) continue;
    const kinds = TRAINING_KINDS.filter((kind) =>
      m.crew.stats.includes(ctx.ruleset.trainingStat[kind]),
    );
    if (crewSyncOf(ctx) && kinds.length > 1) {
      // prototype «3 + 1»: one of her trainings, from a stream of its own (no old draw moves)
      const pick = new Rng(`${d.seed}/crew/${d.turn}/${mfrId}`).pickWeighted(
        "training",
        kinds.map(() => 1),
      );
      presence[kinds[pick] ?? kinds[0] ?? "train:agility"]?.push(mfrId);
      continue;
    }
    for (const kind of kinds) presence[kind]?.push(mfrId);
  }
  d.crewPresence = presence;
}

/** Moves her bond with a crew; with companions (ADR-0047) nothing moves the others'. */
export function addBond(ctx: SimContext, d: Draft, mfrId: string, delta: number): void {
  if (!canBond(d, mfrId)) return;
  const cur = d.bond[mfrId] ?? 0;
  const max = ctx.ruleset.season.bondMax;
  d.bond[mfrId] = Math.max(0, Math.min(max, cur + delta));
  if (cur < max && d.bond[mfrId] === max) teachBondGold(ctx, d, mfrId);
}

/**
 * ADR-0028 §8 (owner 2026-12-11, a Pal's friendship): the first time her bond with a crew reaches
 * the top (the bond never drops, so once a season), the crew teaches its gold and that gold's
 * white: both get at least `bondGoldPm` ‰ off and the gold is unlocked (it has a hint). She still
 * learns them in the workshop. A white she learned gets nothing; a gold she learned, nothing. With
 * a repertoire (ADR-0042) it is always a gold of hers (`bondGoldFor`).
 */
function teachBondGold(ctx: SimContext, d: Draft, mfrId: string): void {
  const pm = kitOf(ctx).bondGoldPm;
  const gold = bondGoldFor(ctx, d, ctx.content.getManufacturer(mfrId).crew.bondGold, pm);
  if (pm <= 0 || gold === undefined || d.learnedSkills.includes(gold)) return;
  const white = ctx.content.skills.get(gold)?.upgradeOf;
  const whiteRose =
    white !== undefined &&
    !d.learnedSkills.includes(white) &&
    !goldOf(ctx, d.learnedSkills, white) &&
    raiseHint(ctx, d, white, pm, "atLeast");
  // F-10.7b: the log names the crew and the gold, when it changed a hint
  if (raiseHint(ctx, d, gold, pm, "atLeast") || whiteRose)
    logHint(d, { source: "bond", crew: mfrId, skill: gold });
}

/**
 * ADR-0028 §8 (F-8): each crew at the training she did gives, with `crewHint.chancePm` ‰, the
 * hint of one family of its list (its white and its gold, `stepPm` ‰ each). Its own stream,
 * `${seed}/crew-hint/${turn}`, in the order the crews stand: no draw of the season moves. With a
 * repertoire (ADR-0042) the family is always one of hers (`crewHintPool`), and a white she learned
 * gets no hint.
 */
export function rollCrewHints(ctx: SimContext, d: Draft, crews: readonly string[]): void {
  const { chancePm, stepPm } = kitOf(ctx).crewHint;
  if (chancePm <= 0) return;
  const rng = new Rng(`${d.seed}/crew-hint/${d.turn}`);
  for (const mfrId of crews) {
    const families = ctx.content.getManufacturer(mfrId).crew.hints ?? [];
    if (families.length === 0 || !rng.chancePermille("training", chancePm)) continue;
    const pool = crewHintPool(ctx, d, families);
    if (pool.length === 0) continue;
    const white =
      pool[
        rng.pickWeighted(
          "training",
          pool.map(() => 1),
        )
      ];
    if (white === undefined) continue;
    const whiteRose = crewHintsWhite(ctx, d, white) && raiseHint(ctx, d, white, stepPm, "add");
    const gold = goldFor(ctx, white);
    const goldRose = gold !== undefined && raiseHint(ctx, d, gold, stepPm, "add");
    // F-10.7b: the log names the crew and the family, when it changed a hint
    if (whiteRose || goldRose) logHint(d, { source: "crew", crew: mfrId, skill: white });
  }
}
