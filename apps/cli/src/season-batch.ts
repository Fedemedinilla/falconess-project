/**
 * `pnpm sim:season-batch -- --runs 500 [--falconess peregrina] [--hangar a,b,c,d] [--ruleset v2]`
 * Plays N seasons per Falconess with the ruleset's reference policy (`referencePolicy`: v1 the
 * lowest-stat policy, v2 the careful one; ADR-0006 «Métrica 7») and reports what docs/race-engine.md
 * 21.1 asks of D12: the completion rate, the grade distribution and the share graded B or better
 * (the gate: ≥ 60 % per Falconess), the mean `seasonScore` split into stat total, skills and race
 * bonuses, the mean final stats, the goal races' win rate and place distribution (ADR-0005
 * «Pasada 2») and the goal pass-rate table (per goal: the share of the seasons that reached the
 * race and passed it, flagged under 80 % as a diagnostic, the share of them that won it, plus the
 * share of all seasons that reached and that passed it), and the specialization of the completed
 * seasons (report only: stats ≥ 800 and ≥ 1000, the gap between the 2nd and 3rd stat). With the
 * kit rules (v5, ADR-0028 §8) it adds the skill economy (`SkillEconomy`, F-9a). Seeds `batch-0` … `batch-(N−1)`. The
 * ruleset defaults to `CURRENT_RULESET` (ADR-0006); `--ruleset v1` measures the old rules.
 *
 * `--loaded-boxes` reports instead what two boxes full of skills give her over the same boxes
 * without them (ADR-0042, `loadedBoxes`): a report with no gate, no guardrail plays inherited skills.
 * Reference policy only: the boxes carry what she can fire where that policy runs her.
 */
import type { BlackBox, Grade, RunInput, SeasonGoal, SeasonState } from "@falconess/schema";
import {
  advanceSeason,
  bestLetterPosition,
  kitWhitesOf,
  newSeason,
  offered,
  type SimContext,
  STAT_ORDER,
  seasonGoalsOf,
  seasonScore,
  skillAvailable,
  skillScore,
  statTotal,
  uniqueSkillsOf,
  withRepertoire,
} from "@falconess/sim";
import { argRuleset, argString, parseArgs, seasonContext } from "./args.js";
import { e1Box } from "./balance/jobs.js";
import { newNumbers } from "./balance/new-numbers.js";
import { goalFlagged, placeCounts } from "./goal-rate.js";
import { canFire, POLICIES, type PolicyName, REFERENCE_HANGAR, referencePolicy } from "./policy.js";

/** A season policy: the week's input from the state. */
export type SeasonPolicy = (ctx: SimContext, state: SeasonState) => RunInput;

/** The weeks whose opening stats the report averages (the stat curve; the four goal turns of v2). */
export const CURVE_TURNS: readonly number[] = [12, 24, 36, 46];

export const GRADE_ORDER: readonly Grade[] = ["SS", "S", "A", "B", "C", "D", "E", "F", "G"];
const B_OR_BETTER: ReadonlySet<Grade> = new Set(["SS", "S", "A", "B"]);

export type GoalRow = {
  goal: SeasonGoal;
  /** Seasons that ran this goal race. */
  reached: number;
  /** Seasons that placed ≤ minPlace in it. */
  passed: number;
  /** Seasons that won it (1st). */
  won: number;
};

export type SeasonBatchSummary = {
  falconessId: string;
  runs: number;
  completed: number;
  totalTurns: number;
  races: number;
  wins: number;
  /** Goal races by the player's place, index 0 = 1st (`placeCounts`; every season race is a goal race). */
  places: number[];
  /** Completed seasons that won every goal race. */
  allWon: number;
  grades: Partial<Record<Grade, number>>;
  statSums: Record<string, number>;
  score: { stats: number; skills: number; races: number };
  goals: GoalRow[];
  failTurns: Record<number, number>;
  /** Sum of the stats at the start of each `CURVE_TURNS` week, and how many seasons got there. */
  curve: { turn: number; reached: number; sums: Record<string, number> }[];
  /** Skills learned at season end (the unique one included) and simulator weeks, summed. */
  skillsLearned: number;
  simulatorWeeks: number;
  /** Skill points left unspent at season end, summed. */
  ptsLeft: number;
  /** Specialization (report only, owner 2026-11-10): the final stats of the completed seasons. */
  specialization: Specialization;
  /** F-9a: the skill economy, only on a ruleset with the kit rules (v5). */
  economy?: SkillEconomy;
};

