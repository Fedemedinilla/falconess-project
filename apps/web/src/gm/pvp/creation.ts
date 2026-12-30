/**
 * A Falconess made by hand for the game-master build (owner 2026-12-26): what a player would bring
 * to a PvP race without playing her season. Two parent boxes, the stats her training left, her
 * letters, skills, wings and position. What the boxes give is never worked out here: the sim's own
 * season says it (`newSeason`, and `advanceSeason` on the inspiration weeks), so a rule that
 * changes there changes here too.
 */
import {
  Aptitude,
  BlackBox,
  type ContentIndex,
  type EntryInput,
  FalconessStats,
  POSITIONS,
  Position,
  PositionAptitudes,
  RulesetVersion,
  type SeasonState,
  Slug,
  STAT_NAMES,
  Stat,
  type StatName,
} from "@falconess/schema";
import {
  advanceSeason,
  canLearnForeignUnique,
  goldFor,
  kinProblems,
  learnCap,
  newSeason,
  offered,
  repertoireOf,
  type SimContext,
  skillAvailable,
  statCap,
  uniqueSkillsOf,
  withRepertoire,
} from "@falconess/sim";
import { z } from "zod";

export const MAX_NAME = 24;

/** What the engine takes in a stat: the schema's own bounds, so the page never says others. */
export const STAT_RANGE = { min: Stat.minValue ?? 1, max: Stat.maxValue ?? 1200 } as const;

export const Creation = z.strictObject({
  v: z.literal(1),
  rulesetVersion: RulesetVersion,
  name: z.string().trim().min(1).max(MAX_NAME),
  falconessId: Slug,
  parents: z.tuple([BlackBox, BlackBox]),
  /** What her training left, before anything her boxes give. */
  stats: FalconessStats,
  letters: PositionAptitudes,
  skills: z.array(Slug),
  frameId: Slug,
  position: Position,
  /** The luck of her inheritance: the letters and the inspirations are drawn from it. */
  seed: z.string().min(1).max(40),
  /** ADR-0046: raised with the leaner stats, as every season since ADR-0049; absent on the ones made before. */
  leanStats: z.literal(true).optional(),
  /**
   * ADR-0055: raised in a season where the rivals teach her and a wide repertoire makes her skills
   * stronger, as every new one; absent on the ones made before.
   */
  wideRepertoire: z.literal(true).optional(),
});
export type Creation = z.infer<typeof Creation>;

/** One still being made: a parent may be missing and a stat may be anything typed. */
export type CreationDraft = Omit<Creation, "parents" | "stats"> & {
  readonly parents: readonly [BlackBox | null, BlackBox | null];
  readonly stats: Readonly<Record<StatName, number>>;
};

type PerStat = Record<StatName, number>;

/** What her two boxes give her this season. */
export type Inheritance = {
  /** At the season's start, always. */
  readonly start: PerStat;
  /** On the inspiration weeks, by the luck of her seed. */
  readonly weeks: readonly { readonly turn: number; readonly gain: PerStat }[];
  /** Points lost over the season's cap. */
  readonly lost: PerStat;
  /** The stats she races with. */
  readonly final: PerStat;
};

const zero = (): PerStat => ({
  agility: 0,
  stamina: 0,
  technique: 0,
  courage: 0,
  intelligence: 0,
});

const perStat = (f: (s: StatName) => number): PerStat => {
  const out = zero();
  for (const s of STAT_NAMES) out[s] = f(s);
  return out;
};

type Bred = Pick<Creation, "falconessId" | "frameId" | "seed" | "leanStats" | "wideRepertoire"> & {
  readonly parents: readonly BlackBox[];
};

/**
 * The first week of the season those boxes start, on Exigente (the only one whose stats reach the
 * engine's top). Throws what `newSeason` throws when the parents may not go with her.
 */
