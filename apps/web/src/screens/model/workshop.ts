/**
 * The workshop as a plan: the frame to equip, the parts to have installed, a repair, Boneyard
 * rerolls and skills to learn, turned into ONE `workshop` input (its ops in an order the sim
 * accepts). The numbers the panel shows come from the sim: builds from `resolveFrameBuild`,
 * the part slots from `installPart`, durability from `maxDurability`, the learn cap from
 * `learnCap` and the reroll costs from `rerollCost`, each asked about the planned state.
 *
 * The checks here only grey out what the sim would refuse; the sim still validates the input and
 * its WorkshopError is shown if it does.
 */
import type {
  ActiveSkill,
  Aptitude,
  BlackBox,
  Distance,
  PartType,
  Position,
  RacePhase,
  RunInput,
  SeasonState,
  Skill,
  WorkshopOp,
  WorkshopVisitOp,
} from "@falconess/schema";
import {
  canLearnForeignUnique,
  type FrameBuild,
  goldFor,
  goldUnlocked,
  installPart,
  kitOf,
  kitWhitesOf,
  learnCap,
  maxDurability,
  offered,
  type Ruleset,
  raceSkillId,
  rerollCost,
  resolveFrameBuild,
  type SimContext,
  skillAvailable,
  skillCost,
  upgradeAllows,
  widePm,
} from "@falconess/sim";
import { withPosition } from "./position";

/** Most ops one workshop input carries (RunInput schema). */
export const MAX_WORKSHOP_OPS = 8;

export const PART_TYPE_ORDER: readonly PartType[] = [
  "turbine",
  "battery",
  "stabilizer",
  "firmware",
];

export type WorkshopPlan = {
  /** The frame to have equipped. */
  readonly frameId: string;
  /** The parts to have installed, at most one per type. */
  readonly parts: readonly string[];
  readonly repair: boolean;
  /** Boneyard frames to reroll, in order (a frame can appear more than once). */
  readonly rerolls: readonly string[];
  /** Skills to learn, in order. */
  readonly learn: readonly string[];
};

/** The plan that changes nothing: the state as it is. */
export function emptyPlan(state: SeasonState): WorkshopPlan {
  return {
    frameId: state.equippedFrame,
    parts: [...state.installedParts],
    repair: false,
    rerolls: [],
    learn: [],
  };
}

/** The installed part of a type, if any. */
export function partOfType(
  ctx: SimContext,
  parts: readonly string[],
  type: PartType,
): string | undefined {
  return parts.find((id) => ctx.content.getPart(id).type === type);
}

/** Set (or clear, with undefined) the part of one type in a plan, through the sim's `installPart`. */
export function withPart(
  ctx: SimContext,
  plan: WorkshopPlan,
  type: PartType,
  partId: string | undefined,
): WorkshopPlan {
  const kept = plan.parts.filter((id) => ctx.content.getPart(id).type !== type);
  const parts =
    partId === undefined
      ? kept
      : installPart(ctx.content, kept, partId, ctx.ruleset.season.maxParts);
  return { ...plan, parts };
}

/**
 * The plan as workshop ops: equip, removed parts, installed parts (one op replaces a part of the
 * same type), rerolls, repair, skills. Build changes and rerolls come before the repair and the
 * learning, so the repair fills the build as it ends up and the learn cap counts the planned
 * firmware.
 */
export function planOps(ctx: SimContext, state: SeasonState, plan: WorkshopPlan): WorkshopOp[] {
  const ops: WorkshopOp[] = [];
  if (plan.frameId !== state.equippedFrame) ops.push({ op: "equip-frame", frameId: plan.frameId });
  for (const type of PART_TYPE_ORDER) {
    const before = partOfType(ctx, state.installedParts, type);
    const after = partOfType(ctx, plan.parts, type);
    if (before !== undefined && after === undefined)
      ops.push({ op: "remove-part", partId: before });
  }
  for (const type of PART_TYPE_ORDER) {
    const before = partOfType(ctx, state.installedParts, type);
    const after = partOfType(ctx, plan.parts, type);
    if (after !== undefined && after !== before) ops.push({ op: "install-part", partId: after });
  }
  for (const frameId of plan.rerolls) ops.push({ op: "reroll-quirks", frameId });
  if (plan.repair) ops.push({ op: "repair" });
  for (const skillId of plan.learn) ops.push({ op: "learn-skill", skillId });
  return ops;
}

