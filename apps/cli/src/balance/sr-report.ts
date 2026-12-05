/**
 * `pnpm balance:sr [-- --falconess lanaria,azora --seasons 1000 --workers 4 --no-mirror --level 5]`: measures
 * SR Falconess (ADR-0022) with the guardrails' own jobs, seeds and reference player, beside the SSR
 * each one mirrors: the share of Normal seasons graded B or better (B4's metric 7) and the share of
 * Exigente seasons completed at the owner's level (E1). Report only: SR are not in the gates of
 * `barandas.json`; their bands are proposed in docs/design/sr-temporadas.md. `--level N` runs the SR
 * (never their SSR mirrors) at SR level N (ADR-0022 §4, docs/formulas.md «Nivel de una SR»).
 */
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import type { Difficulty, StatName } from "@falconess/schema";
import { argString, parseArgs } from "../args.js";
import { wilson95 } from "./barandas.js";
import type { BarandasSpec } from "./evaluate.js";
import type { BalanceJob, JobResult } from "./jobs.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const SPEC = JSON.parse(readFileSync(join(HERE, "barandas.json"), "utf8")) as BarandasSpec;
const args = parseArgs(process.argv.slice(2));
const SR = argString(
  args,
  "falconess",
  "lanaria,primilla,chimanga,alcotana,azora,eleonora,mixta",
).split(",");
const MIRROR: Record<string, string> = {
  lanaria: "peregrina",
  primilla: "cernicala",
  chimanga: "caracara",
  alcotana: "peregrina",
  azora: "cernicala",
  eleonora: "caracara",
  mixta: "cernicala",
};
const SEASONS = Number(argString(args, "seasons", "1000"));
const LEVEL = args.level === undefined ? undefined : Number(argString(args, "level", "1"));
if (LEVEL !== undefined && !(Number.isInteger(LEVEL) && LEVEL >= 1 && LEVEL <= 5))
  throw new Error(`--level must be 1 to 5, not ${String(args.level)}`);
const levelOf = (f: string) => (LEVEL !== undefined && SR.includes(f) ? { srLevel: LEVEL } : {});
const SHARD = 125;
const WORKERS = Number(
  argString(args, "workers", String(Math.max(1, Math.min(4, availableParallelism() - 1)))),
);
const BASES = SPEC.measurement.seedBases;
const gate = (id: string): Record<string, unknown> =>
  SPEC.guardrails.find((g) => g.id === id)?.gate ?? {};
const e1 = gate("E1");
const e1Parents = (e1.parents ?? {}) as Record<string, { stat: StatName; stars: 1 | 2 | 3 }[]>;

const who =
  args["no-mirror"] === true
    ? SR
    : [...new Set([...SR, ...SR.map((f) => MIRROR[f]).filter((x): x is string => !!x)])];
const jobs: BalanceJob[] = [];
for (const base of BASES)
  for (const f of who)
    for (let k0 = 0; k0 < SEASONS; k0 += SHARD) {
      const k1 = Math.min(SEASONS, k0 + SHARD);
      jobs.push({
        kind: "season",
        group: `m7/${f}/${base}`,
        rs: "v3",
        falconess: f,
        base: `m7${base}`,
        k0,
        k1,
        ...levelOf(f),
      });
      jobs.push({
        kind: "exigente",
        group: `e1/${f}/${base}`,
        rs: "v3",
        falconess: f,
        base: `e1${base}`,
        k0,
        k1,
        difficulty: e1.difficulty as Difficulty,
        statScalePm: Number(e1.statScalePm),
        parents: e1Parents[f] ?? e1Parents[MIRROR[f] ?? ""] ?? [],
        ...levelOf(f),
      });
    }

