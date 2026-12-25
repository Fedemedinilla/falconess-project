/**
 * What the week did, shown instead of told (owner 2026-11-13): an injured week's rest, how she
 * slept, a new injury, the mood that moved, the crews she bonded with, the skill points a race paid
 * and the skills she learned, as stamps with chevrons like a training's result. Pure: read from the
 * step's log notes (`stepLog`, as «Lo que pasó» reads them) and its two states.
 */
import { stepLog } from "@falconess/race-view";
import type { ContentIndex } from "@falconess/schema";
import type { Ruleset } from "@falconess/sim";
import type { WeekStep } from "../screens/model/week";
import { crewGold } from "./crewGold";

export type WeekFxKind =
  | "recovery"
  | "sleep-great"
  | "sleep-normal"
  | "sleep-poor"
  | "injury"
  | "mood-up"
  | "mood-down"
  | "bond"
  | "sync"
  | "bond-gold"
  | "points"
  | "skills";

/**
 * One effect: whether it is good news (gold, rising) or bad (blue, falling); the crews of a bond
 * (manufacturer ids), the points a race paid, the skills learned.
 */
export type WeekFx = {
  readonly kind: WeekFxKind;
  readonly good: boolean;
  readonly crews?: readonly string[];
  readonly amount?: number;
  readonly skills?: readonly string[];
};

/**
 * Which effects of a race week (owner 2026-11-13): `action` before the race mode (sleep, injury,
 * bonds, skills: what the action did), `race` back on the menu after it (the mood and the points);
 * `all` on any other week.
 */
export type WeekFxPart = "all" | "action" | "race";

/** The week's effects, in the order they play. */
export function weekFx(
  step: WeekStep,
  ruleset?: Ruleset,
  part: WeekFxPart = "all",
  content?: ContentIndex,
): WeekFx[] {
  const all = weekFxAll(step, ruleset, content);
  if (part === "all") return all;
  const raceKind = (e: WeekFx) => e.kind === "points" || e.kind.startsWith("mood-");
  return all.filter((e) => raceKind(e) === (part === "race"));
}

function weekFxAll(step: WeekStep, ruleset?: Ruleset, content?: ContentIndex): WeekFx[] {
  const { before, after } = step;
  const out: WeekFx[] = [];
  const keys = new Set(stepLog(before, after).notes);
  // an injured week rests whatever the action (O2): no training's result, no sleep roll; it shows
  // as the injury's own news, with any mood change (the action's part of a race week)
  if (keys.has("log.injured")) out.push({ kind: "recovery", good: false });
  if (keys.has("log.vigor.rest.great")) out.push({ kind: "sleep-great", good: true });
  else if (keys.has("log.vigor.rest.normal")) out.push({ kind: "sleep-normal", good: true });
  else if (keys.has("log.vigor.rest.poor")) out.push({ kind: "sleep-poor", good: false });
  if (keys.has("log.train.injury") || keys.has("log.vigor.exhausted"))
    out.push({ kind: "injury", good: false });
  const mood = after.mood - before.mood;
  if (mood > 0) out.push({ kind: "mood-up", good: true });
  else if (mood < 0) out.push({ kind: "mood-down", good: false });
  const crews = Object.keys(after.bond)
    .filter((id) => (after.bond[id] ?? 0) > (before.bond[id] ?? 0))
    .sort();
  // a training's bonds show on its own result (the training screen), with its other «+N»
  const trained = step.input.kind.startsWith("train:");
  if (crews.length > 0 && !trained) out.push({ kind: "bond", good: true, crews });
  // ADR-0016: a crew reached sintonía this week (after a training too: it is a milestone)
  const minBond = ruleset?.season.crewSync?.minBond;
  if (minBond !== undefined) {
    const synced = crews.filter(
      (id) => (before.bond[id] ?? 0) < minBond && (after.bond[id] ?? 0) >= minBond,
    );
    if (synced.length > 0) out.push({ kind: "sync", good: true, crews: synced });
  }
  // F-10.7b (ADR-0028 §8): a crew whose bond reached the top this week taught a gold (after a
  // training too: it is a milestone), the one the log names with her repertoire (ADR-0042); no
  // notice if she had already learned it or nothing was left to teach
  if (ruleset !== undefined && content !== undefined) {
    const max = ruleset.season.bondMax;
    const taught = crews.flatMap((id) => {
      if ((before.bond[id] ?? 0) >= max || (after.bond[id] ?? 0) < max) return [];
      const g = crewGold({ ruleset, content }, after, id);
      return g && g.status !== "none" && !before.learnedSkills.includes(g.gold)
        ? [{ id, gold: g.gold }]
        : [];
    });
    if (taught.length > 0)
      out.push({
        kind: "bond-gold",
        good: true,
        crews: taught.map((t) => t.id),
        skills: taught.map((t) => t.gold),
      });
  }
  // a goal race pays points by place (the Simulator's show on the training screen already); an
  // optional one says its prize on the race's result, points and stats together (ADR-0045)
  const race =
    after.raceResults.length > before.raceResults.length ? after.raceResults.at(-1) : undefined;
  const paid =
    race && !race.optional ? (ruleset?.season.skillPointsByPlace?.[race.place - 1] ?? 0) : 0;
  if (paid > 0) out.push({ kind: "points", good: true, amount: paid });
  const learned = after.learnedSkills.filter((id) => !before.learnedSkills.includes(id));
  if (learned.length > 0) out.push({ kind: "skills", good: true, skills: learned });
  return out;
}