/** The state as the plan's build would leave it (for the sim's build functions only). */
function plannedState(state: SeasonState, plan: WorkshopPlan): SeasonState {
  return { ...state, equippedFrame: plan.frameId, installedParts: [...plan.parts] };
}

/** A frame's build with given parts (parts only count on the equipped frame). */
export function buildOf(
  ctx: SimContext,
  state: SeasonState,
  frameId: string,
  parts: readonly string[],
): FrameBuild {
  return resolveFrameBuild(ctx.content, frameId, parts, state.frameQuirks[frameId] ?? []);
}

export type Durability = { readonly current: number; readonly max: number };

/** A hangar frame's durability now (a stored value above the maximum counts as the maximum). */
export function durabilityOf(ctx: SimContext, state: SeasonState, frameId: string): Durability {
  const max = maxDurability(ctx, state, frameId);
  return { current: Math.min(max, state.frameDurability[frameId] ?? max), max };
}

export type PlanReport = {
  readonly ops: readonly WorkshopOp[];
  /** More ops than one workshop input takes. */
  readonly tooMany: boolean;
  /** Build now and as planned. */
  readonly before: FrameBuild;
  readonly after: FrameBuild;
  /**
   * The planned frame's durability before the repair, and its maximum on the planned build with
   * its current quirks (a planned reroll of that frame changes the maximum: see `rerollsFrame`).
   */
  readonly durability: Durability;
  /** The plan rerolls the planned frame's quirks: its build is only known after the order. */
  readonly rerollsFrame: boolean;
  /** Scrap each planned reroll costs, in order (each reroll makes the next dearer). */
  readonly rerollCosts: readonly number[];
  readonly scrapLeft: number;
  readonly skillPointsLeft: number;
  /** Skills the build holds now, the planned build can hold, and how many it would hold. */
  readonly capNow: number;
  readonly cap: number;
  readonly learnedAfter: number;
  /** Learned skills that no longer fit the planned build (e.g. removing Altair's firmware). */
  readonly overCap: boolean;
  /** Something the sim would refuse: too many ops, too little scrap or points, over the cap. */
  readonly blocked: boolean;
};

export function planReport(ctx: SimContext, state: SeasonState, plan: WorkshopPlan): PlanReport {
  const ops = planOps(ctx, state, plan);
  const planned = plannedState(state, plan);
  const rerollCosts = plan.rerolls.map((_, k) =>
    rerollCost(ctx, { ...state, rerollsThisSeason: state.rerollsThisSeason + k }),
  );
  const scrapLeft = state.wallet.scrap - rerollCosts.reduce((a, b) => a + b, 0);
  const skillPointsLeft =
    state.skillPoints - plan.learn.reduce((sum, id) => sum + skillCost(ctx, state, id), 0);
  const cap = learnCap(ctx, planned);
  // ADR-0028 §7: a gold takes its white's place
  const learnedAfter =
    state.learnedSkills.length +
    plan.learn.filter((id) => ctx.content.getSkill(id).upgradeOf === undefined).length;
  const overCap = learnedAfter > cap;
  const stored = state.frameDurability[plan.frameId];
  const max = maxDurability(ctx, planned, plan.frameId);
  const tooMany = ops.length > MAX_WORKSHOP_OPS;
  return {
    ops,
    tooMany,
    before: buildOf(ctx, state, state.equippedFrame, state.installedParts),
    after: buildOf(ctx, state, plan.frameId, plan.parts),
    durability: { current: Math.min(max, stored ?? max), max },
    rerollsFrame: plan.rerolls.includes(plan.frameId),
    rerollCosts,
    scrapLeft,
    skillPointsLeft,
    capNow: learnCap(ctx, state),
    cap,
    learnedAfter,
    overCap,
    blocked: tooMany || scrapLeft < 0 || skillPointsLeft < 0 || overCap,
  };
}

/** ADR-0054: what a wide repertoire gives her, in ‰ over what each skill says. */
export type WideBonus = {
  /** What `learned` skills add to every one of hers: 0 up to `from`. */
  readonly bonusPm: number;
  /** What one skill more would add on top: 0 at the most it gives. */
  readonly nextPm: number;
  /** How many skills it starts after. */
  readonly from: number;
};