/**
 * F-9a (plan of F-9, owner 2026-12-12), report only, summed over the seasons: skill points earned
 * and spent (each input's rise or fall), the points earned in the last goal week or after (the
 * reference policy buys nothing once the last goal is behind), the golds, the skills of her kit and
 * the inherited ones learned at season end, and the hints by source, one per skill whose hint rose:
 * at the start (her kit, the boxes), at a crew's training, and from a bond that reached the top.
 */
export type SkillEconomy = {
  earned: number;
  spent: number;
  earnedLast: number;
  golds: number;
  kitLearned: number;
  /** What only her boxes opened: another's unique, and a generic outside her repertoire (ADR-0042). */
  inheritedLearned: number;
  /** The golds among them. */
  inheritedGolds: number;
  hints: { start: number; crew: number; bond: number };
};

const emptyEconomy = (): SkillEconomy => ({
  earned: 0,
  spent: 0,
  earnedLast: 0,
  golds: 0,
  kitLearned: 0,
  inheritedLearned: 0,
  inheritedGolds: 0,
  hints: { start: 0, crew: 0, bond: 0 },
});

/** The skills whose hint rose from `before` to `after`. */
function raisedHints(before: SeasonState, after: SeasonState): string[] {
  const was = before.skillHints ?? {};
  return Object.entries(after.skillHints ?? {})
    .filter(([id, pm]) => pm > (was[id] ?? -1))
    .map(([id]) => id);
}

/**
 * The golds, and their whites, that a crew's bond taught in this input. Read from the log: with a
 * repertoire the gold may not be the crew's own (ADR-0042 §11).
 */
function bondTaught(ctx: SimContext, before: SeasonState, after: SeasonState): Set<string> {
  const out = new Set<string>();
  after.log.forEach((entry, i) => {
    const seen = before.log[i]?.hints?.length ?? 0;
    for (const { source, skill } of (entry.hints ?? []).slice(seen)) {
      if (source !== "bond") continue;
      out.add(skill);
      const white = ctx.content.skills.get(skill)?.upgradeOf;
      if (white !== undefined) out.add(white);
    }
  });
  return out;
}

/** One input's share of the economy (`before` → `after`), with `lastGoal` the last goal's week. */
function addEconomyStep(
  ctx: SimContext,
  e: SkillEconomy,
  before: SeasonState,
  after: SeasonState,
  lastGoal: number,
): void {
  const delta = after.skillPoints - before.skillPoints;
  if (delta > 0) {
    e.earned += delta;
    if (before.turn >= lastGoal) e.earnedLast += delta;
  } else e.spent -= delta;
  const bond = bondTaught(ctx, before, after);
  for (const id of raisedHints(before, after)) {
    if (bond.has(id)) e.hints.bond++;
    else e.hints.crew++;
  }
}

/** What she learned, at season end: golds, the skills of her kit (a white or its gold), inherited. */
function addEconomyEnd(ctx: SimContext, e: SkillEconomy, s: SeasonState): void {
  const kit = kitWhitesOf(ctx, s);
  for (const id of s.learnedSkills) {
    const skill = ctx.content.getSkill(id);
    if (skill.upgradeOf !== undefined) e.golds++;
    if (kit.includes(skill.upgradeOf ?? id)) e.kitLearned++;
    if (skill.inheritOf === undefined && !s.inheritedSkills?.includes(id)) continue;
    e.inheritedLearned++;
    if (skill.upgradeOf !== undefined) e.inheritedGolds++;
  }
}

/**
 * «Especialización» (report only): over completed seasons, how many final stats reach 800 and 1000
 * (summed) and the gap between the 2nd and the 3rd highest stat (summed). A season that builds
 * two stats has one or two stats ≥ 800 and a wide 2nd-3rd gap; one that raises everything has
 * three or four and a narrow gap.
 */
