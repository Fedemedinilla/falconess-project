import type { Position, Repertoire, RunInput, SeasonState } from "@falconess/schema";
import type { Draft, SimContext } from "./context.js";
import { goldFor, goldOf, goldUnlocked, hintCap, skillAvailable } from "./workshop.js";

/**
 * ADR-0042: each Falconess works with her own repertoire, five to eight generic whites and their
 * golds, instead of every skill of the ruleset. All of it sits behind a mark on the season's
 * `start`: without the mark nothing here changes anything, also when the content brings
 * repertoires, so a season saved before replays as it was played.
 */

type StartInput = Extract<RunInput, { kind: "start" }>;
type Marked = Pick<SeasonState, "falconessId" | "repertoire">;

/**
 * The start of a new season, with its marks (`repertoire`, ADR-0043's `bondByPosition` and ADR-0045's `optionalRaces`) when
 * the content brings her repertoire; the same start when it does not. The one place that sets them.
 * They go last: the box hashes the inputs with
 * their keys in the schema's order (`stableInputsHash`).
 */
export function withRepertoire(ctx: SimContext, start: StartInput): StartInput {
  if (ctx.content.getFalconess(start.falconessId).repertoire === undefined) return start;
  const {
    repertoire: _,
    bondByPosition: __,
    optionalRaces: ___,
    leanStats,
    companions,
    shortEvents,
    rivalHints,
    wideRepertoire,
    ...rest
  } = start;
  const races =
    ctx.content.raceOffers !== undefined && ctx.ruleset.season.optionalRaces !== undefined;
  return {
    ...rest,
    repertoire: true,
    bondByPosition: true,
    ...(races ? { optionalRaces: true as const } : {}),
    // ADR-0046, ADR-0047, ADR-0051, ADR-0053 and ADR-0054: not set here; a start that carries them keeps the order
    ...(leanStats === undefined ? {} : { leanStats }),
    ...(companions === undefined ? {} : { companions }),
    ...(shortEvents === undefined ? {} : { shortEvents }),
    ...(rivalHints === undefined ? {} : { rivalHints }),
    ...(wideRepertoire === undefined ? {} : { wideRepertoire }),
  };
}

/**
 * The repertoire that rules a season (or its `start`): undefined without the mark. A mark with no
 * repertoire to read is an error, never a season without one: it would sell what it should not.
 */
export function repertoireOf(ctx: SimContext, state: Marked): Repertoire | undefined {
  if (state.repertoire !== true) return undefined;
  const mine = ctx.content.getFalconess(state.falconessId).repertoire;
  if (mine === undefined)
    throw new Error(`ruleset ${ctx.ruleset.version} has no repertoire for ${state.falconessId}`);
  return mine;
}

/**
 * The repertoire a season starts with. A skill the ruleset retired is an error here: `withCalendar`
 * does not see those, and what she knows from the start never goes through the workshop's checks.
 */
export function startingRepertoire(ctx: SimContext, input: StartInput): Repertoire | undefined {
  const mine = repertoireOf(ctx, input);
  const retired = mine?.whites.find((id) => !skillAvailable(ctx, id));
  if (retired !== undefined)
    throw new Error(
      `repertoire of ${input.falconessId}: ${retired} is not in ruleset ${ctx.ruleset.version}`,
    );
  return mine;
}

/** The whites of her kit (ADR-0028 §8): her repertoire's with the mark, else her `skillKit`. */
export function kitWhitesOf(ctx: SimContext, state: Marked): readonly string[] {
  const mine = repertoireOf(ctx, state);
  return mine?.kit ?? ctx.content.getFalconess(state.falconessId).skillKit ?? [];
}

/**
 * Whether her season teaches `skillId` as far as her repertoire goes: true without the mark, and
 * for a unique, which keeps its own rules. A generic one is hers when it is one of her whites or
 * the gold of one, or when a box or a rival (ADR-0053) opened it. It says nothing of the ruleset (`skillAvailable`).
 */
export function offered(
  ctx: SimContext,
  state: Marked & Pick<SeasonState, "inheritedSkills">,
  skillId: string,
): boolean {
  const mine = repertoireOf(ctx, state);
  if (mine === undefined) return true;
  const skill = ctx.content.skills.get(skillId);
  if (skill?.uniqueTo !== undefined) return true;
  return (
    mine.whites.includes(skill?.upgradeOf ?? skillId) ||
    state.inheritedSkills?.includes(skillId) === true
  );
}

/**
 * At the start, before her kit's hints, when `skillHints` holds only what the boxes brought: the
 * generic skills outside her repertoire that they open for this season. A white opens itself and
 * not its gold; a gold opens its white too, with no discount of its own. A skill the content or the
 * ruleset does not have opens nothing. With nothing from outside the field is not written.
 */
