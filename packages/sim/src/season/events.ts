import type { Rng } from "@falconess/rng";
import type { EventEffects, GameEvent } from "@falconess/schema";
import { flightOf } from "../race/flight.js";
import { STAT_ORDER } from "../stats.js";
import {
  addDelta,
  changeFatigue,
  changeMood,
  type Draft,
  logEvent,
  note,
  type SimContext,
} from "./context.js";
import { statCap } from "./difficulty.js";
import { addBond, hangarManufacturers } from "./hangar.js";
import { offered } from "./repertoire.js";
import {
  learnCap,
  maxDurability,
  skillAvailable,
  storeLearned,
  upgradeAllows,
} from "./workshop.js";

function sourceMatches(ctx: SimContext, d: Draft, e: GameEvent): boolean {
  switch (e.source.kind) {
    case "random":
      return true;
    case "falconess":
      return e.source.falconess === d.falconessId;
    case "crew":
      return (
        hangarManufacturers(ctx, d).includes(e.source.manufacturer) &&
        (d.bond[e.source.manufacturer] ?? 0) >= e.source.minBond
      );
    case "race-result":
      return d.lastRace?.turn === d.turn && d.lastRace.outcome === e.source.result;
  }
}

function conditionsMet(d: Draft, e: GameEvent): boolean {
  const [lo, hi] = e.conditions.turnRange;
  if (d.turn < lo || d.turn > hi) return false;
  if ((d.eventHistory[e.id] ?? 0) >= e.conditions.maxOccurrences) return false;
  return e.conditions.requires.every((r) => (d.eventHistory[r] ?? 0) > 0);
}

/** Whether the event exists in the run's ruleset (ADR-0006 D8): no `rulesets` = every ruleset. */
function inRuleset(d: Draft, e: GameEvent): boolean {
  return e.rulesets === undefined || e.rulesets.includes(d.rulesetVersion);
}

/**
 * ADR-0051: a short event needs the mark of the season's `start`, and never comes the week a goal
 * ends the season: nothing follows it.
 */
function shortAllowed(d: Draft, e: GameEvent): boolean {
  if (e.short !== true) return true;
  const failed = d.lastRace?.turn === d.turn && d.lastRace.outcome === "goal-failed";
  return d.shortEvents === true && !failed;
}

/**
 * Events eligible this turn, sorted by id for a stable draw order. Events limited to other
 * rulesets are left out before any draw, so they never shift an older run's draws.
 */
export function eligibleEvents(
  ctx: SimContext,
  d: Draft,
): { story: GameEvent[]; weighted: GameEvent[] } {
  const story: GameEvent[] = [];
  const weighted: GameEvent[] = [];
  for (const e of [...ctx.content.events.values()].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (!inRuleset(d, e) || !shortAllowed(d, e)) continue;
    if (!sourceMatches(ctx, d, e) || !conditionsMet(d, e)) continue;
    if (e.weight === null) {
      if (e.fixedTurn === d.turn) story.push(e);
    } else weighted.push(e);
  }
  return { story, weighted };
}

/**
 * Pick at most one event for this turn. Story events always fire; weighted ones roll
 * `eventChance`. A chosen event waits for `event:choose`; an `auto` event (ADR-0006 D8) is applied
 * right here, in the same input, its chance branch drawn on stream `events` after the pick.
 */
export function rollEvent(ctx: SimContext, d: Draft, rng: Rng): void {
  const { story, weighted } = eligibleEvents(ctx, d);
  let chosen = story[0];
  if (!chosen) {
    if (weighted.length === 0) return;
    if (!rng.chancePermille("events", ctx.ruleset.season.eventChance)) return;
    const i = rng.pickWeighted(
      "events",
      weighted.map((e) => e.weight ?? 0),
    );
    chosen = weighted[i];
  }
  if (!chosen) return;
  if (chosen.auto) applyEventOption(ctx, d, chosen, 0, rng);
  else d.pendingEvent = { eventId: chosen.id, turn: d.turn };
}

/**
 * Apply one effect block. Durability moves within [0, the equipped build's maximum] from the
 * value a race would start with (a stored value above the maximum counts as the maximum): durability
 * persists between races (ADR-0003 D35), so an excess would be a hidden buffer against later damage.
 * `learnSkill` respects the learn cap (ADR-0003 D36): at the cap the skill is not learned.
 */
