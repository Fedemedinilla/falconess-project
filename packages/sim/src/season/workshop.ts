import type { Rng } from "@falconess/rng";
import type { Falconess, RunInput, SeasonState, WorkshopOp } from "@falconess/schema";
import { installPart, resolveFrameBuild } from "../frame-build.js";
import { raceSkillId } from "../race/entry.js";
import { flightOf } from "../race/flight.js";
import type { KitKnobs } from "../rulesets/v5/constants.js";
import { changeFatigue, type Draft, note, type SimContext } from "./context.js";
import { kitWhitesOf, offered } from "./repertoire.js";

export function rerollCost(ctx: SimContext, d: Draft): number {
  const base = ctx.content.economy?.rerollBaseScrap ?? ctx.ruleset.season.rerollBaseScrap;
  return base * (1 + d.rerollsThisSeason);
}

/** Draw `slots` distinct quirks for a frame. Uses stream `quirks` so rerolls never shift training. */
export function rollQuirks(ctx: SimContext, rng: Rng, slots: number): string[] {
  const ids = [...ctx.content.quirks.keys()].sort();
  return rng.shuffle("quirks", ids).slice(0, slots);
}

export function maxDurability(ctx: SimContext, d: Draft, frameId: string): number {
  const parts = frameId === d.equippedFrame ? d.installedParts : [];
  return resolveFrameBuild(ctx.content, frameId, parts, d.frameQuirks[frameId] ?? []).durabilityMax;
}

/**
 * How many skills the Falconess can hold (ADR-0003 D36): `maxLearnedSkills` plus the equipped
 * build's `skillSlots` (altair-firmware), at most the race's `maxSkills` actives per entry (8).
 * Infinity where the ruleset has no limit (v5, ADR-0052).
 */
export function learnCap(ctx: SimContext, d: Draft): number {
  if (ctx.ruleset.season.noSkillLimit === true) return Number.POSITIVE_INFINITY;
  const build = resolveFrameBuild(
    ctx.content,
    d.equippedFrame,
    d.installedParts,
    d.frameQuirks[d.equippedFrame] ?? [],
  );
  return Math.min(
    ctx.ruleset.race.maxSkills,
    ctx.ruleset.season.maxLearnedSkills + build.skillSlots,
  );
}

/**
 * A workshop input the season rejects (the whole input, with the state unchanged): an id that is
 * not in the content or the hangar, a missing resource, or a limit.
 */
export class WorkshopError extends Error {}

/**
 * After an op that changes the build (frame or parts): the skills already learned must still fit
 * the learn cap (ADR-0003 D36), else removing or replacing `altair-firmware` would keep its extra
 * skill on a build without the slot (and free the firmware slot for a second firmware).
 */
function checkSkillsFit(ctx: SimContext, d: Draft, op: string): void {
  const cap = learnCap(ctx, d);
  if (d.learnedSkills.length > cap)
    throw new WorkshopError(
      `${op}: ${d.learnedSkills.length} skills learned and the build would hold ${cap} (skill slots in use)`,
    );
}

function equipFrame(ctx: SimContext, d: Draft, frameId: string): void {
  if (!d.hangar.includes(frameId)) throw new WorkshopError(`frame ${frameId} is not in the hangar`);
  d.equippedFrame = frameId;
  checkSkillsFit(ctx, d, `equip ${frameId}`);
}

/**
 * What learning `skillId` costs her this season: its price, less what the boxes she inherited
 * knock off it (ADR-0020, `skillHints`). Another Falconess's unique skill costs
 * `uniqueLearnCost` before its discount; it can only be learned when a box brought it. A ruleset
 * with its own price table (`workshop.skillPrices`, v5 F-9b) prices its skills there.
 */