/** The bonus with `learned` skills; undefined in a season without the mark. */
export function wideBonus(
  ctx: SimContext,
  state: SeasonState,
  learned: number,
): WideBonus | undefined {
  const wide = ctx.ruleset.skills?.wide;
  if (state.wideRepertoire !== true || wide === undefined) return undefined;
  const at = (n: number) => widePm(ctx.ruleset, n);
  return {
    bonusPm: at(learned) - 1000,
    nextPm: at(Math.max(learned, wide.from) + 1) - at(learned),
    from: wide.from,
  };
}

/** The scrap the next reroll in this plan would cost. */
export function nextRerollCost(ctx: SimContext, state: SeasonState, plan: WorkshopPlan): number {
  return rerollCost(ctx, {
    ...state,
    rerollsThisSeason: state.rerollsThisSeason + plan.rerolls.length,
  });
}

function isActive(skill: Skill): skill is ActiveSkill {
  return skill.kind === "active";
}

/**
 * The skills she can learn now, each at the price she pays (`skillCost`: a box's discount comes
 * off, ADR-0020), cheapest first. Another Falconess's unique skill is listed only when a box
 * brought it, and goes once she learned its inherited version; an inherited version is never
 * listed itself (ADR-0020 §4: it is learned through its original). A gold that needs a hint she
 * does not have is left out (ADR-0028 §8, `goldUnlocked`): the sim would refuse it. A season with
 * her repertoire lists only that and what her boxes opened (ADR-0042, `offered`).
 */
export function learnableSkills(ctx: SimContext, state: SeasonState): ActiveSkill[] {
  return listedSkills(ctx, state)
    .filter((s) => goldUnlocked(ctx, state, s.id))
    .map((s) => ({ ...s, cost: skillCost(ctx, state, s.id) }))
    .sort((a, b) => a.cost - b.cost || (a.id < b.id ? -1 : 1));
}

/**
 * A skill as the v5 workshop lists it (F-10.7a, ADR-0028 §8): `cost` is what she pays,
 * `listPrice` the price before the hint, `hintPm` the hint's ‰ off; `kit` when it is one of her
 * kit's whites or golds; `locked` when it is a gold that needs a hint she does not have (shown
 * greyed, never learnable). On rulesets without the kit (v1-v4) none of these marks show: `kit`
 * and `locked` are false and `hintPm` is 0, so the list is the one `learnableSkills` gives.
 */
export type WorkshopSkill = ActiveSkill & {
  readonly listPrice: number;
  readonly hintPm: number;
  readonly kit: boolean;
  readonly locked: boolean;
};

/** Whether the ruleset has the kit (ADR-0028 §8): off (`KIT_OFF`) on v1-v4. */
function kitShown(ctx: SimContext): boolean {
  const k = kitOf(ctx);
  return k.goldNeedsHint || k.kitHintPm > 0;
}

/**
 * The workshop's list (F-10.7a): her kit first, then the rest by price; the golds she cannot
 * learn yet (no hint) last, greyed. Without the kit, `learnableSkills` as it is.
 */
export function workshopSkills(ctx: SimContext, state: SeasonState): WorkshopSkill[] {
  const shown = kitShown(ctx);
  const kit = new Set(shown ? kitWhitesOf(ctx, state) : []);
  const plain = { ...state, skillHints: undefined };
  return listedSkills(ctx, state)
    .map((s): WorkshopSkill => {
      const cost = skillCost(ctx, state, s.id);
      const listPrice = shown ? skillCost(ctx, plain, s.id) : cost;
      return {
        ...s,
        cost,
        listPrice,
        hintPm: shown ? (state.skillHints?.[s.id] ?? 0) : 0,
        kit: kit.has(s.id) || (s.upgradeOf !== undefined && kit.has(s.upgradeOf)),
        locked: !goldUnlocked(ctx, state, s.id),
      };
    })
    .sort(
      (a, b) =>
        Number(a.locked) - Number(b.locked) ||
        Number(b.kit) - Number(a.kit) ||
        a.cost - b.cost ||
        (a.id < b.id ? -1 : 1),
    );
}

/** F-10.8: how well a skill's condition fits her (green A-S/B, amber C, grey D-G). */
export type SkillFit = "good" | "some" | "poor";

/** F-10.8: the condition a v5 skill names (ADR-0028 §7), with her letter in it this season. */
export type SkillCondition =
  | { readonly kind: "position"; readonly key: Position; readonly letter: Aptitude | undefined }
  | { readonly kind: "distance"; readonly key: Distance; readonly letter: Aptitude | undefined };

