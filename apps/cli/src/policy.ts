import {
  type ActiveSkill,
  type Course,
  courseLength,
  DEFAULT_POSITION,
  type Distance,
  type FalconessStats,
  type Position,
  type RunInput,
  type SeasonState,
  type TrainingKind,
  type WorkshopOp,
} from "@falconess/schema";
import {
  actionBlock,
  crewSyncOf,
  distanceOfLength,
  type FlightConstants,
  firesIn,
  flightOf,
  goldUnlocked,
  hangarManufacturers,
  inSync,
  kitOf,
  learnCap,
  lowestStat,
  offered,
  RULESET_V1,
  RULESET_V2,
  type Ruleset,
  resolveFrameBuild,
  type SimContext,
  seasonGoalsOf,
  skillAvailable,
  skillCost,
  statCap,
  trainingGain,
  trainingRisk,
  upgradeAllows,
} from "@falconess/sim";

/**
 * Hangar of the reference seasons (`sim:season-batch` and S7 of `sim:batch`): one generic frame per
 * style, so `startSeason` equips the one matching each Falconess's preferred style.
 */
export const REFERENCE_HANGAR: readonly string[] = ["shiden", "mule", "nimbus", "falke"];

/** Rest at this fatigue or above (below the season's forced rest at 80). */
export const REST_AT_FATIGUE = 60;

/**
 * Repair when the equipped frame's durability is below this share (‰) of its maximum (risk R8:
 * durability persists between goal races, ADR-0003 D35). Half the maximum leaves room for one
 * more race of normal wear, so the policy spends a turn only on a frame a race actually wore down.
 */
export const REPAIR_BELOW_PM = 500;

/** True when the equipped frame's persisted durability is under `REPAIR_BELOW_PM` of its maximum. */
export function needsRepair(ctx: SimContext, state: SeasonState): boolean {
  const frameId = state.equippedFrame;
  const max = resolveFrameBuild(
    ctx.content,
    frameId,
    state.installedParts,
    state.frameQuirks[frameId] ?? [],
  ).durabilityMax;
  const current = state.frameDurability[frameId] ?? max;
  return current * 1000 < REPAIR_BELOW_PM * max;
}

/** The distance a course is raced at. */
const distanceOf = (F: FlightConstants, course: Course): Distance =>
  distanceOfLength(F, courseLength(course) * 1000);

/** The position a goal race runs in when the week's input names none (ADR-0008): her wings'. */
const wingsPosition = (ctx: SimContext, state: SeasonState): Position =>
  DEFAULT_POSITION[ctx.content.getFrame(state.equippedFrame).style];

/**
 * Whether `skill` can fire in a goal race on `course`: one with a `segment` needs a segment of its
 * type there. In a season with a repertoire (ADR-0042) its position and distance count too
 * (`firesIn`, the race's own rule), so she never pays for one the race would leave out; without the
 * mark she still buys those, as v1-v4 and the v5 seasons before it did.
 */
export function canFire(
  ctx: SimContext,
  state: SeasonState,
  skill: ActiveSkill,
  course: Course,
  position: Position,
): boolean {
  const { segment } = skill.trigger;
  if (segment !== undefined && !course.segments.some((s) => s.type === segment)) return false;
  const F = flightOf(ctx.ruleset);
  if (state.repertoire !== true || F === null) return true;
  return firesIn(skill.trigger, position, distanceOf(F, course));
}

/**
 * The generic actives worth learning now (ADR-0005 «Pasada 2», decision 2): actives no Falconess
 * owns (`uniqueTo` unset) that are not learned yet and whose trigger can fire on a goal course
 * still ahead (goal turn ≥ the state's turn), run in `position` (`canFire`). Cheapest first, ties by
 * id; with the kit rules on (v5, ADR-0028 §8) the hinted ones (her kit, a crew, a box) come first
 * and a gold she has no hint for is left out. In a season with a repertoire (ADR-0042) only what
 * her workshop teaches her (`offered`). Empty after the last goal race.
 */
