import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { loadSeasonContent } from "@falconess/content";
import type { RunInput } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../race/golden.js";
import { getRuleset } from "../rulesets/index.js";
import type { SimContext } from "./context.js";
import { blackBoxFor, replaySeason } from "./replay.js";

/**
 * A saved season is its seed and its inputs, replayed whole on load: the old rulesets must give
 * the same season and the same black box forever. B8 and `v1-invariance.test.ts` replay seasons
 * without parents, in Normal, and never look at the box, so a change to the inheritance or to the
 * box's draw moved old saves with every test green. These 60 seasons cover that: the ten Falconess
 * in each version, all with two parents (and their grandparents from v3 on), v3 and v4 also in
 * Exigente, with other wings, parts, positions and bought skills than the reference policy's.
 *
 * One JSON per line: the inputs are recorded, not a policy, so changing a policy moves nothing. If
 * one fails, an old season moved. Put the change behind its ruleset; recording the digest again
 * needs an ADR, as in B8. For a field the state gains, hash it in its old shape (`legacyState`).
 */
type OldSeason = {
  readonly id: string;
  readonly ruleset: string;
  readonly digest: string;
  readonly seed: string;
  readonly inputs: readonly RunInput[];
};

const seasons = readFileSync(new URL("./__fixtures__/old-seasons.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line) as OldSeason);

/** The digest of the season and its box, or why it no longer replays. */
function replayed(ctx: SimContext, old: OldSeason): string {
  try {
    const s = replaySeason(ctx, old.seed, old.inputs);
    const text = canonicalJson(s) + canonicalJson(blackBoxFor(ctx, s, old.inputs));
    return createHash("sha256").update(text).digest("hex").slice(0, 24);
  } catch (e) {
    return `does not replay: ${(e as Error).message}`;
  }
}

describe("old seasons replay byte for byte, with their black box", () => {
  for (const version of ["v1", "v2", "v3", "v4"]) {
    const recorded = seasons.filter((s) => s.ruleset === version);
    const content = loadSeasonContent(version);

    it(`${version}: the ${recorded.length} recorded seasons`, { timeout: 30_000 }, () => {
      const ctx: SimContext = { ruleset: getRuleset(version), content };
      const got = Object.fromEntries(recorded.map((s) => [s.id, replayed(ctx, s)]));
      expect(got).toEqual(Object.fromEntries(recorded.map((s) => [s.id, s.digest])));
    });

    it(`${version}: every Falconess, always with two parents`, () => {
      const starts = recorded.map((s) => {
        const [first] = s.inputs;
        if (first?.kind !== "start") throw new Error(`${s.id}: the first input must be start`);
        return first;
      });
      expect(starts.map((s) => s.parents.length)).toEqual(recorded.map(() => 2));
      const roster = [...content.falconess.keys()].sort();
      for (const difficulty of version === "v3" || version === "v4"
        ? [undefined, "exigente"]
        : [undefined]) {
        const played = starts.filter((s) => s.difficulty === difficulty).map((s) => s.falconessId);
        expect(played.sort(), difficulty ?? "normal").toEqual(roster);
      }
    });
  }
});