export function skillCost(
  ctx: SimContext,
  state: Pick<SeasonState, "falconessId" | "skillHints">,
  skillId: string,
): number {
  const skill = ctx.content.getSkill(skillId);
  const luck = ctx.ruleset.season.inheritance?.luck;
  const foreign = skill.uniqueTo !== undefined && skill.uniqueTo !== state.falconessId;
  const own = ctx.ruleset.workshop?.skillPrices?.[skillId] ?? skill.cost;
  const base = foreign ? (luck?.uniqueLearnCost ?? skill.cost) : own;
  const off = state.skillHints?.[skillId] ?? 0;
  return Math.floor((base * (1000 - off)) / 1000);
}

/** ADR-0020: another Falconess's unique skill is learnable only when a box brought it. */
export function canLearnForeignUnique(
  state: Pick<SeasonState, "skillHints">,
  skillId: string,
): boolean {
  return state.skillHints?.[skillId] !== undefined;
}

/**
 * ADR-0020 §4: learning another Falconess's unique stores its inherited version (60 % of the
 * effect); the inherited version is learned only through the original's id.
 */
function learnSkill(ctx: SimContext, d: Draft, skillId: string): void {
  const skill = ctx.content.skills.get(skillId);
  if (skill === undefined) throw new WorkshopError(`unknown skill ${skillId}`);
  if (!skillAvailable(ctx, skillId))
    throw new WorkshopError(`${skillId} is not in ruleset ${ctx.ruleset.version}`);
  if (skill.kind !== "active")
    throw new WorkshopError(`${skillId} is a passive; it comes with a frame`);
  if (skill.inheritOf !== undefined)
    throw new WorkshopError(`${skillId} is an inherited version; learn ${skill.inheritOf}`);
  if (
    skill.uniqueTo !== undefined &&
    skill.uniqueTo !== d.falconessId &&
    !canLearnForeignUnique(d, skillId)
  )
    throw new WorkshopError(`${skillId} is unique to ${skill.uniqueTo}`);
  // ADR-0042: with a repertoire, only hers and what her boxes opened
  if (!offered(ctx, d, skillId)) throw new WorkshopError(`${skillId} is not in her repertoire`);
  const stored = raceSkillId(ctx.content, d.falconessId, skillId);
  if (d.learnedSkills.includes(skillId) || d.learnedSkills.includes(stored))
    throw new WorkshopError(`${skillId} already learned`);
  // ADR-0028 §7: a gold goes over its white and takes its place; a white under a gold is done
  const white = skill.upgradeOf;
  if (white !== undefined && !goldUnlocked(ctx, d, skillId))
    throw new WorkshopError(`${skillId} needs a hint: it is not in her kit`);
  if (white !== undefined && !d.learnedSkills.includes(white))
    throw new WorkshopError(`${skillId} upgrades ${white}: learn ${white} first`);
  const gold = goldOf(ctx, d.learnedSkills, skillId);
  if (gold !== undefined) throw new WorkshopError(`${skillId} already upgraded to ${gold}`);
  const limit = learnCap(ctx, d);
  if (white === undefined && d.learnedSkills.length >= limit)
    throw new WorkshopError(`skill limit ${limit} reached`);
  const cost = skillCost(ctx, d, skillId);
  if (d.skillPoints < cost)
    throw new WorkshopError(`need ${cost} skill points, have ${d.skillPoints}`);
  d.skillPoints -= cost;
  storeLearned(ctx, d.learnedSkills, stored);
}

/** ADR-0028 §7: the learned gold over `whiteId`, if any. */
export function goldOf(
  ctx: Pick<SimContext, "content">,
  learned: readonly string[],
  whiteId: string,
): string | undefined {
  return learned.find((id) => ctx.content.skills.get(id)?.upgradeOf === whiteId);
}

/**
 * ADR-0028 §7: add a learned skill in place. A gold replaces its white (same slot, same count);
 * anything else goes at the end. The caller checked the white is there and the cap.
 */
export function storeLearned(
  ctx: Pick<SimContext, "content">,
  learned: string[],
  id: string,
): void {
  const white = ctx.content.skills.get(id)?.upgradeOf;
  const i = white === undefined ? -1 : learned.indexOf(white);
  if (i >= 0) learned[i] = id;
  else learned.push(id);
}

