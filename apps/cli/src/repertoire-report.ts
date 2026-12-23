/**
 * What each white is worth to each Falconess in her own goal races, and the repertoire the approved
 * rule gives her (docs/design/medida-repertorio.md): reference seasons in Normal and Exigente, every
 * goal race run with only her uniques and once more per generic active, in the positions where she
 * has a B or better. A report: it changes no content.
 *
 *   pnpm exec tsx apps/cli/src/repertoire-report.ts [--falconess peregrina,lanaria]
 *     [--seasons 60] [--bases v3a,v3b] [--difficulties normal,exigente] [--ruleset v5]
 *     [--workers 3] [--shard 10] [--label x] [--out out/repertoire]
 *   pnpm exec tsx apps/cli/src/repertoire-report.ts --from out/repertoire/repertoire-x.json
 *
 * `--seasons` is per Falconess, difficulty and base; `--ruleset` defaults to `CURRENT_RULESET`.
 * Writes out/repertoire/repertoire-<label>.json (the sums) and .md (the lists and their tables).
 * `--from` renders a saved run again without racing, next to the file it reads and with its label
 * unless `--out` or `--label` says otherwise. A run without every Falconess in both difficulties
 * reports what it measured and gives no list.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { argPath, argRuleset, argString, parseArgs, seasonContext } from "./args.js";
import type { BarandasSpec } from "./balance/evaluate.js";
import { runnerOf, whitesOf } from "./repertoire/choose.js";
import type { RepertoireJob, RepertoireSums } from "./repertoire/measure.js";
import {
  APPROVED_RUN,
  cellKey,
  DIFFICULTIES,
  missingText,
  renderReport,
  repertoireJobs,
  repertoires,
  type SavedRun,
  warnings,
} from "./repertoire/report.js";
import { mergeSums } from "./unique/measure.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const args = parseArgs(process.argv.slice(2));

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

if (args.from === true) fail("--from needs the .json of a run");
const FROM = args.from === undefined ? null : argPath(args, "from", "", ROOT);
// a saved run is rendered next to itself, never over the .md of another one
const LABEL = argString(
  args,
  "label",
  FROM ? basename(FROM, ".json").replace(/^repertoire-/, "") : "local",
);
const OUT = argPath(args, "out", FROM ? dirname(FROM) : "out/repertoire", ROOT);

/** The values of a comma-separated flag, each one of `known` when it is given. */
function list(key: string, fallback: readonly string[], known?: readonly string[]): string[] {
  const values = argString(args, key, fallback.join(","))
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "");
  const odd = values.filter((v) => known !== undefined && !known.includes(v));
  if (odd.length > 0) fail(`--${key}: unknown ${odd.join(", ")} (${known?.join(", ")})`);
  return [...new Set(values)];
}

function whole(key: string, fallback: number): number {
  const v = Number(argString(args, key, String(fallback)));
  if (!Number.isInteger(v) || v < 1) fail(`--${key} must be a whole number ≥ 1`);
  return v;
}

