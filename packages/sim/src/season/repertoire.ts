import type { Repertoire, RunInput, SeasonState } from "@falconess/schema";
import type { Draft, SimContext } from "./context.js";
import { skillAvailable } from "./workshop.js";

/**
 * ADR-0042: each Falconess works with her own repertoire, five to eight generic whites and their
 * golds, instead of every skill of the ruleset. All of it sits behind a mark on the season's
 * `start`: without the mark nothing here changes anything, also when the content brings
 * repertoires, so a season saved before replays as it was played.
 */

type StartInput = Extract<RunInput, { kind: "start" }>;
type Marked = Pick<SeasonState, "falconessId" | "repertoire">;

/**
 * The start of a new season, with the mark when the content brings her repertoire; the same start
 * when it does not. The one place that sets it. The mark goes last: the box hashes the inputs with
 * their keys in the schema's order (`stableInputsHash`).
 */
export function withRepertoire(ctx: Pick<SimContext, "content">, start: StartInput): StartInput {
  if (ctx.content.getFalconess(start.falconessId).repertoire === undefined) return start;
  const { repertoire: _, ...rest } = start;
  return { ...rest, repertoire: true };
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

/** The whites of her kit (ADR-0028 §8): her repertoire's with the mark, else her `skillKit`. */
export function kitWhitesOf(ctx: SimContext, state: Marked): readonly string[] {
  const mine = repertoireOf(ctx, state);
  return mine?.kit ?? ctx.content.getFalconess(state.falconessId).skillKit ?? [];
}

/**
 * Whether her season teaches `skillId` as far as her repertoire goes: true without the mark, and
 * for a unique, which keeps its own rules. A generic one is hers when it is one of her whites or
 * the gold of one, or when a box opened it. It says nothing of the ruleset (`skillAvailable`).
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