export function seasonOf(ctx: SimContext, c: Bred): SeasonState {
  return newSeason(
    ctx,
    c.seed,
    withRepertoire(ctx, {
      kind: "start",
      falconessId: c.falconessId,
      hangar: [c.frameId],
      parents: [...c.parents],
      difficulty: "exigente",
      ...(c.leanStats === undefined ? {} : { leanStats: c.leanStats }),
      ...(c.wideRepertoire === undefined ? {} : { rivalHints: true, wideRepertoire: true }),
    }),
  );
}

/** What each inspiration week adds to `stats`, played by the season itself: she rests the week before. */
function inspired(ctx: SimContext, start: SeasonState, stats: PerStat) {
  // no event may move a stat or stop the week, and no goal of hers may race in it
  const content: ContentIndex = {
    ...ctx.content,
    events: new Map(),
    getFalconess: (id) => ({
      ...ctx.content.getFalconess(id),
      seasonGoals: [],
      exigenteGoals: [],
    }),
  };
  const quiet: SimContext = { ...ctx, content };
  let now = stats;
  const weeks: { turn: number; gain: PerStat }[] = [];
  for (const turn of ctx.ruleset.season.inheritance?.inspirationTurns ?? []) {
    const next = advanceSeason(
      quiet,
      { ...start, turn: turn - 1, stats: { ...now } },
      { kind: "rest" },
    );
    const before = now;
    const gain = perStat((s) => next.stats[s] - before[s]);
    now = perStat((s) => next.stats[s]);
    weeks.push({ turn, gain });
  }
  return { final: now, weeks };
}

/** What her boxes give over `stats`, and what the cap leaves out. */
export function inheritanceOf(ctx: SimContext, c: Bred & { readonly stats: PerStat }): Inheritance {
  const born = ctx.content.getFalconess(c.falconessId).baseStats;
  const season = seasonOf(ctx, c);
  const start = perStat((s) => season.stats[s] - born[s]);
  const cap = statCap(ctx.ruleset, season);
  const capped = inspired(
    ctx,
    season,
    perStat((s) => Math.min(cap, c.stats[s] + start[s])),
  );
  // the same luck from the lowest stats never meets the cap
  const free = inspired(
    ctx,
    season,
    perStat((s) => STAT_RANGE.min + start[s]),
  );
  return {
    start,
    weeks: free.weeks,
    lost: perStat((s) => c.stats[s] + free.final[s] - STAT_RANGE.min - capped.final[s]),
    final: capped.final,
  };
}

const BEST_FIRST = Aptitude.options;

/** The letters she can have in each position: her own, and one better per box that names it. */
export function letterChoices(
  ctx: SimContext,
  falconessId: string,
  parents: readonly BlackBox[],
): Record<Position, Aptitude[]> {
  const born = ctx.content.getFalconess(falconessId).positionAptitude;
  const boxes = parents.flatMap((p) => [p.factors, ...(p.ancestors ?? []).map((a) => a.factors)]);
  const choices = (p: Position): Aptitude[] => {
    const lifts = boxes.filter((f) => f.aptitude.key === p).length;
    const at = BEST_FIRST.indexOf(born[p]);
    return BEST_FIRST.slice(Math.max(0, at - lifts), at + 1);
  };
  return {
    lead: choices("lead"),
    pack: choices("pack"),
    stalk: choices("stalk"),
    closer: choices("closer"),
  };
}

export type SkillChoice = {
  readonly id: string;
  /** Hers from the first week: her unique and the white she knows. Always carried. */
  readonly own: boolean;
  /** Only her boxes bring it. */
  readonly inherited: boolean;
  /** Outside her repertoire and her boxes: a rival has to teach it to her (ADR-0053). */
  readonly rival: boolean;
  /** The white a gold takes the place of. */
  readonly white?: string | undefined;
};

/**
 * The skills her season can teach: her repertoire's with their golds, what the boxes open and, where
 * the rivals teach, every other generic one: any of them can come after an optional race.
 */
