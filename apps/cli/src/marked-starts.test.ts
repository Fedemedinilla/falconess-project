import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * ADR-0042: every season the CLI starts goes through `withRepertoire`, so the guardrails, the
 * batches and `pnpm play` play the game's rules. B8 is the exception: it replays v1 to v4 as they
 * were recorded, and a mark there would be another season.
 */
const SRC = fileURLToPath(new URL(".", import.meta.url));
const UNMARKED = ["balance/invariance-api.ts"];

/** Each `start` a source builds: whether it is written inside `withRepertoire(ctx, { … })`. */
function starts(source: string): boolean[] {
  // `{ kind: "start" }` with nothing else is a type, not a start: it has no Falconess
  return [...source.matchAll(/\bkind: "start"(?! \})/g)].map((m) =>
    /\bwithRepertoire\(\s*\w+,\s*\{\s*$/.test(source.slice(0, m.index)),
  );
}

describe("the seasons the CLI starts (ADR-0042)", () => {
  const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .sort();
  const found = files.flatMap((file) => {
    const all = starts(readFileSync(`${SRC}/${file}`, "utf8"));
    return all.length === 0 ? [] : [{ file, all }];
  });

  it("carry the mark, all of them but B8's", () => {
    // a file that no longer shows up here moved its start where this test does not see it
    expect(found.map((f) => f.file)).toEqual([
      "balance/invariance-api.ts",
      "balance/jobs.ts",
      "batch/execute.ts",
      "play.ts",
      "repertoire/measure.ts",
      "season-batch.ts",
      "sim.ts",
    ]);
    for (const { file, all } of found)
      expect(all, file).toEqual(all.map(() => !UNMARKED.includes(file)));
  });

  it("tells a start without the mark from one with it, and from a type", () => {
    expect(starts('newSeason(ctx, seed, { kind: "start", falconessId })')).toEqual([false]);
    expect(starts('withRepertoire(ctx, {\n  kind: "start",\n  falconessId,\n})')).toEqual([true]);
    expect(starts('type S = Extract<RunInput, { kind: "start" }>;')).toEqual([]);
  });
});