export type Specialization = {
  seasons: number;
  atLeast800: number;
  atLeast1000: number;
  gap2nd3rd: number;
};

/** Adds one completed season's final stats to `spec`. */
export function addSpecialization(spec: Specialization, stats: Record<string, number>): void {
  const sorted = STAT_ORDER.map((k) => stats[k] ?? 0).sort((a, b) => b - a);
  spec.seasons++;
  spec.atLeast800 += sorted.filter((v) => v >= 800).length;
  spec.atLeast1000 += sorted.filter((v) => v >= 1000).length;
  spec.gap2nd3rd += (sorted[1] ?? 0) - (sorted[2] ?? 0);
}

/**
 * Plays `runs` seasons of one Falconess with `policy` (the ruleset's reference policy by default)
 * on seeds `<seedPrefix>-<i>`, with `parents` as her boxes (none by default) and, when `fresh`, the
 * new numbers (`balance/new-numbers.ts`).
 */
export function runSeasonBatch(
  ctx: SimContext,
  falconessId: string,
  runs: number,
  hangar: readonly string[] = REFERENCE_HANGAR,
  policy: SeasonPolicy = referencePolicy,
  seedPrefix = "batch",
  parents: readonly BlackBox[] = [],
  fresh = false,
): SeasonBatchSummary {
  const goals = ctx.content.getFalconess(falconessId).seasonGoals;
  const out: SeasonBatchSummary = {
    falconessId,
    runs,
    completed: 0,
    totalTurns: 0,
    races: 0,
    wins: 0,
    places: placeCounts([]),
    allWon: 0,
    grades: {},
    statSums: Object.fromEntries(STAT_ORDER.map((k) => [k, 0])),
    score: { stats: 0, skills: 0, races: 0 },
    goals: goals.map((goal) => ({ goal, reached: 0, passed: 0, won: 0 })),
    failTurns: {},
    curve: CURVE_TURNS.map((turn) => ({
      turn,
      reached: 0,
      sums: Object.fromEntries(STAT_ORDER.map((k) => [k, 0])),
    })),
    skillsLearned: 0,
    simulatorWeeks: 0,
    ptsLeft: 0,
    specialization: { seasons: 0, atLeast800: 0, atLeast1000: 0, gap2nd3rd: 0 },
  };
  const economy = ctx.ruleset.workshop?.kit === undefined ? undefined : emptyEconomy();
  if (economy) out.economy = economy;
  const lastGoal = Math.max(0, ...goals.map((g) => g.turn));
  const places: number[] = [];
  for (let i = 0; i < runs; i++) {
    const marked = withRepertoire(ctx, {
      kind: "start",
      falconessId,
      hangar: [...hangar],
      parents: [...parents],
    });
    const start = newNumbers(ctx, marked, fresh);
    let s = newSeason(ctx, `${seedPrefix}-${i}`, start);
    let seen = 0;
    if (economy) economy.hints.start += Object.keys(s.skillHints ?? {}).length;
    while (s.status === "active") {
      const row = out.curve.find((c) => c.turn === s.turn);
      if (row && seen !== s.turn) {
        seen = s.turn;
        row.reached++;
        for (const k of STAT_ORDER) row.sums[k] = (row.sums[k] ?? 0) + s.stats[k];
      }
      const input = policy(ctx, s);
      if (input.kind === "train:simulator") out.simulatorWeeks++;
      const before = s;
      s = advanceSeason(ctx, s, input);
      if (economy) addEconomyStep(ctx, economy, before, s, lastGoal);
    }
    if (economy) addEconomyEnd(ctx, economy, s);
    out.skillsLearned += s.learnedSkills.length;
    out.ptsLeft += s.skillPoints;
    const grade = s.grade ?? "G";
    out.grades[grade] = (out.grades[grade] ?? 0) + 1;
    for (const k of STAT_ORDER) out.statSums[k] = (out.statSums[k] ?? 0) + s.stats[k];
    const stats = statTotal(s.stats);
    const skills = skillScore(ctx, s.learnedSkills);
    out.score.stats += stats;
    out.score.skills += skills;
    out.score.races += seasonScore(ctx, s) - stats - skills;
    if (s.endReason === "completed") {
      out.completed++;
      addSpecialization(out.specialization, s.stats);
    } else out.failTurns[s.turn] = (out.failTurns[s.turn] ?? 0) + 1;
    out.totalTurns += s.turn;
    out.races += s.raceResults.length;
    out.wins += s.raceResults.filter((r) => r.place === 1).length;
    for (const r of s.raceResults) places.push(r.place);
    if (s.endReason === "completed" && s.raceResults.every((r) => r.place === 1)) out.allWon++;
    for (const row of out.goals) {
      const r = s.raceResults.find((x) => x.turn === row.goal.turn);
      if (!r) continue;
      row.reached++;
      if (r.place <= row.goal.minPlace) row.passed++;
      if (r.place === 1) row.won++;
    }
  }
  out.places = placeCounts(places);
  return out;
}

