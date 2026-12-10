/**
 * What each active skill is worth in a race of the ruleset new seasons play (`UNIQUE_RULESET`), measured paired (`unique/measure.ts`,
 * docs/design/medida-unica-heredada.md): every unique next to its inherited version (60 %, ADR-0020
 * §4) and the generic actives, on the barandas' equal field (ADR-0010), both seed bases, the four
 * stat levels and the nine catalogue tracks. A report: it changes no number.
 *
 *   pnpm exec tsx apps/cli/src/unique-report.ts [--races 360] [--bases v3a,v3b]
 *     [--levels 300,450,600,750] [--tracks sprint,steps,…] [--workers 3] [--shard 40]
 *     [--label x] [--out out/unique] [--from out/unique/unique-x.json] [--ruleset v5]
 *
 * `--ruleset` races another ruleset (default `UNIQUE_RULESET`): on v5 each skill enters as a
 * race would, by the subject's position and the course's distance (ADR-0028 §7).
 *
 * Writes out/unique/unique-<label>.json (the sums of every cell) and .md (the tables); `--from`
 * renders the tables of a saved run again without racing.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { loadCalendar } from "@falconess/content";
import { argPath, argString, parseArgs } from "./args.js";
import {
  mergeSums,
  metres,
  POSITION_CUTS,
  rate,
  UNIQUE_RULESET,
  type UniqueJob,
  type UniqueSums,
  variants,
} from "./unique/measure.js";
import { cellKey, renderReport, type SavedRun } from "./unique/report.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const args = parseArgs(process.argv.slice(2));
const list = (key: string, fallback: string) =>
  argString(args, key, fallback)
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "");
const SPEC = JSON.parse(readFileSync(join(ROOT, "apps/cli/src/balance/barandas.json"), "utf8")) as {
  measurement: { seedBases: string[]; levels: number[]; tracks: string[] };
};
const LABEL = argString(args, "label", "local");
const RULESET = argString(args, "ruleset", UNIQUE_RULESET);
const OUT = argPath(args, "out", "out/unique", ROOT);

/** Races every job of a fresh run in a pool of worker threads (as balance-barandas.ts). */
async function measure(): Promise<SavedRun> {
  const races = Number(argString(args, "races", "360"));
  const shard = Number(argString(args, "shard", "40"));
  const workers = Number(
    argString(args, "workers", String(Math.max(1, Math.min(4, availableParallelism() - 1)))),
  );
  for (const [k, v] of [
    ["races", races],
    ["shard", shard],
    ["workers", workers],
  ] as const)
    if (!Number.isInteger(v) || v < 1) {
      console.error(`--${k} must be a whole number ≥ 1`);
      process.exit(2);
    }
  const bases = list("bases", SPEC.measurement.seedBases.join(","));
  const levels = list("levels", SPEC.measurement.levels.join(",")).map(Number);
  const tracks = list("tracks", SPEC.measurement.tracks.join(","));
  const vs = variants(undefined, RULESET);
  const ids = vs.map((v) => v.id);
  const jobs: UniqueJob[] = [];
  for (const base of bases)
    for (const track of tracks)
      for (const level of levels)
        for (let k0 = 0; k0 < races; k0 += shard)
          jobs.push({
            base,
            track,
            level,
            k0,
            k1: Math.min(races, k0 + shard),
            ids,
            ruleset: RULESET,
          });

  const boot = new URL("./unique/worker-boot.mjs", import.meta.url);
  const runIn = (w: Worker, j: UniqueJob) =>
    new Promise<UniqueSums>((resolve, reject) => {
      const onMsg = (m: { ok: boolean; result?: UniqueSums; error?: string }) => {
        w.off("error", onErr);
        if (m.ok && m.result) resolve(m.result);
        else
          reject(new Error(`job ${cellKey(j.base, j.track, j.level)}: ${m.error ?? "no result"}`));
      };
      const onErr = (e: Error) => {
        w.off("message", onMsg);
        reject(e);
      };
      w.once("message", onMsg);
      w.once("error", onErr);
      w.postMessage(j);
    });

  const cells: Record<string, UniqueSums> = {};
  const t0 = Date.now();
  let next = 0;
  let done = 0;
  const one = async () => {
    const w = new Worker(boot);
    try {
      while (next < jobs.length) {
        const j = jobs[next++];
        if (!j) break;
        const r = await runIn(w, j);
        const key = cellKey(j.base, j.track, j.level);
        cells[key] = mergeSums(cells[key] ?? {}, r);
        done++;
        if (done % 50 === 0 || done === jobs.length)
          console.log(
            `  ${done}/${jobs.length} trabajos, ${((Date.now() - t0) / 1000).toFixed(0)} s`,
          );
      }
    } finally {
      await w.terminate();
    }
  };
  console.log(
    `única heredada ${LABEL}: ${jobs.length} trabajos, ${bases.length * tracks.length * levels.length * races * (ids.length + 1)} carreras, ${workers} workers`,
  );
  await Promise.all(Array.from({ length: workers }, one));
  return {
    schema: "falconess-unique-report/1",
    commit: commitOf(),
    ruleset: RULESET,
    bases,
    levels,
    tracks,
    races,
    variants: vs,
    seconds: (Date.now() - t0) / 1000,
    // keys in a fixed order, whatever job finished first
    cells: Object.fromEntries(Object.entries(cells).sort(([a], [b]) => (a < b ? -1 : 1))),
  };
}

/** HEAD's short hash, and whether the packages (the engine, the content) have changes. */
function commitOf(): string {
  try {
    const git = (...a: string[]) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" });
    const head = git("rev-parse", "--short", "HEAD").trim();
    const dirty = git("status", "--porcelain", "--", "packages").trim() !== "";
    return `${head}${dirty ? " (packages/ con cambios sin commit)" : ""}`;
  } catch {
    return "?";
  }
}

const FROM = typeof args.from === "string" ? argPath(args, "from", "", ROOT) : null;
const run: SavedRun = FROM ? JSON.parse(readFileSync(FROM, "utf8")) : await measure();
mkdirSync(OUT, { recursive: true });
const base = join(OUT, `unique-${LABEL}`);
if (!FROM) writeFileSync(`${base}.json`, `${JSON.stringify(run, null, 1)}\n`);
// each Falconess's goal tracks on the measured ruleset's calendar, for the table of the uniques at home
const GOALS = Object.fromEntries(
  Object.entries(loadCalendar(run.ruleset ?? UNIQUE_RULESET).goals ?? {}).map(([f, gs]) => [
    f,
    gs.map((g) => g.courseId),
  ]),
);
writeFileSync(`${base}.md`, `${renderReport(run, LABEL, GOALS)}\n`);

const all: UniqueSums = {};
for (const s of Object.values(run.cells)) mergeSums(all, s);
for (const v of run.variants) {
  const m = metres(all, v.id, POSITION_CUTS);
  const fired = (100 * rate(all, "act", v.id, POSITION_CUTS)).toFixed(0);
  console.log(
    `  ${v.id.padEnd(28)} ${m.mean.toFixed(2).padStart(6)} m ± ${m.half.toFixed(2)} · dispara ${fired} %`,
  );
}
const stray = run.variants.reduce((q, v) => q + (all[`stray|${v.id}`] ?? 0), 0);
console.log(`stray ${stray} · ${(run.seconds / 60).toFixed(1)} min de carreras`);
console.log(`→ ${relative(ROOT, `${base}.md`)}`);
if (stray > 0) process.exit(1);
