import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  loadCalendar,
  loadCatalogueCourses,
  loadContent,
  loadSeasonContent,
} from "@falconess/content";
import { Calendar, type Repertoire, type RunInput, withCalendar } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../race/golden.js";
import { getRuleset } from "../rulesets/index.js";
import repertoire from "./__fixtures__/repertoires.json" with { type: "json" };
import type { SimContext } from "./context.js";
import { withRepertoire } from "./repertoire.js";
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

const read = (file: string): readonly OldSeason[] =>
  readFileSync(new URL(`./__fixtures__/${file}`, import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as OldSeason);

const seasons = read("old-seasons.jsonl");

const startOf = (old: OldSeason): Extract<RunInput, { kind: "start" }> => {
  const [first] = old.inputs;
  if (first?.kind !== "start") throw new Error(`${old.id}: the first input must be start`);
  return first;
};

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
      const starts = recorded.map(startOf);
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

/**
 * Ten whole v5 seasons recorded before the repertoire (ADR-0042), one per Falconess, by the
 * reference policy with a purchase plan written by hand: each buys at least one generic skill her
 * repertoire leaves out. Among the ten there are whites and golds from outside, some of them bought
 * in a week and some in a visit, another's unique that a box brought, and the white she would now
 * know from the start. A season without the repertoire's mark on its `start` keeps the v5 it was
 * played on, so none of these digests may move with a rule of the workshop, the boxes or the crews.
 *
 * Unlike the v1-v4 above, the v5 is still being balanced: an approved change of its balance (a
 * goal, a stat, a price) does move them. Record them again in that PR, with its ADR, and say there
 * how many of the ten no longer replay: that is what happens to the players' own seasons.
 */
describe("v5 seasons without a repertoire replay byte for byte, with their black box", () => {
  const recorded = read("v5-unmarked-seasons.jsonl");
  const content = loadSeasonContent("v5");
  const digests = Object.fromEntries(recorded.map((s) => [s.id, s.digest]));

  it(`the ${recorded.length} recorded seasons`, { timeout: 30_000 }, () => {
    const ctx: SimContext = { ruleset: getRuleset("v5"), content };
    const got = Object.fromEntries(recorded.map((s) => [s.id, replayed(ctx, s)]));
    expect(got).toEqual(digests);
  });

  // The calendar brings the ten repertoires: the seasons above still replay, and only the mark
  // closes the workshop. The first skill each one buys is from outside and no box of hers brought
  // it, so a marked season stops there: the purchases that prove the first half are real.
  it("the same ten on content with repertoires; with the mark, none", { timeout: 30_000 }, () => {
    const listed = withCalendar(
      loadContent(),
      Calendar.parse({ ...loadCalendar("v5"), repertoire }),
      loadCatalogueCourses(),
    );
    const ctx: SimContext = { ruleset: getRuleset("v5"), content: listed };
    const got = Object.fromEntries(recorded.map((s) => [s.id, replayed(ctx, s)]));
    expect(got).toEqual(digests);
    for (const s of recorded) {
      const inputs = [withRepertoire(ctx, startOf(s)), ...s.inputs.slice(1)];
      const bought = s.inputs.flatMap((i) => ("ops" in i ? i.ops : []));
      const first = bought.flatMap((op) => (op.op === "learn-skill" ? [op.skillId] : []))[0];
      expect(replayed(ctx, { ...s, inputs }), s.id).toBe(
        `does not replay: ${first} is not in her repertoire`,
      );
    }
  });

  // What the comment above says they buy. A new recording has to keep it: with only the first
  // purchase from outside the digests would be green and cover one rule of the workshop.
  it("what they buy is of every kind the repertoire looks at, and by both ways", () => {
    const lists: Record<string, Repertoire> = repertoire;
    const bought = recorded.flatMap((s) => {
      const { falconessId } = startOf(s);
      const mine = lists[falconessId];
      if (mine === undefined) throw new Error(`no list for ${falconessId}`);
      return s.inputs.flatMap((input) =>
        ("ops" in input ? input.ops : []).flatMap((op) => {
          if (op.op !== "learn-skill") return [];
          const { id, uniqueTo, upgradeOf } = content.getSkill(op.skillId);
          if (uniqueTo !== undefined)
            return [uniqueTo === falconessId ? "her unique" : "another's unique"];
          if (id === mine.knows) return ["the white she would now know"];
          if (mine.whites.includes(upgradeOf ?? id)) return ["hers"];
          const outside = upgradeOf === undefined ? "a white from outside" : "a gold from outside";
          return [outside, `from outside in a ${input.kind}`];
        }),
      );
    });
    expect(new Set(bought)).toEqual(
      new Set([
        "a white from outside",
        "a gold from outside",
        "from outside in a workshop",
        "from outside in a workshop:visit",
        "another's unique",
        "the white she would now know",
        "hers",
      ]),
    );
  });

  it("every Falconess, both difficulties, two parents with theirs, both ways to the workshop", () => {
    const starts = recorded.map(startOf);
    expect(starts.map((s) => s.falconessId).sort()).toEqual([...content.falconess.keys()].sort());
    expect(starts.filter((s) => s.difficulty === "exigente")).toHaveLength(5);
    for (const s of starts) {
      expect(s.parents, s.falconessId).toHaveLength(2);
      for (const p of s.parents) expect(p.ancestors?.length, p.id).toBeGreaterThan(0);
    }
    const kinds = new Set(recorded.flatMap((s) => s.inputs.map((i) => i.kind)));
    expect(kinds).toContain("workshop");
    expect(kinds).toContain("workshop:visit");
  });
});

/**
 * Three whole v5 seasons recorded on `318b2f1`, before ADR-0043, with the repertoire's mark alone:
 * in each a full bond taught «lead-kick-gold» to one who does not run in the lead, and she bought
 * it. Without `bondByPosition` they keep the order they were played with. Recording them again
 * follows the rule of the ten above.
 */
describe("v5 seasons with a repertoire and without bondByPosition replay byte for byte", () => {
  const recorded = read("v5-repertoire-seasons.jsonl");
  const ctx: SimContext = { ruleset: getRuleset("v5"), content: loadSeasonContent("v5") };

  it("the three recorded seasons; with the mark, none is the same", { timeout: 30_000 }, () => {
    expect(recorded.map((s) => startOf(s).falconessId)).toEqual([
      "peregrina",
      "cernicala",
      "caracara",
    ]);
    for (const s of recorded) {
      expect(startOf(s)).toMatchObject({ repertoire: true });
      expect(startOf(s)).not.toHaveProperty("bondByPosition");
      expect(replayed(ctx, s), s.id).toBe(s.digest);
      const inputs = [withRepertoire(ctx, startOf(s)), ...s.inputs.slice(1)];
      expect(replayed(ctx, { ...s, inputs }), s.id).not.toBe(s.digest);
    }
  });
});