export function skillChoices(ctx: SimContext, season: SeasonState): SkillChoice[] {
  const f = ctx.content.getFalconess(season.falconessId);
  const uniques = uniqueSkillsOf(ctx, f);
  const mine = repertoireOf(ctx, season);
  const out: SkillChoice[] = [];
  for (const k of ctx.content.skills.values()) {
    if (k.kind !== "active" || k.inheritOf !== undefined || !skillAvailable(ctx, k.id)) continue;
    const foreign = k.uniqueTo !== undefined && !uniques.includes(k.id);
    if (foreign && (k.uniqueTo === f.id || !canLearnForeignUnique(season, k.id))) continue;
    const rival = !offered(ctx, season, k.id);
    if (rival && season.rivalHints !== true) continue;
    out.push({
      id: k.id,
      own: uniques.includes(k.id) || k.id === mine?.knows,
      inherited: foreign || (season.inheritedSkills?.includes(k.id) ?? false),
      rival,
      white: k.upgradeOf,
    });
  }
  const rank = (c: SkillChoice) => (c.own ? 0 : c.rival ? 3 : c.inherited ? 2 : 1);
  return out.sort((a, b) => rank(a) - rank(b));
}

/** How many skills she can carry. */
export function skillLimit(ctx: SimContext, season: SeasonState): number {
  return learnCap(ctx, season);
}

/** `skills` with `id` put in or taken out: a gold takes its white's place, and back. */
export function toggleSkill(ctx: SimContext, skills: readonly string[], id: string): string[] {
  if (skills.includes(id)) return skills.filter((s) => s !== id);
  const white = ctx.content.getSkill(id).upgradeOf;
  const other = white ?? goldFor(ctx, id);
  if (other !== undefined && skills.includes(other))
    return skills.map((s) => (s === other ? id : s));
  return [...skills, id];
}

/** The skills she starts with, and keeps: her unique and the white she knows. */
export function ownSkills(season: SeasonState): string[] {
  return [...season.learnedSkills];
}

/** Why she cannot race. The page says each one; nothing is ever clamped or dropped quietly. */
export type Problem =
  | { readonly kind: "name" }
  | { readonly kind: "unknown"; readonly id: string }
  | { readonly kind: "stat"; readonly stat: StatName; readonly value: number }
  | { readonly kind: "parents" }
  | { readonly kind: "self" | "twin"; readonly falconessId: string }
  | { readonly kind: "letter"; readonly position: Position; readonly letter: Aptitude }
  | { readonly kind: "skill"; readonly id: string }
  | { readonly kind: "own-skill"; readonly id: string }
  | { readonly kind: "gold-and-white"; readonly id: string }
  | { readonly kind: "skill-limit"; readonly n: number; readonly max: number };

const bothParents = (p: CreationDraft["parents"]): [BlackBox, BlackBox] | undefined =>
  p[0] !== null && p[1] !== null ? [p[0], p[1]] : undefined;

export function problemsOf(ctx: SimContext, c: CreationDraft): Problem[] {
  const { content } = ctx;
  if (!content.falconess.has(c.falconessId)) return [{ kind: "unknown", id: c.falconessId }];
  if (!frameChoices(content, c.falconessId).includes(c.frameId))
    return [{ kind: "unknown", id: c.frameId }];
  const out: Problem[] = [];
  const name = c.name.trim();
  if (name.length === 0 || name.length > MAX_NAME) out.push({ kind: "name" });
  for (const stat of STAT_NAMES)
    if (!Stat.safeParse(c.stats[stat]).success)
      out.push({ kind: "stat", stat, value: c.stats[stat] });
  const parents = bothParents(c.parents);
  if (parents === undefined) return [...out, { kind: "parents" }];
  for (const p of parents) {
    const unknown = [p, ...(p.ancestors ?? [])].find((b) => !content.falconess.has(b.falconessId));
    if (unknown !== undefined) return [...out, { kind: "unknown", id: unknown.falconessId }];
  }
  const kin = kinProblems(c.falconessId, parents);
  if (kin.length > 0)
    return [...out, ...kin.map((k) => ({ kind: k.kind, falconessId: k.falconessId }))];

  const letters = letterChoices(ctx, c.falconessId, parents);
  for (const position of POSITIONS)
    if (!letters[position].includes(c.letters[position]))
      out.push({ kind: "letter", position, letter: c.letters[position] });

  const season = seasonOf(ctx, { ...c, parents });
  const open = new Set(skillChoices(ctx, season).map((k) => k.id));
  for (const id of new Set(c.skills)) if (!open.has(id)) out.push({ kind: "skill", id });
  for (const id of ownSkills(season)) {
    const gold = goldFor(ctx, id);
    if (!c.skills.includes(id) && (gold === undefined || !c.skills.includes(gold)))
      out.push({ kind: "own-skill", id });
  }
  for (const id of c.skills) {
    const white = content.skills.get(id)?.upgradeOf;
    if (white !== undefined && c.skills.includes(white)) out.push({ kind: "gold-and-white", id });
  }
  const max = skillLimit(ctx, season);
  if (new Set(c.skills).size !== c.skills.length || c.skills.length > max)
    out.push({ kind: "skill-limit", n: c.skills.length, max });
  return out;
}

