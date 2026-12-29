import { Rng } from "@falconess/rng";
import type { Course, RaceResultEntry, SeasonState } from "@falconess/schema";
import { firesIn } from "../race/entry.js";
import { distanceOfLength, flightOf } from "../race/flight.js";
import type { OptionalRaceConstants } from "../rulesets/index.js";
import type { Draft, SimContext } from "./context.js";
import { goldGains, offered, whiteGains } from "./repertoire.js";
import { goldFor, hintCap, raiseHint, skillAvailable } from "./workshop.js";

/**
 * ADR-0053: a rival's technique. In a season whose `start` carries `rivalHints`, ending an optional
 * race among the first teaches her the hint of a skill that works in the race she just ran, also
 * one outside her repertoire. Without the mark nothing here runs and no draw moves.
 */
type Marked = Pick<SeasonState, "rivalHints" | "optionalRaces">;

/** The rule of a season (or its `start`), or undefined without the mark. */
export function rivalHintOf(ctx: SimContext, state: Marked): OptionalRaceConstants["rivalHint"] {
  if (state.rivalHints !== true) return undefined;
  if (state.optionalRaces !== true)
    throw new Error("rivalHints needs the season's optional races (ADR-0053)");
  const K = ctx.ruleset.season.optionalRaces?.rivalHint;
  if (K === undefined)
    throw new Error(`ruleset ${ctx.ruleset.version} has no rivalHints (ADR-0053)`);
  return K;
}

/**
 * The whites a rival could teach her: the ruleset's generic ones that can fire on `course` in
 * `position` (its distance and its terrain) and where a hint still gains something. First those she
 * has not learned; when none is left, those whose gold she lacks.
 */
export function rivalHintPool(
  ctx: SimContext,
  d: Draft,
  course: Course,
  position: RaceResultEntry["position"],
): string[] {
  const F = flightOf(ctx.ruleset);
  if (F === null) return [];
  const length = course.segments.reduce((a, s) => a + s.length, 0);
  const distance = distanceOfLength(F, length * 1000);
  const works: string[] = [];
  for (const s of ctx.content.skills.values()) {
    if (s.kind !== "active" || s.uniqueTo !== undefined || s.upgradeOf !== undefined) continue;
    if (!skillAvailable(ctx, s.id) || !firesIn(s.trigger, position, distance)) continue;
    const { segment } = s.trigger;
    if (segment !== undefined && !course.segments.some((g) => g.type === segment)) continue;
    works.push(s.id);
  }
  works.sort();
  const top = hintCap(ctx);
  const fresh = works.filter((w) => whiteGains(ctx, d, w, top));
  return fresh.length > 0 ? fresh : works.filter((w) => goldGains(ctx, d, w, top));
}

/**
 * The technique this optional race teaches her, by its white, or undefined when it teaches none:
 * `stepPm` ‰ off the white, until she learns it, and off its gold, which that hint also unlocks. What
 * is not in her repertoire opens for this season only and never goes into her box (ADR-0042). Its
 * own stream, `${seed}/rival-hint/${turn}`: no draw of the season moves.
 */
export function teachRivalHint(
  ctx: SimContext,
  d: Draft,
  result: Pick<RaceResultEntry, "place" | "position">,
  course: Course,
): string | undefined {
  const K = rivalHintOf(ctx, d);
  if (K === undefined || result.place > K.places) return undefined;
  const pool = rivalHintPool(ctx, d, course, result.position);
  if (pool.length === 0) return undefined;
  const white = pool[new Rng(`${d.seed}/rival-hint/${d.turn}`).nextInt("training", pool.length)];
  if (white === undefined) return undefined;
  const gold = goldFor(ctx, white);
  const opened = [white, ...(gold === undefined ? [] : [gold])].filter(
    (id) => !offered(ctx, d, id),
  );
  if (opened.length > 0) d.inheritedSkills = [...(d.inheritedSkills ?? []), ...opened];
  if (whiteGains(ctx, d, white, hintCap(ctx))) raiseHint(ctx, d, white, K.stepPm, "add");
  if (gold !== undefined && !d.learnedSkills.includes(gold))
    raiseHint(ctx, d, gold, K.stepPm, "add");
  return white;
}