/** Races every job of a fresh run in a pool of worker threads (as unique-report.ts). */
async function measure(): Promise<SavedRun> {
  const spec = JSON.parse(
    readFileSync(join(ROOT, "apps/cli/src/balance/barandas.json"), "utf8"),
  ) as BarandasSpec;
  // the owner's level is E1's: one number for the guardrail and for this measure
  const statScalePm = Number(spec.guardrails.find((g) => g.id === "E1")?.gate.statScalePm);
  if (!Number.isInteger(statScalePm)) fail("barandas.json: E1 has no statScalePm");

  const ruleset = argRuleset(args);
  const ctx = seasonContext(ruleset);
  const all = [...ctx.content.falconess.keys()].sort();
  const falconess = list("falconess", all, all);
  const wanted = list("difficulties", DIFFICULTIES, DIFFICULTIES);
  const difficulties = DIFFICULTIES.filter((d) => wanted.includes(d));
  const bases = list("bases", spec.measurement.seedBases);
  const seasons = whole("seasons", APPROVED_RUN.seasons);
  const shard = whole("shard", 10);
  const workers = whole("workers", Math.max(1, Math.min(4, availableParallelism() - 1)));
  const jobs = repertoireJobs({
    ruleset: ruleset.version,
    falconess,
    difficulties,
    bases,
    seasons,
    shard,
    statScalePm,
  });

  const boot = new URL("./repertoire/worker-boot.mjs", import.meta.url);
  const runIn = (w: Worker, j: RepertoireJob) =>
    new Promise<RepertoireSums>((resolve, reject) => {
      const onMsg = (m: { ok: boolean; result?: RepertoireSums; error?: string }) => {
        w.off("error", onErr);
        if (m.ok && m.result) resolve(m.result);
        else
          reject(
            new Error(
              `job ${cellKey(j.falconess, j.difficulty)} ${j.base} ${j.k0}: ${m.error ?? "no result"}`,
            ),
          );
      };
      const onErr = (e: Error) => {
        w.off("message", onMsg);
        reject(e);
      };
      w.once("message", onMsg);
      w.once("error", onErr);
      w.postMessage(j);
    });

  const results: RepertoireSums[] = [];
  const t0 = Date.now();
  let next = 0;
  let done = 0;
  const one = async () => {
    const w = new Worker(boot);
    try {
      while (next < jobs.length) {
        const i = next++;
        const j = jobs[i];
        if (!j) break;
        results[i] = await runIn(w, j);
        done++;
        if (done % 20 === 0 || done === jobs.length)
          console.log(
            `  ${done}/${jobs.length} trabajos, ${((Date.now() - t0) / 1000).toFixed(0)} s`,
          );
      }
    } finally {
      await w.terminate();
    }
  };
  console.log(
    `repertorio ${LABEL}: ${jobs.length} trabajos, ${falconess.length * difficulties.length * bases.length * seasons} temporadas de la ${ruleset.version}, ${workers} workers`,
  );
  await Promise.all(Array.from({ length: workers }, one));

  // added in job order, whatever job finished first: the same run gives the same file
  const cells: Record<string, RepertoireSums> = {};
  jobs.forEach((j, i) => {
    const key = cellKey(j.falconess, j.difficulty);
    cells[key] = mergeSums(cells[key] ?? {}, results[i] ?? {});
  });
  return {
    schema: "falconess-repertoire-report/1",
    commit: commitOf(),
    ruleset: ruleset.version,
    bases,
    difficulties,
    seasons,
    statScalePm,
    seconds: (Date.now() - t0) / 1000,
    runners: all.map((id) => runnerOf(ctx, id)),
    whites: whitesOf(ctx),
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

function load(file: string): SavedRun {
  const run = JSON.parse(readFileSync(file, "utf8")) as SavedRun;
  if (run.schema !== "falconess-repertoire-report/1")
    fail(`--from: ${file} is not a run of repertoire-report.ts`);
  return run;
}

const run = FROM ? load(FROM) : await measure();
mkdirSync(OUT, { recursive: true });
const base = join(OUT, `repertoire-${LABEL}`);
if (!FROM) writeFileSync(`${base}.json`, `${JSON.stringify(run)}\n`);
writeFileSync(`${base}.md`, `${renderReport(run, LABEL)}\n`);

const chosen = repertoires(run);
if (chosen)
  for (const [id, r] of Object.entries(chosen))
    console.log(
      `  ${id.padEnd(10)} sabe ${r.knows.join() || "—"} · kit ${r.kit.join(", ") || "—"} · ${r.whites.length}: ${r.whites.join(", ")}`,
    );
else console.log(`  sin listas: falta medir ${missingText(run)}`);
for (const w of warnings(run)) console.log(`  aviso: ${w}`);
console.log(`→ ${relative(ROOT, `${base}.md`)}`);