/** Her own wings first, then every generic ones. */
export function frameChoices(content: ContentIndex, falconessId: string): string[] {
  const own: string[] = [];
  const generic: string[] = [];
  for (const f of content.frames.values())
    if (f.signatureOf === falconessId) own.push(f.id);
    else if (f.signatureOf === undefined) generic.push(f.id);
  return [...own, ...generic.sort()];
}

/** The draft as a Falconess that can race, or why it cannot. */
export function finish(
  ctx: SimContext,
  c: CreationDraft,
):
  | { readonly ok: true; readonly made: Creation }
  | { readonly ok: false; readonly problems: Problem[] } {
  const problems = problemsOf(ctx, c);
  if (problems.length > 0) return { ok: false, problems };
  return { ok: true, made: Creation.parse(c) };
}

/** A new one on `falconessId`: every stat at 600, her birth letters, what she knows from the start. */
export function newDraft(
  ctx: SimContext,
  falconessId: string,
  name: string,
  seed: string,
): CreationDraft {
  const f = ctx.content.getFalconess(falconessId);
  const frameId = frameChoices(ctx.content, falconessId)[0] ?? "";
  // as the game starts every season since ADR-0049
  const lean = ctx.ruleset.season.leanStats === undefined ? {} : { leanStats: true as const };
  const wide = ctx.ruleset.skills?.wide === undefined ? {} : { wideRepertoire: true as const }; // ADR-0055
  return {
    v: 1,
    rulesetVersion: ctx.ruleset.version,
    name,
    falconessId,
    parents: [null, null],
    stats: perStat(() => (lean.leanStats ? 420 : 600)),
    letters: { ...f.positionAptitude },
    skills: ownSkills(seasonOf(ctx, { falconessId, frameId, seed, parents: [], ...lean, ...wide })),
    frameId,
    position: f.preferredPosition,
    seed,
    ...lean,
    ...wide,
  };
}

/** The letters her luck draws with these parents; her birth letters while they may not go. */
export function drawnLetters(ctx: SimContext, c: CreationDraft): PositionAptitudes {
  const parents = bothParents(c.parents);
  if (parents === undefined || kinProblems(c.falconessId, parents).length > 0)
    return { ...ctx.content.getFalconess(c.falconessId).positionAptitude };
  return { ...seasonOf(ctx, { ...c, parents }).positionAptitude };
}

/** What she takes to a race: the season's own entry, with an even mood and whole wings. */
export function entryInput(ctx: SimContext, c: Creation, runnerId: string): EntryInput {
  const season = seasonOf(ctx, c);
  return {
    runnerId,
    kind: "player",
    falconessId: c.falconessId,
    baseStats: inheritanceOf(ctx, c).final,
    mood: 0,
    positionAptitude: { ...c.letters },
    ...(season.distanceAptitude === undefined
      ? {}
      : { distanceAptitude: { ...season.distanceAptitude } }),
    position: c.position,
    frameId: c.frameId,
    parts: [],
    quirks: [],
    learnedSkills: [...c.skills],
    durability: null,
    ...(c.wideRepertoire === undefined ? {} : { wideRepertoire: c.wideRepertoire }),
  };
}