const BOOT = new URL("./worker-boot.mjs", import.meta.url);
const sums: Record<string, Record<string, number>> = {};
let next = 0;
let done = 0;
const t0 = Date.now();
async function one(): Promise<void> {
  const w = new Worker(BOOT);
  try {
    while (next < jobs.length) {
      const j = jobs[next++];
      if (!j) break;
      const r = await new Promise<JobResult>((resolve, reject) => {
        const onErr = (e: Error) => {
          w.off("message", onMsg);
          reject(e);
        };
        const onMsg = (m: { ok: boolean; result?: JobResult; error?: string }) => {
          w.off("error", onErr);
          if (m.ok && m.result) resolve(m.result);
          else reject(new Error(m.error ?? "no result"));
        };
        w.once("message", onMsg);
        w.once("error", onErr);
        w.postMessage(j);
      });
      const acc = sums[j.group] ?? {};
      sums[j.group] = acc;
      for (const [k, v] of Object.entries(r.acc)) acc[k] = (acc[k] ?? 0) + v;
      done++;
      if (done % 20 === 0 || done === jobs.length)
        console.log(
          `  ${done}/${jobs.length} trabajos, ${((Date.now() - t0) / 1000).toFixed(0)} s`,
        );
    }
  } finally {
    await w.terminate();
  }
}
console.log(
  `balance:sr ${who.join(", ")} · ${SEASONS} temporadas por base · ${jobs.length} trabajos · nivel SR ${LEVEL ?? "sin nivel"}`,
);
await Promise.all(Array.from({ length: WORKERS }, one));

const pct = (k: number, n: number) => {
  const [lo, hi] = wilson95(k, n);
  return `${n ? ((100 * k) / n).toFixed(1) : "—"} % [${lo.toFixed(1)}-${hi.toFixed(1)}]`;
};
console.log("\nFalconess    base   ≥B Normal (B4, métrica 7)    Exigente completa (E1)");
for (const f of who)
  for (const b of BASES) {
    const m = sums[`m7/${f}/${b}`] ?? {};
    const e = sums[`e1/${f}/${b}`] ?? {};
    console.log(
      `${f.padEnd(12)} ${b.padEnd(6)} ${pct(m.bOrBetter ?? 0, m.runs ?? 0).padEnd(28)} ${pct(e.completed ?? 0, e.runs ?? 0)}`,
    );
  }

// ---- what a season leaves: final stats, grades and the black box (docs/design/sr-temporadas.md) ----
const STATS = ["agility", "stamina", "technique", "courage", "intelligence"] as const;
const SHORT: Record<(typeof STATS)[number], string> = {
  agility: "Agi",
  stamina: "Res",
  technique: "Téc",
  courage: "Cor",
  intelligence: "Int",
};
const both = (kind: "m7" | "e1", f: string) => {
  const out: Record<string, number> = {};
  for (const b of BASES)
    for (const [k, v] of Object.entries(sums[`${kind}/${f}/${b}`] ?? {}))
      out[k] = (out[k] ?? 0) + v;
  return out;
};
const mean = (a: Record<string, number>, k: string, n: string) =>
  (a[k] ?? 0) / Math.max(1, a[n] ?? 0);
for (const [kind, title] of [
  ["m7", "Normal"],
  ["e1", "Exigente"],
] as const) {
  console.log(`\n${title}: stats finales (media), nota y caja negra (las dos bases juntas)`);
  console.log(
    `Falconess    ${STATS.map((st) => SHORT[st].padStart(5)).join("")}  Total  S+%  A%   B%   ≤C%   ★caja  stat3★%  única%  habil.`,
  );
  for (const f of who) {
    const a = both(kind, f);
    const n = a.runs ?? 0;
    const st = STATS.map((x) => mean(a, `stat:${x}`, "runs"));
    const g = (gs: string[]) =>
      (100 * gs.reduce((p, x) => p + (a[`grade:${x}`] ?? 0), 0)) / Math.max(1, n);
    console.log(
      `${f.padEnd(12)} ${st.map((x) => x.toFixed(0).padStart(5)).join("")}  ${st
        .reduce((p, x) => p + x, 0)
        .toFixed(0)
        .padStart(
          5,
        )}  ${g(["S", "SS"]).toFixed(0).padStart(3)}  ${g(["A"]).toFixed(0).padStart(3)}  ${g(["B"])
        .toFixed(0)
        .padStart(3)}  ${g(["C", "D", "E", "F", "G"]).toFixed(0).padStart(4)}   ${mean(
        a,
        "box:stars",
        "box:n",
      )
        .toFixed(2)
        .padStart(5)}  ${(100 * mean(a, "box:stat3", "box:n")).toFixed(0).padStart(6)}  ${(
        100 * mean(a, "box:unique", "box:n")
      )
        .toFixed(0)
        .padStart(6)}  ${mean(a, "box:skills", "box:n").toFixed(2).padStart(5)}`,
    );
  }
}