/** F-10.8: what a skill does, for its icon: its main effect. */
export type SkillEffectKind = "speed" | "accel" | "energy" | "other";

/** A row of the v5 workshop's list (F-10.8, option A). */
export type ListedSkill = WorkshopSkill & {
  readonly condition: SkillCondition | undefined;
  readonly fit: SkillFit;
  readonly effectKind: SkillEffectKind;
};

/** One moment of the race and its skills (F-10.8). */
export type SkillGroup = { readonly phase: RacePhase; readonly skills: readonly ListedSkill[] };

const PHASES: readonly RacePhase[] = ["start", "middle", "final", "any"];
const FIT_ORDER: Record<SkillFit, number> = { good: 0, some: 1, poor: 2 };

function fitOf(letter: Aptitude | undefined): SkillFit {
  if (letter === undefined) return "good";
  if (letter === "S" || letter === "A" || letter === "B") return "good";
  return letter === "C" ? "some" : "poor";
}

function effectKindOf(skill: ActiveSkill): SkillEffectKind {
  const e = skill.effect;
  if (e.speed > 0) return "speed";
  if (e.accel > 0) return "accel";
  if (e.energyRefund > 0) return "energy";
  return "other";
}

/**
 * `workshopSkills` as rows: each with its condition and her letter for it (her season's, so a
 * lifted letter counts), how well it fits and its effect. In order: what fits first, then her kit,
 * then the price; the locked golds last.
 */
function listedRows(ctx: SimContext, state: SeasonState): ListedSkill[] {
  const rows = workshopSkills(ctx, state).map((s): ListedSkill => {
    const t = s.trigger;
    const condition: SkillCondition | undefined =
      t.runningPosition !== undefined
        ? {
            kind: "position",
            key: t.runningPosition,
            letter: state.positionAptitude[t.runningPosition],
          }
        : t.distance !== undefined
          ? { kind: "distance", key: t.distance, letter: state.distanceAptitude?.[t.distance] }
          : undefined;
    return { ...s, condition, fit: fitOf(condition?.letter), effectKind: effectKindOf(s) };
  });
  return rows.sort(
    (a, b) =>
      Number(a.locked) - Number(b.locked) ||
      FIT_ORDER[a.fit] - FIT_ORDER[b.fit] ||
      Number(b.kit) - Number(a.kit) ||
      a.cost - b.cost ||
      (a.id < b.id ? -1 : 1),
  );
}

/**
 * The v5 workshop's list by moment (F-10.8, option A of the design, owner 2026-12-11): its rows
 * grouped by `trigger.phase` in race order. With her repertoire (ADR-0042) only what is hers:
 * what the boxes opened goes apart (`inheritedRows`). Off (undefined) where the ruleset has no
 * kit (v1-v4): there the workshop keeps its flat list (owner 2026-12-20).
 */
export function skillGroups(ctx: SimContext, state: SeasonState): SkillGroup[] | undefined {
  if (!kitShown(ctx)) return undefined;
  const rows = listedRows(ctx, state).filter((s) => !isInherited(state, s));
  return PHASES.map((phase) => ({
    phase,
    skills: rows.filter((s) => s.trigger.phase === phase),
  })).filter((g) => g.skills.length > 0);
}

/** A row of «De herencia»: `from`, the Falconess whose boxes brought it (empty if unknown). */
export type InheritedSkill = ListedSkill & { readonly from: readonly string[] };

/**
 * What only this season's boxes let her learn (ADR-0042), in the rows' order: the generic skills
 * they opened (`state.inheritedSkills`) and other Falconess's uniques. `parents` are those of the
 * run's `start`, for the names. What only a rival taught her goes apart (`rivalRows`). Empty without
 * her repertoire: there the list has no such section.
 */
export function inheritedRows(
  ctx: SimContext,
  state: SeasonState,
  parents: readonly BlackBox[],
): InheritedSkill[] {
  return listedRows(ctx, state)
    .filter((s) => isInherited(state, s) && !fromRival(ctx, state, parents, s.id))
    .map((s) => ({ ...s, from: broughtBy(ctx, parents, s.id) }));
}

/**
 * What only a rival's technique let her learn this season (ADR-0053), in the rows' order: outside
 * her repertoire, and no box of hers brought it.
 */