const pct = (n: number, d: number) => `${((100 * n) / Math.max(1, d)).toFixed(0)}%`;
const pct1 = (n: number, d: number) => ((100 * n) / Math.max(1, d)).toFixed(1);
const mean = (n: number, d: number) => Math.round(n / Math.max(1, d));

/** The text report of one Falconess, one string per line. */
export function renderSeasonBatch(m: SeasonBatchSummary): string[] {
  const bOrBetter = GRADE_ORDER.filter((g) => B_OR_BETTER.has(g)).reduce(
    (n, g) => n + (m.grades[g] ?? 0),
    0,
  );
  const lines = [
    "",
    `${m.falconessId}  runs ${m.runs}  completed ${pct(m.completed, m.runs)}  avg turns ${(m.totalTurns / Math.max(1, m.runs)).toFixed(1)}  win rate ${pct(m.wins, m.races)}`,
    `  grades: ${GRADE_ORDER.map((g) => `${g} ${pct(m.grades[g] ?? 0, m.runs)}`).join("  ")}  (≥ B ${pct(bOrBetter, m.runs)}; D12 gate 60%)`,
    `  mean seasonScore ${mean(m.score.stats + m.score.skills + m.score.races, m.runs)} = stats ${mean(m.score.stats, m.runs)} + skills ${mean(m.score.skills, m.runs)} + races ${mean(m.score.races, m.runs)}`,
    `  mean final stats: ${STAT_ORDER.map((k) => `${k} ${mean(m.statSums[k] ?? 0, m.runs)}`).join("  ")}`,
    `  goal races: ${(m.races / Math.max(1, m.runs)).toFixed(1)} per season  won ${pct(m.wins, m.races)}  podium ${pct(
      m.places.slice(0, 3).reduce((n, k) => n + k, 0),
      m.races,
    )}  places 1st…${m.places.length}th ${m.places.map((k) => pct1(k, m.races)).join(" / ")} %  seasons that won every goal race ${pct(m.allWon, m.runs)}`,
    "  goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):",
  ];
  for (const { goal, reached, passed, won } of m.goals) {
    const flag = goalFlagged(passed, reached) ? "  < 80%" : "";
    const rate = reached > 0 ? pct(passed, reached) : "—";
    const wonRate = reached > 0 ? pct(won, reached) : "—";
    lines.push(
      `    T${goal.turn} ${goal.courseId} ≤ ${goal.minPlace}: passed ${pct(passed, m.runs)}  reached ${pct(reached, m.runs)}  passed/reached ${rate}  won/reached ${wonRate}${flag}`,
    );
  }
  lines.push(
    `  skills learned ${(m.skillsLearned / Math.max(1, m.runs)).toFixed(2)} per season (unique included)  skill points left ${mean(m.ptsLeft, m.runs)}  simulator weeks ${(m.simulatorWeeks / Math.max(1, m.runs)).toFixed(1)}`,
  );
  const e = m.economy;
  if (e) {
    const per = (n: number) => (n / Math.max(1, m.runs)).toFixed(2);
    lines.push(
      `  skill economy (report only): points earned ${mean(e.earned, m.runs)}  spent ${mean(e.spent, m.runs)}  earned in the last goal week or after ${mean(e.earnedLast, m.runs)}  golds ${per(e.golds)}  from her kit ${per(e.kitLearned)}  inherited ${per(e.inheritedLearned)}  hints: start ${per(e.hints.start)}  crew ${per(e.hints.crew)}  bond ${per(e.hints.bond)} per season`,
    );
  }
  const sp = m.specialization;
  if (sp.seasons > 0)
    lines.push(
      `  specialization (completed seasons, report only): stats ≥ 800 ${(sp.atLeast800 / sp.seasons).toFixed(2)}  ≥ 1000 ${(sp.atLeast1000 / sp.seasons).toFixed(2)}  2nd − 3rd stat ${mean(sp.gap2nd3rd, sp.seasons)}`,
    );
  for (const c of m.curve)
    if (c.reached > 0)
      lines.push(
        `  stats at T${c.turn} (${pct(c.reached, m.runs)} reached): ${STAT_ORDER.map((k) => `${k} ${mean(c.sums[k] ?? 0, c.reached)}`).join("  ")}`,
      );
  const fails = Object.entries(m.failTurns).sort((a, b) => Number(a[0]) - Number(b[0]));
  if (fails.length)
    lines.push(`  goal failures by turn: ${fails.map(([t, n]) => `T${t}:${n}`).join("  ")}`);
  return lines;
}