export function openInherited(ctx: SimContext, d: Draft): void {
  const mine = repertoireOf(ctx, d);
  if (mine === undefined) return;
  const opened = new Set<string>();
  for (const id of Object.keys(d.skillHints ?? {})) {
    const skill = ctx.content.skills.get(id);
    if (skill?.kind !== "active" || skill.uniqueTo !== undefined) continue;
    if (!skillAvailable(ctx, id) || mine.whites.includes(skill.upgradeOf ?? id)) continue;
    if (skill.upgradeOf !== undefined) opened.add(skill.upgradeOf);
    opened.add(id);
  }
  if (opened.size > 0) d.inheritedSkills = [...opened];
}

/** Whether a hint on her white still gains something: not learned, nor its gold, and under `top`. */
export function whiteGains(ctx: SimContext, d: Draft, white: string, top: number): boolean {
  if (d.learnedSkills.includes(white)) return false;
  if (goldOf(ctx, d.learnedSkills, white) !== undefined) return false;
  return (d.skillHints?.[white] ?? 0) < top;
}

/** Whether a hint on her white's gold still gains something: it exists, not learned, under `top`. */
export function goldGains(ctx: SimContext, d: Draft, white: string, top: number): boolean {
  const gold = goldFor(ctx, white);
  if (gold === undefined || d.learnedSkills.includes(gold)) return false;
  return (d.skillHints?.[gold] ?? 0) < top;
}

/**
 * The families a crew draws its hint from (ADR-0028 §8), by their whites: its own list, `families`,
 * without the mark. With it, the first of these that has any where a hint still gains something:
 * its families that are hers, hers with a gold, her whites that she has not learned.
 */
export function crewHintPool(
  ctx: SimContext,
  d: Draft,
  families: readonly string[],
): readonly string[] {
  const mine = repertoireOf(ctx, d);
  if (mine === undefined) return families;
  const top = hintCap(ctx);
  const gains = (w: string) => whiteGains(ctx, d, w, top) || goldGains(ctx, d, w, top);
  const own = families.filter((w) => mine.whites.includes(w) && gains(w));
  if (own.length > 0) return own;
  const withGold = mine.whites.filter((w) => goldFor(ctx, w) !== undefined && gains(w));
  if (withGold.length > 0) return withGold;
  return mine.whites.filter((w) => whiteGains(ctx, d, w, top));
}

/** Whether a crew's hint goes to the white too: always without the mark, else until she learns it. */
export function crewHintsWhite(ctx: SimContext, d: Draft, white: string): boolean {
  return repertoireOf(ctx, d) === undefined || whiteGains(ctx, d, white, hintCap(ctx));
}

/**
 * Her best position letter (ties: her preferred position, then lead, pack, stalk, closer). A rule
 * of the season since ADR-0043, not only the reference player's: changing it moves saved seasons.
 */
export function bestLetterPosition(
  ctx: SimContext,
  state: Pick<SeasonState, "falconessId" | "positionAptitude">,
): Position {
  const f = ctx.content.getFalconess(state.falconessId);
  const order: Position[] = [f.preferredPosition, "lead", "pack", "stalk", "closer"];
  const rank = (p: Position) => "SABCDEFG".indexOf(state.positionAptitude[p]);
  let best = f.preferredPosition;
  for (const p of order) if (rank(p) < rank(best)) best = p;
  return best;
}

/** Whether a gold can fire in `position`: its trigger names that one or none. */
function firesInPosition(ctx: SimContext, gold: string, position: Position): boolean {
  const skill = ctx.content.getSkill(gold);
  if (skill.kind !== "active") return false;
  const { runningPosition } = skill.trigger;
  return runningPosition === undefined || runningPosition === position;
}

/**
 * The gold a crew teaches when her bond with it reaches the top (ADR-0028 §8): its own, `gold`,
 * without the mark. With it, its own if it is hers and `pm` ‰ still gains her something; else
 * another gold of hers that gains, the locked ones before the open ones, in her whites' order.
 * With `bondByPosition` (ADR-0043) that whole order runs first over the golds that fire in her best
 * position; the rest only when none of those gains.
 */
export function bondGoldFor(
  ctx: SimContext,
  d: Draft,
  gold: string | undefined,
  pm: number,
): string | undefined {
  const mine = repertoireOf(ctx, d);
  if (mine === undefined || gold === undefined) return gold;
  const top = Math.min(hintCap(ctx), pm);
  const gaining = mine.whites
    .filter((w) => goldGains(ctx, d, w, top))
    .flatMap((w) => goldFor(ctx, w) ?? []);
  const position = d.bondByPosition === true ? bestLetterPosition(ctx, d) : undefined;
  const firing =
    position === undefined ? [] : gaining.filter((g) => firesInPosition(ctx, g, position));
  const golds = firing.length > 0 ? firing : gaining;
  if (golds.includes(gold)) return gold;
  return golds.find((g) => !goldUnlocked(ctx, d, g)) ?? golds[0];
}