/**
 * ADR-0028 §7: whether `id` could be learned over `learned` as far as gold and white go: a gold
 * needs its white, and a white or a gold already upgraded is done. True for every other skill.
 */
export function upgradeAllows(
  ctx: Pick<SimContext, "content">,
  learned: readonly string[],
  id: string,
): boolean {
  const white = ctx.content.skills.get(id)?.upgradeOf;
  if (white !== undefined && !learned.includes(white)) return false;
  return goldOf(ctx, learned, id) === undefined;
}

/**
 * ADR-0028 §7: whether a skill exists in this ruleset. It does unless its `rulesets` leave this
 * ruleset out or the ruleset retired it (§4). The ruleset's gate, shared by the workshop, the
 * rivals, the events, the lists and the reference policy: a skill that is not available is never
 * taught nor drawn. A season with a repertoire has a second one, `offered` (ADR-0042): her workshop
 * and her events ask both.
 */
export function skillAvailable(
  ctx: Pick<SimContext, "ruleset" | "content">,
  skillId: string,
): boolean {
  if (ctx.ruleset.workshop?.retiredSkills.includes(skillId) === true) return false;
  const rulesets = ctx.content.skills.get(skillId)?.rulesets;
  return rulesets === undefined || rulesets.includes(ctx.ruleset.version);
}

/**
 * The uniques of a Falconess in this ruleset (F-8a): a unique another ruleset brings (`rulesets`)
 * is not hers here. Today's uniques have no `rulesets`, so every ruleset keeps all of them.
 */
export function uniqueSkillsOf(
  ctx: Pick<SimContext, "ruleset" | "content">,
  falconess: Pick<Falconess, "uniqueSkills">,
): string[] {
  return falconess.uniqueSkills.filter((id) => skillAvailable(ctx, id));
}

/** ADR-0028 §8: the kit rules all off, as v1-v4 (no `workshop`) and the v5 until F-8c. */
export const KIT_OFF: KitKnobs = {
  kitHintPm: 0,
  goldNeedsHint: false,
  crewHint: { chancePm: 0, stepPm: 100 },
  bondGoldPm: 0,
};

export function kitOf(ctx: Pick<SimContext, "ruleset">): KitKnobs {
  return ctx.ruleset.workshop?.kit ?? KIT_OFF;
}

/** ADR-0028 §8: the gold over `whiteId` in this ruleset, if any. */
export function goldFor(
  ctx: Pick<SimContext, "ruleset" | "content">,
  whiteId: string,
): string | undefined {
  for (const s of ctx.content.skills.values())
    if (s.upgradeOf === whiteId && skillAvailable(ctx, s.id)) return s.id;
  return undefined;
}

/**
 * ADR-0028 §8: whether she may learn the gold `skillId` as far as hints go: always with
 * `goldNeedsHint` off, else when its white is in her kit or a hint (box, crew) brought it.
 */
export function goldUnlocked(
  ctx: Pick<SimContext, "ruleset" | "content">,
  state: Pick<SeasonState, "falconessId" | "skillHints" | "repertoire">,
  skillId: string,
): boolean {
  if (!kitOf(ctx).goldNeedsHint) return true;
  const white = ctx.content.skills.get(skillId)?.upgradeOf;
  if (white === undefined) return true;
  if (kitWhitesOf(ctx, state).includes(white)) return true;
  return state.skillHints?.[skillId] !== undefined;
}

/** The most a skill's hints knock off its price, ‰: the boxes' cap (ADR-0020), shared by all. */
export function hintCap(ctx: Pick<SimContext, "ruleset">): number {
  return ctx.ruleset.season.inheritance?.luck?.skillDiscountMaxPm ?? 1000;
}

/**
 * ADR-0028 §8: raise the hint on `skillId` to `pm` ‰ (`atLeast`) or by `pm` ‰, up to the boxes'
 * cap (`skillDiscountMaxPm`). A skill not in this ruleset gets none. True when the hint changed.
 */
