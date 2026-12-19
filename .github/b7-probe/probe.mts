// B7 probe (experiment branch only, never merged): the CI's bench job (jobs.ts, the same B7 runs
// balance-barandas makes) for v3, v4 and v5, alternated, on whatever CPU this runner is.
import { readFileSync } from "node:fs";
import { runBalanceJob } from "../../apps/cli/src/balance/jobs.js";

const cpu = (readFileSync("/proc/cpuinfo", "utf8").match(/^model name\s*:\s*(.+)$/m)?.[1] ?? "?").trim();
const RUNS = Number(process.env.RUNS ?? 5);
const K1 = Number(process.env.K1 ?? 700);
for (let run = 0; run < RUNS; run++)
  for (const rs of ["v3", "v4", "v5"])
    for (const detail of ["results", "full"] as const) {
      const r = runBalanceJob({ kind: "bench", group: "bench", rs, track: "crossing", detail, k1: K1 });
      const a = r.acc;
      console.log(
        JSON.stringify({
          job: process.env.JOB ?? "local",
          cpu,
          run,
          rs,
          detail,
          p50v2: a.p50v2,
          p50: a.p50v3,
          ratio: (a.p50v3 ?? Number.NaN) / (a.p50v2 ?? Number.NaN),
        }),
      );
    }