/**
 * Two boxes full of what her season does not teach her, for `falconessId`, and the same two without
 * it (`bare`): 3★ boxes of two other Falconess (E1's, so nothing but the skills differs), with every
 * gold outside her repertoire that can fire in a goal race of hers where the reference policy runs her
 * (her best letter), dealt one box each, and each mother's unique, all at 3★.
 */
export function loadedBoxes(
  ctx: SimContext,
  falconessId: string,
): { loaded: BlackBox[]; bare: BlackBox[] } {
  const s = newSeason(
    ctx,
    "loaded-boxes",
    withRepertoire(ctx, {
      kind: "start",
      falconessId,
      hangar: [...REFERENCE_HANGAR],
      parents: [],
    }),
  );
  if (s.repertoire !== true)
    throw new Error(`loaded boxes: ruleset ${ctx.ruleset.version} has no repertoires`);
  const position = bestLetterPosition(ctx, s);
  const courses = seasonGoalsOf(ctx, s).map((g) => ctx.content.getCourse(g.courseId));
  const golds = [...ctx.content.skills.values()]
    .filter((k) => k.kind === "active" && k.upgradeOf !== undefined)
    .filter((k) => skillAvailable(ctx, k.id) && !offered(ctx, s, k.id))
    .filter((k) => k.kind === "active" && courses.some((c) => canFire(ctx, s, k, c, position)))
    .map((k) => k.id)
    .sort();
  const bare = (["agility", "stamina"] as const).map((stat, i) =>
    e1Box(ctx, falconessId, { stat, stars: 3 }, i),
  );
  const loaded = bare.map((box, i): BlackBox => {
    const skills = golds.filter((_, n) => n % bare.length === i);
    const [unique] = uniqueSkillsOf(ctx, ctx.content.getFalconess(box.falconessId));
    return {
      ...box,
      factors: {
        ...box.factors,
        skills,
        skillStars: skills.map(() => 3),
        ...(unique === undefined ? {} : { unique: { skill: unique, stars: 3 } }),
      },
    };
  });
  return { loaded, bare };
}

export type LoadedBoxesReport = {
  boxes: BlackBox[];
  loaded: SeasonBatchSummary;
  bare: SeasonBatchSummary;
};

/**
 * The same seasons twice, with her loaded boxes and with the same boxes without skills. Always the
 * reference policy: one that runs her on her wings' position could not fire the golds in the boxes.
 */
export function runLoadedBoxes(
  ctx: SimContext,
  falconessId: string,
  runs: number,
  hangar: readonly string[] = REFERENCE_HANGAR,
  seedPrefix = "batch",
  fresh = false,
): LoadedBoxesReport {
  const { loaded, bare } = loadedBoxes(ctx, falconessId);
  const run = (parents: readonly BlackBox[]) =>
    runSeasonBatch(ctx, falconessId, runs, hangar, referencePolicy, seedPrefix, parents, fresh);
  return { boxes: loaded, loaded: run(loaded), bare: run(bare) };
}

