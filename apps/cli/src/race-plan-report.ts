/**
 * What the optional races do to a season (ADR-0045): the attentive player with each race plan
 * (`RACE_PLANS`), on the same seeds. A report with no gate; it changes no content.
 *
 *   pnpm exec tsx apps/cli/src/race-plan-report.ts [--runs 160] [--difficulty normal|exigente]
 *     [--falconess peregrina,cernicala] [--base v3a] [--ruleset v5] [--new-numbers]
 *
 * On Exigente every race, optional too, runs with her stats × 1.2 (E1's owner level), and Peregrina
 * starts with E1's two boxes. `--new-numbers`: `balance/new-numbers.ts`. One Falconess at a time takes about a minute per 100 runs.
 */
import { fileURLToPath } from "node:url";
import type { SeasonState } from "@falconess/schema";
import { advanceSeason, newSeason, type SimContext, withRepertoire } from "@falconess/sim";
import { argRuleset, argString, parseArgs, seasonContext } from "./args.js";
import { e1Box } from "./balance/jobs.js";
import { newNumbers } from "./balance/new-numbers.js";
import { REFERENCE_HANGAR } from "./policy.js";
import { advanceRacingAtOwnerLevel, RACE_PLANS, type RacePlan, racingPolicy } from "./race-plan.js";

const OWNER_PM = 1200;
const TOP_GRADES: ReadonlySet<string> = new Set(["SS", "S", "A"]);

export type PlanRow = {
  readonly plan: RacePlan;
  runs: number;
  passed: number;
  /** Passed every goal with an A or better. */
  top: number;
  raced: number;
  won: number;
  points: number;
};

/** A season of the attentive player with `plan`, from its seed to its end. */
export function playPlan(
  ctx: SimContext,
  seed: string,
  falconessId: string,
  plan: RacePlan,
  exigente: boolean,
  fresh = false,
): SeasonState {
  const parents =
    exigente && falconessId === "peregrina"
      ? (["agility", "stamina"] as const).map((stat, i) =>
          e1Box(ctx, falconessId, { stat, stars: 2 }, i),
        )
      : [];
  const marked = withRepertoire(ctx, {
    kind: "start",
    falconessId,
    hangar: [...REFERENCE_HANGAR],
    parents,
    ...(exigente ? { difficulty: "exigente" } : {}),
  });
  let s = newSeason(ctx, seed, newNumbers(ctx, { ...marked, optionalRaces: true }, fresh));
  while (s.status === "active") {
    const input = racingPolicy(ctx, s, plan, exigente ? OWNER_PM : 1000);
    s = exigente
      ? advanceRacingAtOwnerLevel(ctx, s, input, OWNER_PM)
      : advanceSeason(ctx, s, input);
  }
  return s;
}

/** The rows of one Falconess: every plan over the same `runs` seeds. */
export function planRows(
  ctx: SimContext,
  falconessId: string,
  runs: number,
  exigente: boolean,
  base = "v3a",
  fresh = false,
): PlanRow[] {
  return RACE_PLANS.map((plan) => {
    const row: PlanRow = { plan, runs, passed: 0, top: 0, raced: 0, won: 0, points: 0 };
    for (let i = 0; i < runs; i++) {
      const s = playPlan(ctx, `${base}-${i}`, falconessId, plan, exigente, fresh);
      if (s.endReason === "completed") {
        row.passed++;
        if (TOP_GRADES.has(s.grade ?? "")) row.top++;
      }
      for (const r of s.raceResults) {
        if (r.optional === undefined) continue;
        row.raced++;
        row.points += r.optional.points;
        if (r.place === 1) row.won++;
      }
    }
    return row;
  });
}

const pct = (k: number, n: number) => (n > 0 ? ((k / n) * 100).toFixed(1) : "–").padStart(7);

export function renderRows(rows: readonly PlanRow[]): string[] {
  return [
    `  ${"plan".padEnd(9)}${"pass %".padStart(7)}${"≥ A %".padStart(7)}${"races".padStart(7)}${"won %".padStart(7)}${"points".padStart(8)}`,
    ...rows.map(
      (r) =>
        `  ${r.plan.padEnd(9)}${pct(r.passed, r.runs)}${pct(r.top, r.runs)}${(r.raced / r.runs).toFixed(1).padStart(7)}${pct(r.won, r.raced)}${(r.points / r.runs).toFixed(0).padStart(8)}`,
    ),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const ctx = seasonContext(argRuleset(args));
  const runs = Number(argString(args, "runs", "160"));
  const fresh = args["new-numbers"] !== undefined;
  const difficulty = argString(args, "difficulty", "normal");
  if (!Number.isInteger(runs) || runs < 1) throw new Error("--runs: a whole number from 1");
  if (difficulty !== "normal" && difficulty !== "exigente")
    throw new Error("--difficulty: normal or exigente");
  const ids = argString(args, "falconess", "peregrina,cernicala,caracara,alcotana,eleonora");
  for (const id of ids.split(",")) {
    const base = argString(args, "base", "v3a");
    const rows = planRows(ctx, id, runs, difficulty === "exigente", base, fresh);
    console.log(
      [
        `${id}  ${difficulty}  runs ${runs}${fresh ? "  new numbers" : ""}`,
        ...renderRows(rows),
      ].join("\n"),
    );
  }
}