export function rivalRows(
  ctx: SimContext,
  state: SeasonState,
  parents: readonly BlackBox[],
): ListedSkill[] {
  return listedRows(ctx, state).filter(
    (s) => isInherited(state, s) && fromRival(ctx, state, parents, s.id),
  );
}

/** Whether a rival taught `skillId`, or the white it is the gold of, and no box brought it. */
function fromRival(
  ctx: SimContext,
  state: SeasonState,
  parents: readonly BlackBox[],
  skillId: string,
): boolean {
  const white = ctx.content.getSkill(skillId).upgradeOf ?? skillId;
  const taught = state.raceResults.some((r) => r.optional?.hint === white);
  return taught && broughtBy(ctx, parents, skillId).length === 0;
}

/**
 * The skill to name for a rival's hint (`raceResults[].optional.hint`, a white): its gold once she
 * has the white, since the hint is then for the gold.
 */
export function taughtSkill(ctx: SimContext, state: SeasonState, white: string): string {
  return state.learnedSkills.includes(white) ? (goldFor(ctx, white) ?? white) : white;
}

function isInherited(state: SeasonState, skill: ActiveSkill): boolean {
  if (state.repertoire !== true) return false;
  if (skill.uniqueTo !== undefined) return skill.uniqueTo !== state.falconessId;
  return state.inheritedSkills?.includes(skill.id) === true;
}

/**
 * The Falconess whose boxes brought `skillId`, the parents before the grandparents, each once. A
 * white no box brought was opened by its gold: then it is whoever brought the gold.
 */
function broughtBy(ctx: SimContext, parents: readonly BlackBox[], skillId: string): string[] {
  const boxes = [...parents, ...parents.flatMap((p) => p.ancestors ?? [])];
  const bringers = (id: string) => [
    ...new Set(
      boxes
        .filter((b) => b.factors.skills.includes(id) || b.factors.unique?.skill === id)
        .map((b) => b.falconessId)
        // a box of one this content does not have has no name to say
        .filter((f) => ctx.content.falconess.has(f)),
    ),
  ];
  const own = bringers(skillId);
  const gold = goldFor(ctx, skillId);
  return own.length > 0 || gold === undefined ? own : bringers(gold);
}

/** Every skill the workshop could list now, locked golds included (no price yet). */
function listedSkills(ctx: SimContext, state: SeasonState): ActiveSkill[] {
  return (
    [...ctx.content.skills.values()]
      .filter(isActive)
      .filter((s) => skillAvailable(ctx, s.id) && offered(ctx, state, s.id))
      .filter(
        (s) =>
          s.uniqueTo === undefined ||
          s.uniqueTo === state.falconessId ||
          canLearnForeignUnique(state, s.id),
      )
      .filter((s) => s.inheritOf === undefined)
      .filter(
        (s) =>
          !state.learnedSkills.includes(s.id) &&
          !state.learnedSkills.includes(raceSkillId(ctx.content, state.falconessId, s.id)),
      )
      // ADR-0028 §7: a gold shows once she has its white; a white she upgraded is done
      .filter((s) => upgradeAllows(ctx, state.learnedSkills, s.id))
  );
}

/** Hangar frames whose quirks can be rerolled (Boneyard). */
export function rerollableFrames(ctx: SimContext, state: SeasonState): string[] {
  return state.hangar.filter((id) => ctx.content.getFrame(id).quirkSlots > 0);
}

/** The order as a v3 visit's ops (ADR-0018: wings and skills), or undefined if it holds other ops. */
export function visitOps(ops: readonly WorkshopOp[]): WorkshopVisitOp[] | undefined {
  const out: WorkshopVisitOp[] = [];
  for (const op of ops) {
    if (op.op !== "equip-frame" && op.op !== "learn-skill") return undefined;
    out.push(op);
  }
  return out;
}

/**
 * The input a «Confirmar» sends: on a ruleset with `workshopVisit` (v3, ADR-0018) an order of
 * wings and skills is a visit, which spends no week and carries no race position; otherwise (v1,
 * v2, or an op a visit does not take) it is the week's `workshop`, with the race's position.
 */
export function workshopInput(
  ruleset: Ruleset,
  ops: readonly WorkshopOp[],
  position: Position | undefined,
): RunInput {
  const vops = ruleset.season.workshopVisit ? visitOps(ops) : undefined;
  if (vops !== undefined) return { kind: "workshop:visit", ops: vops };
  return withPosition({ kind: "workshop", ops: [...ops] }, position);
}