export function usefulGenericActives(
  ctx: SimContext,
  state: SeasonState,
  position: Position = bestLetterPosition(ctx, state),
): ActiveSkill[] {
  const courses = seasonGoalsOf(ctx, state)
    .filter((g) => g.turn >= state.turn)
    .map((g) => ctx.content.getCourse(g.courseId));
  if (courses.length === 0) return [];
  const out: ActiveSkill[] = [];
  for (const skill of ctx.content.skills.values()) {
    if (skill.kind !== "active" || skill.uniqueTo !== undefined) continue;
    // ADR-0028 §7: only the skills of her ruleset; ADR-0042: hers and what her boxes opened
    if (!skillAvailable(ctx, skill.id) || !offered(ctx, state, skill.id)) continue;
    if (state.learnedSkills.includes(skill.id)) continue;
    // §7: a gold over a white she has, never a white already upgraded
    if (!upgradeAllows(ctx, state.learnedSkills, skill.id)) continue;
    // §8 (F-8c): a gold she has no hint for is locked
    if (!goldUnlocked(ctx, state, skill.id)) continue;
    if (!courses.some((c) => canFire(ctx, state, skill, c, position))) continue;
    // at the price she pays: a box's discount comes off (ADR-0020)
    out.push({ ...skill, cost: skillCost(ctx, state, skill.id) });
  }
  // §8 (F-8c): with the kit rules on, what her kit and her hints bring goes first
  const kit = kitOf(ctx);
  const kitFirst = kit.kitHintPm > 0 || kit.goldNeedsHint;
  const first = (s: ActiveSkill) => (kitFirst && state.skillHints?.[s.id] !== undefined ? 0 : 1);
  return out.sort(
    (a, b) => first(a) - first(b) || a.cost - b.cost || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

/**
 * F-10 D3 (owner 2026-12-20, «gasto al final en la política»): with the kit rules on (v5), in the
 * last goal's week nothing is left to save for, so she buys every useful skill she can pay instead
 * of stopping at the first she cannot (the hinted one she was saving for). v1-v4 keep stopping.
 */
function spendsAllNow(ctx: SimContext, state: SeasonState): boolean {
  const kit = kitOf(ctx);
  if (kit.kitHintPm <= 0 && !kit.goldNeedsHint) return false;
  const turns = seasonGoalsOf(ctx, state).map((g) => g.turn);
  return turns.length > 0 && state.turn === Math.max(...turns);
}

/**
 * What the policy learns at the workshop now: the useful generic actives in cheapest-first order
 * while the skill points last, up to the learn cap (`learnCap`: `maxLearnedSkills` plus the
 * build's skill slots, the unique skill included). A gold takes its white's place and needs no room
 * (ADR-0028 §7). Empty when the cheapest one is unaffordable or the cap is reached with no gold. With the v1 economy (5 points per simulator session, generic actives 60-150)
 * the lowest-stat training ends a season with 25-50 points, so the rule never fires in the
 * reference seasons (ADR-0005 «Pasada 2»).
 */
export function skillsToLearn(ctx: SimContext, state: SeasonState, position?: Position): string[] {
  let points = state.skillPoints;
  let room = learnCap(ctx, state) - state.learnedSkills.length;
  const out: string[] = [];
  const spendAll = spendsAllNow(ctx, state);
  for (const skill of usefulGenericActives(ctx, state, position)) {
    // ADR-0028 §7: a gold takes its white's place and needs no room
    const gold = skill.upgradeOf !== undefined;
    if (skill.cost > points) {
      if (spendAll) continue;
      break;
    }
    if (!gold && room <= 0) continue;
    points -= skill.cost;
    if (!gold) room -= 1;
    out.push(skill.id);
  }
  return out;
}

/** The training whose main stat is the lowest (ties: the first in `STAT_ORDER`). */
export function lowestStatTraining(stats: FalconessStats): TrainingKind {
  switch (lowestStat(stats)) {
    case "agility":
      return "train:agility";
    case "stamina":
      return "train:stamina";
    case "technique":
      return "train:technique";
    case "courage":
      return "train:risk-flight";
    case "intelligence":
      return "train:simulator";
  }
}

/**
 * ADR-0018: the most `workshop:visit` inputs a policy makes in one week. A visit does not end the
 * week, so a policy that kept visiting would never play it; one visit learns everything she pays.
 */
export const MAX_VISITS_PER_TURN = 1;

/** The `workshop:visit` inputs already made this week. */
function visitsThisTurn(state: SeasonState): number {
  return state.log.filter((e) => e.turn === state.turn && e.input?.kind === "workshop:visit")
    .length;
}

/**
 * The workshop visit every policy makes: repair a worn frame, learn the useful generic actives.
 * On a ruleset with `workshopVisit` (v3, ADR-0018) it is a visit that does not spend the week, with
 * only the skills (no wear to repair, and no policy swaps wings), made when there is something to
 * learn and at most `MAX_VISITS_PER_TURN` times a week. `position` is where the policy runs her
 * goal races.
 */
function workshopVisit(
  ctx: SimContext,
  state: SeasonState,
  position: Position,
): RunInput | undefined {
  const skills = skillsToLearn(ctx, state, position);
  if (ctx.ruleset.season.workshopVisit) {
    if (skills.length === 0 || visitsThisTurn(state) >= MAX_VISITS_PER_TURN) return undefined;
    return {
      kind: "workshop:visit",
      ops: skills.slice(0, 8).map((skillId) => ({ op: "learn-skill", skillId })),
    };
  }
  const learn: WorkshopOp[] = skills.map((skillId) => ({ op: "learn-skill", skillId }));
  if (needsRepair(ctx, state)) return { kind: "workshop", ops: [{ op: "repair" }, ...learn] };
  if (learn.length > 0) return { kind: "workshop", ops: learn };
  return undefined;
}

/**
 * Lowest-stat policy (tools/policies in the brief; the reference of ruleset v1): option 0 on an
 * event; a workshop visit to repair a worn frame and to learn every useful generic active the skill
 * points pay for (`skillsToLearn`, one visit does both); rest when tired; otherwise train the
 * lowest stat (BRIEF §12 metric 7). It never goes on an outing: under v1 the forced rest at
 * fatigue 80 is its safety net.
 */
export function lowestStatPolicy(ctx: SimContext, state: SeasonState): RunInput {
  if (state.pendingEvent) return { kind: "event:choose", option: 0 };
  const visit = workshopVisit(ctx, state, wingsPosition(ctx, state));
  if (visit) return visit;
  if (state.fatigue >= REST_AT_FATIGUE) return { kind: "rest" };
  return { kind: lowestStatTraining(state.stats) };
}

export type CarefulOptions = {
  /** Rest (or go out) once the next training's failure chance passes this, per-mille. */
  readonly maxFailPm: number;
  /** Go out whenever mood is below this. */
  readonly moodFloor: number;
};

/**
 * The careful player of the v2 study (`.work/design2/fatiga-animo.md` §4, «cuidadosa» f0 m1): rest
 * or go out before the failure chance rises, go out when mood is below +1.
 */
export const CAREFUL: CarefulOptions = { maxFailPm: 0, moodFloor: 1 };

/** Mood at the top of the scale: an outing would add nothing. */
const MOOD_TOP = 2;

/**
 * Careful policy (the reference of ruleset v2, ADR-0006 «Métrica 7»): option 0 on an event and
 * the same workshop visit as `lowestStatPolicy`. Then it looks at the lowest stat's training and
 * its failure chance from the sim (`trainingRisk`, the vigor before training). Over
 * `maxFailPm` (and over what that training risks fresh, so a risk flight's fixed chance never
 * blocks it) it recovers instead: an outing when mood is below the top and the outing's vigor
 * brings the chance back down, else a rest. It also goes out when mood is below `moodFloor`.
 * Otherwise it trains the lowest stat. A training the ruleset would turn into a forced rest
 * (v1 only) is replaced by a rest.
 */
export function carefulPolicy(
  ctx: SimContext,
  state: SeasonState,
  opts: CarefulOptions = CAREFUL,
): RunInput {
  if (state.pendingEvent) return { kind: "event:choose", option: 0 };
  const visit = workshopVisit(ctx, state, wingsPosition(ctx, state));
  if (visit) return visit;
  const target = lowestStatTraining(state.stats);
  const R = ctx.ruleset;
  const risk = trainingRisk(R, state.fatigue, target, state.stats.courage).failPm;
  const fresh = trainingRisk(R, 0, target, state.stats.courage).failPm;
  if ((risk > opts.maxFailPm && risk > fresh) || actionBlock(R, state, target) === "forced-rest") {
    const after = Math.max(0, state.fatigue + R.season.fatigueCost.outing);
    const riskAfter = trainingRisk(R, after, target, state.stats.courage).failPm;
    const outingHelps = riskAfter <= opts.maxFailPm || riskAfter <= fresh;
    if (state.mood < MOOD_TOP && outingHelps && after < R.season.forcedRestAt)
      return { kind: "outing" };
    return { kind: "rest" };
  }
  if (state.mood < opts.moodFloor) return { kind: "outing" };
  return { kind: target };
}

/**
 * What a build asks of each stat the attentive player trains, as ‰ of her Agility (the pillar,
 * 1000): she trains the stat furthest below its share (Agility when none is). 0 = never trained
 * on purpose. Intelligence is not here: it comes from the simulator weeks.
 */
export type BuildTargets = {
  readonly stamina: number;
  readonly technique: number;
  readonly courage: number;
};

/**
 * Stamina the attentive player builds for the longest goal still ahead, ‰ of Agility (owner
 * 2026-11-10: the goals push the build; a Long goal asks for Stamina, a Sprint one barely does).
 */
export const STAMINA_FOR_DISTANCE: Readonly<Record<Distance, number>> = {
  sprint: 450,
  mile: 550,
  medium: 700,
  long: 850,
};

/** The rest of the attentive build: Technique comes half from Agility training, Courage half from Stamina. */
export const ATTENTIVE_TECHNIQUE = 550;
export const ATTENTIVE_COURAGE = 400;

/** Distance order, short to long. */
const DISTANCE_ORDER: readonly Distance[] = ["sprint", "mile", "medium", "long"];

/**
 * The longest distance among her goals still ahead (all goals after the last one), or undefined
 * on a ruleset without distances (v1, v2).
 */
export function longestGoalDistance(ctx: SimContext, state: SeasonState): Distance | undefined {
  const F = flightOf(ctx.ruleset);
  if (F === null) return undefined;
  const goals = seasonGoalsOf(ctx, state);
  const ahead = goals.filter((g) => g.turn >= state.turn);
  let best = -1;
  for (const g of ahead.length > 0 ? ahead : goals) {
    best = Math.max(best, DISTANCE_ORDER.indexOf(distanceOf(F, ctx.content.getCourse(g.courseId))));
  }
  return DISTANCE_ORDER[best];
}

/**
 * Her Technique and Courage shares: `ATTENTIVE_TECHNIQUE` and `ATTENTIVE_COURAGE`, or a balance
 * draft's own (`attentive` on the ruleset, apps/cli/src/balance/drafts.ts), read by shape.
 */
export function attentiveShares(R: Ruleset): { technique: number; courage: number } {
  const out = { technique: ATTENTIVE_TECHNIQUE, courage: ATTENTIVE_COURAGE };
  if (!("attentive" in R)) return out;
  const a: unknown = R.attentive;
  if (typeof a !== "object" || a === null) throw new Error("ruleset.attentive is not an object");
  for (const k of ["technique", "courage"] as const) {
    const v: unknown = k in a ? Reflect.get(a, k) : out[k];
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 2000)
      throw new Error(`ruleset.attentive.${k} must be an integer in [0, 2000]`);
    out[k] = v;
  }
  return out;
}

/** The build her goals ask for (the intended build): Stamina by the longest goal ahead. */
export function intendedBuild(ctx: SimContext, state: SeasonState): BuildTargets {
  const d = longestGoalDistance(ctx, state) ?? "medium";
  return { stamina: STAMINA_FOR_DISTANCE[d], ...attentiveShares(ctx.ruleset) };
}

/** The off-build of the season study: all Agility, no Stamina, whatever her goals ask. */
export function agilityOnlyBuild(): BuildTargets {
  return { stamina: 0, technique: ATTENTIVE_TECHNIQUE, courage: ATTENTIVE_COURAGE };
}

/** The training of the stat furthest below its share of Agility (ties: Agility, Stamina, Technique, Courage). */
export function buildTraining(stats: FalconessStats, build: BuildTargets): TrainingKind {
  const agi = Math.max(1, stats.agility);
  let pick: TrainingKind = "train:agility";
  let worst = 1000; // Agility's own share
  const rows: [TrainingKind, number, number][] = [
    ["train:stamina", stats.stamina, build.stamina],
    ["train:technique", stats.technique, build.technique],
    ["train:risk-flight", stats.courage, build.courage],
  ];
  for (const [kind, value, target] of rows) {
    if (target <= 0) continue;
    // her share of the target, ‰ (1000 = on target), compared on Agility's scale
    const share = Math.floor((value * 1_000_000) / (agi * target));
    if (share < worst) {
      worst = share;
      pick = kind;
    }
  }
  return pick;
}

/** Her best position letter (ties: her preferred position, then lead, pack, stalk, closer). */
export function bestLetterPosition(ctx: SimContext, state: SeasonState): Position {
  const f = ctx.content.getFalconess(state.falconessId);
  const order: Position[] = [f.preferredPosition, "lead", "pack", "stalk", "closer"];
  const rank = (p: Position) => "SABCDEFG".indexOf(state.positionAptitude[p]);
  let best = order[0] ?? "lead";
  for (const p of order) if (rank(p) < rank(best)) best = p;
  return best;
}

/** The action of the last week played (event choices and workshop visits skipped), if any. */
function lastWeekKind(state: SeasonState): string | undefined {
  for (let i = state.log.length - 1; i >= 0; i--) {
    const kind = state.log[i]?.input?.kind;
    if (kind !== undefined && kind !== "event:choose" && kind !== "workshop:visit") return kind;
  }
  return undefined;
}

export type AttentiveOptions = {
  /** Rest once vigor adds this to the next training's failure chance, ‰ (vigor ≈ 35). */
  readonly restAtFailPm: number;
  /**
   * Use the simulator from this fatigue (vigor 55 or less), never two weeks running: a lighter week
   * that earns skill points and gives back a little vigor.
   */
  readonly simulatorFromFatigue: number;
  /** Go out when mood is below this. */
  readonly moodFloor: number;
  /**
   * Learn at the workshop on a light week (instead of the simulator) once she can pay this many
   * useful skills: the visit costs the week. Not used on a ruleset with `workshopVisit` (v3,
   * ADR-0018), where the visit is free and she learns as soon as she can pay.
   */
  readonly learnAtOnce: number;
};

/** The attentive player's habits (owner's playtest 2026-11-10: rests at vigor ≈ 20-40, ~12 simulator weeks). */
export const ATTENTIVE: AttentiveOptions = {
  restAtFailPm: 100,
  simulatorFromFatigue: 45,
  moodFloor: 0,
  learnAtOnce: 2,
};

/**
 * Attentive policy («jugadora atenta», owner's feedback 2026-11-10): trains like a sensible human.
 * Option 0 on an event and the same workshop visit as the other policies (repair, learn every
 * useful generic active she can pay; on v3 a free visit as soon as she can pay, ADR-0018). Then:
 * rest when the next training fails `restAtFailPm` ‰ or more (or the ruleset would force a rest); go out when mood is below `moodFloor`; a tired but not
 * exhausted week (fatigue ≥ `simulatorFromFatigue`) goes to the simulator, which restores vigor and
 * earns skill points; otherwise train the stat of `build` furthest below its share of Agility (the
 * pillar). A goal race week runs in her best position letter.
 */
export function attentivePolicy(
  ctx: SimContext,
  state: SeasonState,
  build: BuildTargets = intendedBuild(ctx, state),
  opts: AttentiveOptions = ATTENTIVE,
): RunInput {
  if (state.pendingEvent) return { kind: "event:choose", option: 0 };
  const R = ctx.ruleset;
  const position = bestLetterPosition(ctx, state);
  // ADR-0018: with a free visit she learns as soon as she can pay, and keeps her week
  if (R.season.workshopVisit || needsRepair(ctx, state)) {
    const visit = workshopVisit(ctx, state, position);
    if (visit) return visit;
  }
  const raceWeek = seasonGoalsOf(ctx, state).some((g) => g.turn === state.turn);
  const withPosition = (input: RunInput): RunInput =>
    raceWeek &&
    flightOf(R) !== null &&
    input.kind !== "event:choose" &&
    input.kind !== "start" &&
    input.kind !== "workshop:visit"
      ? { ...input, position }
      : input;
  const target = buildTraining(state.stats, build);
  // what vigor adds to the chance: a risk flight's fixed chance never sends her to rest
  const risk =
    trainingRisk(R, state.fatigue, target, state.stats.courage).failPm -
    trainingRisk(R, 0, target, state.stats.courage).failPm;
  if (risk >= opts.restAtFailPm || actionBlock(R, state, target) === "forced-rest")
    return withPosition({ kind: "rest" });
  if (state.mood < opts.moodFloor) return withPosition(outingInput(ctx, state));
  if (state.fatigue >= opts.simulatorFromFatigue && lastWeekKind(state) !== "train:simulator") {
    // v1/v2: a visit costs the week, so she learns on a light week once she can pay `learnAtOnce`
    // skills (v3 has visited above already)
    const visit =
      !R.season.workshopVisit && skillsToLearn(ctx, state).length >= opts.learnAtOnce
        ? workshopVisit(ctx, state, position)
        : undefined;
    return withPosition(visit ?? { kind: "train:simulator" });
  }
  return withPosition({ kind: crewTraining(ctx, state, build, target) });
}

/** The stat each crew-chosen training raises (the Simulator stays a vigor decision). */
const CREW_STAT: Partial<Record<TrainingKind, keyof FalconessStats>> = {
  "train:agility": "agility",
  "train:stamina": "stamina",
  "train:technique": "technique",
};

/** Whether a stat is still below its share of the build (Agility always, under her cap). */
function stillNeeded(
  ctx: SimContext,
  state: SeasonState,
  build: BuildTargets,
  kind: TrainingKind,
): boolean {
  const stat = CREW_STAT[kind];
  if (!stat || state.stats[stat] >= statCap(ctx.ruleset, state)) return false;
  if (stat === "agility") return true;
  const share = stat === "stamina" ? build.stamina : build.technique;
  return state.stats[stat] * 1000 < Math.max(1, state.stats.agility) * share;
}

/**
 * ADR-0016: with sintonía (`crewSync`) the attentive player follows her crews like a support-card
 * player: she leaves her plan for a crew's training when that stat is still needed and it pays
 * clearly more (her plan counts 10 % extra; a crew still below sintonía counts 12 % extra, the
 * bond being an investment). The risk flight keeps its own fixed risk and is never followed.
 * Without `crewSync` she trains her plan, as the v3 measures before ADR-0016.
 */
export function crewTraining(
  ctx: SimContext,
  state: SeasonState,
  build: BuildTargets,
  target: TrainingKind,
): TrainingKind {
  if (!crewSyncOf(ctx)) return target;
  const value = (k: TrainingKind): number => {
    const stat = CREW_STAT[k] ?? (k === "train:risk-flight" ? "courage" : undefined);
    return stat ? trainingGain(ctx, state, k, stat) : 0;
  };
  let best = target;
  let bestValue = value(target) * 1.1;
  for (const k of Object.keys(CREW_STAT) as TrainingKind[]) {
    const crews = state.crewPresence[k] ?? [];
    if (k === target || crews.length === 0 || !stillNeeded(ctx, state, build, k)) continue;
    const building = crews.some((m) => !inSync(ctx, state.bond[m] ?? 0));
    const v = value(k) * (building ? 1.12 : 1);
    if (v > bestValue) {
      best = k;
      bestValue = v;
    }
  }
  return best;
}

/** An outing; with sintonía, with the crew of her hangar closest to it (still under it). */
export function outingInput(ctx: SimContext, state: SeasonState): RunInput {
  if (!crewSyncOf(ctx)) return { kind: "outing" };
  const crew = hangarManufacturers(ctx, state)
    .filter((m) => !inSync(ctx, state.bond[m] ?? 0))
    .sort((a, b) => (state.bond[b] ?? 0) - (state.bond[a] ?? 0) || a.localeCompare(b))[0];
  return crew ? { kind: "outing", manufacturer: crew } : { kind: "outing" };
}

/** The off-build attentive player: same habits, all Agility and no Stamina. */
export function agilityOnlyPolicy(ctx: SimContext, state: SeasonState): RunInput {
  return attentivePolicy(ctx, state, agilityOnlyBuild());
}

/** The season-study policies by name (`sim:season-batch -- --policy`). */
export const POLICIES = {
  referencia: (ctx: SimContext, s: SeasonState) => referencePolicy(ctx, s),
  atenta: (ctx: SimContext, s: SeasonState) => attentivePolicy(ctx, s),
  cuidadosa: (ctx: SimContext, s: SeasonState) => carefulPolicy(ctx, s),
  "solo-agilidad": agilityOnlyPolicy,
  "stat-baja": lowestStatPolicy,
} as const;
export type PolicyName = keyof typeof POLICIES;

/**
 * The reference policy of the run's ruleset (metric 7, B4 of ADR-0010, `sim:season-batch`,
 * `pnpm sim`): ruleset v1 keeps `lowestStatPolicy` and v2 `carefulPolicy` (ADR-0006 «Métrica 7»),
 * so their metrics stay comparable; v3 plays `attentivePolicy` (owner 2026-11-10: the careful
 * player rests so much that rivals tuned to her were trivial for a person playing sensibly).
 */
export function referencePolicy(ctx: SimContext, state: SeasonState): RunInput {
  switch (referencePolicyKind(ctx.ruleset)) {
    case "lowest-stat":
      return lowestStatPolicy(ctx, state);
    case "careful":
      return carefulPolicy(ctx, state);
    case "attentive":
      return attentivePolicy(ctx, state);
  }
}

/** Which policy `referencePolicy` plays on a ruleset (the batch report names it, S7's note). */
export type ReferencePolicyKind = "lowest-stat" | "careful" | "attentive";

export function referencePolicyKind(ruleset: Ruleset): ReferencePolicyKind {
  if (ruleset.version === RULESET_V1.version) return "lowest-stat";
  return ruleset.version === RULESET_V2.version ? "careful" : "attentive";
}