/** The text of a loaded-boxes report: what the boxes carry, then each measure in two columns. */
export function renderLoadedBoxes(r: LoadedBoxesReport): string[] {
  const atLeast = (m: SeasonBatchSummary, floor: Grade) =>
    GRADE_ORDER.slice(0, GRADE_ORDER.indexOf(floor) + 1).reduce(
      (n, g) => n + (m.grades[g] ?? 0),
      0,
    );
  const per = (m: SeasonBatchSummary, n: number | undefined) =>
    ((n ?? 0) / Math.max(1, m.runs)).toFixed(2);
  const rows: [string, (m: SeasonBatchSummary) => string][] = [
    ["completed", (m) => `${pct1(m.completed, m.runs)}%`],
    ["graded ≥ B", (m) => `${pct1(atLeast(m, "B"), m.runs)}%`],
    ["graded ≥ A", (m) => `${pct1(atLeast(m, "A"), m.runs)}%`],
    [
      "mean seasonScore",
      (m) => String(mean(m.score.stats + m.score.skills + m.score.races, m.runs)),
    ],
    ["goal races won", (m) => `${pct1(m.wins, m.races)}%`],
    ["skills learned", (m) => per(m, m.skillsLearned)],
    ["golds learned", (m) => per(m, m.economy?.golds)],
    ["inherited learned", (m) => per(m, m.economy?.inheritedLearned)],
    ["  golds of them", (m) => per(m, m.economy?.inheritedGolds)],
    ["skill points left", (m) => String(mean(m.ptsLeft, m.runs))],
  ];
  const carried = r.boxes.map(({ falconessId, factors }) => {
    const skills = [...factors.skills, ...(factors.unique ? [factors.unique.skill] : [])];
    return `${falconessId} (${skills.join(", ") || "nothing"})`;
  });
  return [
    "",
    `${r.loaded.falconessId}  runs ${r.loaded.runs}  boxes at 3★: ${carried.join(" · ")}`,
    `  ${"".padEnd(18)}${"loaded".padStart(10)}${"no skills".padStart(12)}`,
    ...rows.map(
      ([name, of]) => `  ${name.padEnd(18)}${of(r.loaded).padStart(10)}${of(r.bare).padStart(12)}`,
    ),
  ];
}

const isMain =
  process.argv[1]?.endsWith("season-batch.ts") || process.argv[1]?.endsWith("season-batch.js");
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const ctx: SimContext = seasonContext(argRuleset(args));
  const runs = Number.parseInt(argString(args, "runs", "500"), 10);
  console.log(`ruleset ${ctx.ruleset.version}`);
  const who = argString(args, "falconess", "all");
  const hangar = argString(args, "hangar", REFERENCE_HANGAR.join(",")).split(",");
  const policyName = argString(args, "policy", "referencia");
  if (!(policyName in POLICIES))
    throw new Error(`unknown policy "${policyName}" (${Object.keys(POLICIES).join(", ")})`);
  const policy = POLICIES[policyName as PolicyName];
  const seedPrefix = argString(args, "seeds", "batch");
  console.log(`policy ${policyName}  seeds ${seedPrefix}-<i>`);
  const ids = who === "all" ? [...ctx.content.falconess.keys()] : [who];
  const fresh = args["new-numbers"] !== undefined;
  if (fresh)
    console.log("new numbers: leaner stats, two companions (the game does not start so yet)");
  const withBoxes = args["loaded-boxes"] !== undefined;
  if (withBoxes && policy !== POLICIES.referencia)
    throw new Error("--loaded-boxes plays the reference policy only: drop --policy");
  if (withBoxes)
    console.log("loaded boxes (report only, no gate): no policy buys another's unique");
  for (const falconessId of ids)
    console.log(
      (withBoxes
        ? renderLoadedBoxes(runLoadedBoxes(ctx, falconessId, runs, hangar, seedPrefix, fresh))
        : renderSeasonBatch(
            runSeasonBatch(ctx, falconessId, runs, hangar, policy, seedPrefix, [], fresh),
          )
      ).join("\n"),
    );
}
