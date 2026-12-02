/**
 * `pnpm balance:sr [-- --falconess lanaria,primilla,chimanga --seasons 1000 --workers 4 --no-mirror]`: measures
 * SR Falconess (ADR-0022) with the guardrails' own jobs, seeds and reference player, beside the SSR
 * each one mirrors: the share of Normal seasons graded B or better (B4's metric 7) and the share of
 * Exigente seasons completed at the owner's level (E1). Report only: SR are not in the gates of
 * `barandas.json`; their bands are proposed in docs/design/sr-temporadas.md.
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
const SR = argString(args, "falconess", "lanaria,primilla,chimanga").split(",");
const MIRROR: Record<string, string> = {
  lanaria: "peregrina",
  primilla: "cernicala",
  chimanga: "caracara",
};
const SEASONS = Number(argString(args, "seasons", "1000"));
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
        w.once("message", (m: { ok: boolean; result?: JobResult; error?: string }) =>
          m.ok && m.result ? resolve(m.result) : reject(new Error(m.error ?? "no result")),
        );
        w.once("error", reject);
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
  `balance:sr ${who.join(", ")} · ${SEASONS} temporadas por base · ${jobs.length} trabajos`,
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