export function raiseHint(
  ctx: Pick<SimContext, "ruleset" | "content">,
  d: Pick<Draft, "skillHints">,
  skillId: string,
  pm: number,
  how: "add" | "atLeast",
): boolean {
  if (pm <= 0 || !skillAvailable(ctx, skillId)) return false;
  const cap = hintCap(ctx);
  const cur = d.skillHints?.[skillId];
  const next = Math.min(cap, how === "add" ? (cur ?? 0) + pm : Math.max(cur ?? 0, pm));
  if (cur === next) return false;
  d.skillHints = { ...d.skillHints, [skillId]: next };
  return true;
}

/** ADR-0028 (v5): a workshop that only teaches skills rejects every other op. */
function checkSkillsOnly(ctx: SimContext, op: string): void {
  if (op !== "learn-skill" && ctx.ruleset.workshop?.skillsOnly === true)
    throw new WorkshopError(
      `${op}: the workshop of ruleset ${ctx.ruleset.version} only teaches skills`,
    );
}

export function applyWorkshop(
  ctx: SimContext,
  d: Draft,
  ops: readonly WorkshopOp[],
  rng: Rng,
): void {
  const S = ctx.ruleset.season;
  for (const op of ops) {
    checkSkillsOnly(ctx, op.op);
    switch (op.op) {
      case "equip-frame":
        equipFrame(ctx, d, op.frameId);
        break;
      case "install-part": {
        if (!ctx.content.parts.has(op.partId)) throw new WorkshopError(`unknown part ${op.partId}`);
        d.installedParts = installPart(ctx.content, d.installedParts, op.partId, S.maxParts);
        checkSkillsFit(ctx, d, `install ${op.partId}`);
        break;
      }
      case "remove-part": {
        if (!d.installedParts.includes(op.partId))
          throw new WorkshopError(`part ${op.partId} is not installed`);
        d.installedParts = d.installedParts.filter((p) => p !== op.partId);
        checkSkillsFit(ctx, d, `remove ${op.partId}`);
        break;
      }
      case "repair": {
        // ADR-0011: wings never wear in v3, so there is nothing to repair
        if (flightOf(ctx.ruleset)?.noWear === true)
          throw new WorkshopError("repair: wings never wear on this ruleset");
        d.frameDurability[d.equippedFrame] = maxDurability(ctx, d, d.equippedFrame);
        break;
      }
      case "reroll-quirks": {
        if (!d.hangar.includes(op.frameId))
          throw new WorkshopError(`frame ${op.frameId} is not in the hangar`);
        const frame = ctx.content.getFrame(op.frameId);
        if (frame.quirkSlots === 0)
          throw new WorkshopError(`frame ${op.frameId} has no quirk slots`);
        const cost = rerollCost(ctx, d);
        if (d.wallet.scrap < cost)
          throw new WorkshopError(`need ${cost} scrap, have ${d.wallet.scrap}`);
        d.wallet.scrap -= cost;
        d.rerollsThisSeason += 1;
        d.frameQuirks[op.frameId] = rollQuirks(ctx, rng, frame.quirkSlots);
        break;
      }
      case "learn-skill":
        learnSkill(ctx, d, op.skillId);
        break;
    }
  }
  note(d, "log.workshop");
  changeFatigue(ctx, d, S.fatigueCost.workshop);
}

/**
 * ADR-0018 (v3): a workshop visit, which is not a week. Its own log entry on the current turn
 * (input and `log.workshop`), the ops applied as the workshop applies them, and nothing else: no
 * vigor, no mood, no draw.
 */
export function applyWorkshopVisit(
  ctx: SimContext,
  d: Draft,
  input: Extract<RunInput, { kind: "workshop:visit" }>,
): void {
  d.log.push({ turn: d.turn, input, notes: [], deltas: {} });
  for (const op of input.ops) {
    checkSkillsOnly(ctx, op.op);
    if (op.op === "equip-frame") equipFrame(ctx, d, op.frameId);
    else learnSkill(ctx, d, op.skillId);
  }
  note(d, "log.workshop");
}