export function applyEffects(ctx: SimContext, d: Draft, fx: EventEffects): void {
  const S = ctx.ruleset.season;
  for (const stat of STAT_ORDER) {
    const delta = fx.stats[stat];
    if (delta === undefined || delta === 0) continue;
    const before = d.stats[stat];
    d.stats[stat] = Math.max(S.statMin, Math.min(statCap(ctx.ruleset, d), before + delta));
    if (d.stats[stat] !== before) addDelta(d, stat, d.stats[stat] - before);
  }
  changeMood(d, fx.mood);
  changeFatigue(ctx, d, fx.fatigue);
  for (const [m, delta] of Object.entries(fx.bond)) addBond(ctx, d, m, delta);
  d.skillPoints = Math.max(0, d.skillPoints + fx.skillPoints);
  d.wallet.scrap = Math.max(0, d.wallet.scrap + fx.scrap);
  d.wallet.feathers = Math.max(0, d.wallet.feathers + fx.feathers);
  // v3 (owner 2026-11-08): no wear, an event never moves durability
  if (fx.durability !== 0 && !(flightOf(ctx.ruleset)?.noWear ?? false)) {
    const max = maxDurability(ctx, d, d.equippedFrame);
    const cur = Math.min(max, d.frameDurability[d.equippedFrame] ?? max);
    d.frameDurability[d.equippedFrame] = Math.max(0, Math.min(max, cur + fx.durability));
  }
  if (fx.injuryTurns > 0) d.injuryTurns = Math.max(d.injuryTurns, fx.injuryTurns);
  if (
    fx.learnSkill !== undefined &&
    // ADR-0028: an event never teaches a skill its ruleset does not have
    skillAvailable(ctx, fx.learnSkill) &&
    // ADR-0042: nor one outside her repertoire that no box opened
    offered(ctx, d, fx.learnSkill) &&
    !d.learnedSkills.includes(fx.learnSkill) &&
    // §7: a gold only over its white, in its place; never a white already upgraded
    upgradeAllows(ctx, d.learnedSkills, fx.learnSkill) &&
    (ctx.content.skills.get(fx.learnSkill)?.upgradeOf !== undefined ||
      d.learnedSkills.length < learnCap(ctx, d))
  )
    storeLearned(ctx, d.learnedSkills, fx.learnSkill);
}

/**
 * Apply one option of an event: its effects, then a chance branch drawn on stream `events`; count
 * it in `eventHistory` and log it (ADR-0006 D7, D8): the event's text, for an auto event the
 * option's text, how the option ends (ADR-0051) and the branch's text if they have one, the net mood and vigor causes, and `event`.
 */
function applyEventOption(
  ctx: SimContext,
  d: Draft,
  e: GameEvent,
  optionIndex: number,
  rng: Rng,
): void {
  const opt = e.options[optionIndex];
  if (!opt) throw new Error(`event ${e.id} has no option ${optionIndex}`);
  const mood = d.mood;
  const fatigue = d.fatigue;
  applyEffects(ctx, d, opt.effects);
  let branchIndex: number | undefined;
  let branchText: string | undefined;
  if (opt.chance) {
    const weights = opt.chance.map((b) => Math.round(b.p * 1000));
    branchIndex = rng.pickWeighted("events", weights);
    const branch = opt.chance[branchIndex];
    if (branch) {
      applyEffects(ctx, d, branch.effects);
      branchText = branch.textKey;
    }
  }
  d.eventHistory[e.id] = (d.eventHistory[e.id] ?? 0) + 1;
  note(d, e.textKey);
  if (e.auto) note(d, opt.textKey);
  if (opt.resultKey !== undefined) note(d, opt.resultKey);
  if (branchText !== undefined) note(d, branchText);
  if (d.mood !== mood) note(d, d.mood > mood ? "log.mood.event.up" : "log.mood.event.down");
  if (d.fatigue !== fatigue)
    note(d, d.fatigue < fatigue ? "log.vigor.event.up" : "log.vigor.event.down");
  logEvent(d, {
    id: e.id,
    option: optionIndex,
    ...(branchIndex === undefined ? {} : { branch: branchIndex }),
    ...(e.auto ? { auto: true as const } : {}),
  });
}

export function resolveEvent(ctx: SimContext, d: Draft, optionIndex: number, rng: Rng): void {
  const pending = d.pendingEvent;
  if (!pending) throw new Error("no pending event");
  applyEventOption(ctx, d, ctx.content.getEvent(pending.eventId), optionIndex, rng);
  delete d.pendingEvent;
}
