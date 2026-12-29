import { loadSeasonContent } from "@falconess/content";
import type { BlackBox, Position, RunInput, SeasonState } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { getRuleset, RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { advanceSeason } from "./advance.js";
import type { SimContext } from "./context.js";
import { optionalOffers } from "./optional.js";
import { bestLetterPosition, offered, withRepertoire } from "./repertoire.js";
import { blackBoxFor, replaySeason } from "./replay.js";
import { rivalHintOf, rivalHintPool, teachRivalHint } from "./rival-hint.js";
import { startSeason } from "./start.js";
import { goldFor, goldUnlocked, hintCap, skillCost } from "./workshop.js";

/** ADR-0053: a rival's technique, behind the `rivalHints` mark of the start. */
const ctx: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const K = RULESET_V5.season.optionalRaces?.rivalHint;
if (K === undefined) throw new Error("v5 has rival hints");
type Start = Extract<RunInput, { kind: "start" }>;

const startOf = (falconessId = "peregrina", extra: Partial<Start> = {}): Start => ({
  ...withRepertoire(ctx, {
    kind: "start",
    falconessId,
    hangar: ["kite", "mule"],
    parents: [] as BlackBox[],
  }),
  ...extra,
});
const marked = { rivalHints: true } as const;
const begin = (seed: string, id = "peregrina", extra: Partial<Start> = marked) =>
  startSeason(ctx, seed, startOf(id, extra));
const all = (n: number) => ({
  agility: n,
  stamina: n,
  technique: n,
  courage: n,
  intelligence: n,
});

function toOffer(s: SeasonState): SeasonState {
  let at = s;
  while (optionalOffers(ctx, at).length === 0) at = advanceSeason(ctx, at, { kind: "rest" });
  return at;
}
const race = (s: SeasonState, position?: Position): RunInput => {
  const offer = optionalOffers(ctx, s)[0];
  if (offer === undefined) throw new Error("no offer");
  return {
    kind: "race:optional",
    courseId: offer.courseId,
    ...(position === undefined ? {} : { position }),
  };
};
/** The first optional race of a season, with stats that decide her place. */
function raced(seed: string, n: number, extra: Partial<Start> = marked, id = "peregrina") {
  const before = { ...toOffer(begin(seed, id, extra)), stats: all(n) };
  const after = advanceSeason(ctx, before, race(before));
  const result = after.raceResults.at(-1);
  if (result === undefined) throw new Error("no race");
  return { before, after, result };
}
const draft = (s: SeasonState): SeasonState => JSON.parse(JSON.stringify(s));
const SEEDS = Array.from({ length: 25 }, (_, i) => `rival-${i}`);

describe("the mark", () => {
  it("without it a race teaches nothing, and the season is the one of before", () => {
    for (const seed of SEEDS.slice(0, 8)) {
      const plain = raced(seed, 900, {});
      expect(plain.after).not.toHaveProperty("rivalHints");
      expect(plain.result.optional).not.toHaveProperty("hint");
      expect(plain.after.skillHints).toEqual(plain.before.skillHints);
      // with it only the hint is new: no draw, stat or point of the season moves
      const { after, result } = raced(seed, 900);
      const { rivalHints, skillHints: _s, inheritedSkills: _i, raceResults, ...rest } = after;
      const { skillHints: _p, inheritedSkills: _q, raceResults: was, ...expected } = plain.after;
      expect(rivalHints).toBe(true);
      expect(rest).toEqual(expected);
      const { hint: _h, ...optional } = result.optional ?? { stars: 1, points: 0 };
      expect([...raceResults.slice(0, -1), { ...result, optional }]).toEqual(was);
    }
  });

  it("is an error without optional races and on a ruleset without the rule", () => {
    const { optionalRaces: _, ...plain } = startOf("peregrina", marked);
    expect(() => startSeason(ctx, "x", plain)).toThrow(/needs the season's optional races/);
    const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
    const marks = { rivalHints: true, optionalRaces: true } as const;
    expect(() => rivalHintOf(v4, marks)).toThrow(/ruleset v4 has no rivalHints/);
    expect(rivalHintOf(ctx, marks)).toEqual(K);
    for (const v of ["v1", "v2", "v3", "v4"])
      expect(getRuleset(v).season.optionalRaces?.rivalHint, v).toBeUndefined();
  });

  it("no new season carries it yet", () => {
    expect(startOf()).not.toHaveProperty("rivalHints");
    expect(withRepertoire(ctx, startOf("peregrina", marked)).rivalHints).toBe(true);
  });
});

describe("a rival's technique", () => {
  it("comes with a place among the first three, never below", () => {
    const places = new Set<number>();
    for (const seed of SEEDS)
      for (const n of [100, 220, 900]) {
        const { result } = raced(seed, n);
        places.add(result.place);
        expect(result.optional?.hint !== undefined, `${seed} ${result.place}`).toBe(
          result.place <= 3,
        );
      }
    expect([...places].some((p) => p <= 3)).toBe(true);
    expect([...places].some((p) => p > 3)).toBe(true);
    // the edge, with the same race
    const { before, result } = raced("edge", 900);
    const course = ctx.content.getCourse(result.courseId);
    const at = (place: number) => teachRivalHint(ctx, draft(before), { ...result, place }, course);
    expect(at(3)).toBeDefined();
    expect(at(4)).toBeUndefined();
  });

  it("is a skill that fires on that track in the position she ran", () => {
    const lengthOf = (id: string) =>
      ctx.content.getCourse(id).segments.reduce((a, s) => a + s.length, 0);
    const s = draft(begin("pool"));
    for (const courseId of ctx.content.raceOffers?.catalogue ?? [])
      for (const position of ["lead", "pack", "stalk", "closer"] as const) {
        const course = ctx.content.getCourse(courseId);
        const pool = rivalHintPool(ctx, s, course, position);
        expect(pool.length, `${courseId} ${position}`).toBeGreaterThan(0);
        for (const id of pool) {
          const k = ctx.content.getSkill(id);
          if (k.kind !== "active") throw new Error(id);
          expect([undefined, position]).toContain(k.trigger.runningPosition);
          expect(k.uniqueTo ?? k.upgradeOf ?? k.inheritOf).toBeUndefined();
          expect(RULESET_V5.workshop?.retiredSkills).not.toContain(id);
          if (k.trigger.segment !== undefined)
            expect(course.segments.map((g) => g.type)).toContain(k.trigger.segment);
        }
        // one distance at most: every track has the kick of its own and of no other
        const kicks = pool.filter((id) => /^(sprint|mile|medium|long)-kick$/.test(id));
        expect(kicks.length, `${courseId} ${lengthOf(courseId)}`).toBeLessThanOrEqual(1);
      }
  });

  it("takes 10 % off the skill and off its gold, and unlocks both for this season", () => {
    let outside = 0;
    let own = 0;
    for (const seed of SEEDS) {
      const { before, after, result } = raced(seed, 900);
      const white = result.optional?.hint;
      if (white === undefined) continue;
      const gold = goldFor(ctx, white);
      for (const id of [white, ...(gold === undefined ? [] : [gold])]) {
        const was = before.skillHints?.[id] ?? 0;
        expect(after.skillHints?.[id]).toBe(Math.min(hintCap(ctx), was + K.stepPm));
        expect(skillCost(ctx, after, id)).toBeLessThan(skillCost(ctx, before, id));
        expect(offered(ctx, after, id)).toBe(true);
        expect(goldUnlocked(ctx, after, id)).toBe(true);
      }
      if (offered(ctx, before, white)) {
        // hers already: it is not «inherited», or it would never go into her box
        own++;
        expect(after.inheritedSkills ?? []).not.toContain(white);
      } else {
        outside++;
        expect(after.inheritedSkills).toContain(white);
        const rich = { ...after, skillPoints: 999 };
        const learn: RunInput = {
          kind: "workshop:visit",
          ops: [{ op: "learn-skill", skillId: white }],
        };
        expect(advanceSeason(ctx, rich, learn).learnedSkills).toContain(white);
        expect(() => advanceSeason(ctx, { ...before, skillPoints: 999 }, learn)).toThrow(
          /not in her repertoire/,
        );
      }
    }
    expect(outside).toBeGreaterThan(0);
    expect(own).toBeGreaterThan(0);
  });

  it("goes to what she has not learned, then to the golds she lacks, then to nothing", () => {
    const { before, result } = raced("order", 900);
    const course = ctx.content.getCourse(result.courseId);
    const s = draft(before);
    const pool = rivalHintPool(ctx, s, course, result.position);
    s.learnedSkills = [...s.learnedSkills, ...pool];
    const golds = rivalHintPool(ctx, s, course, result.position);
    expect(golds.length).toBeGreaterThan(0);
    for (const w of golds) expect(goldFor(ctx, w), w).toBeDefined();
    const white = teachRivalHint(ctx, s, result, course) ?? "";
    // a white she knows gets no hint; its gold does
    expect(s.skillHints?.[white]).toBe(before.skillHints?.[white]);
    expect(s.skillHints?.[goldFor(ctx, white) ?? ""]).toBeGreaterThan(
      before.skillHints?.[goldFor(ctx, white) ?? ""] ?? 0,
    );
    s.learnedSkills = s.learnedSkills.map((id) => goldFor(ctx, id) ?? id);
    const known = draft(s);
    expect(rivalHintPool(ctx, s, course, result.position)).toEqual([]);
    expect(teachRivalHint(ctx, s, result, course)).toBeUndefined();
    expect(s).toEqual(known);
  });

  it("a skill at the discount's cap is left for another", () => {
    const { before, result } = raced("cap", 900);
    const course = ctx.content.getCourse(result.courseId);
    const s = draft(before);
    const [first = "", ...rest] = rivalHintPool(ctx, s, course, result.position);
    s.skillHints = { ...s.skillHints, [first]: hintCap(ctx) };
    expect(rivalHintPool(ctx, s, course, result.position)).toEqual(rest);
  });
});

describe("a season that learns from its rivals", () => {
  // one season each: a whole one takes a second on a slow runner
  it.each([
    ["cernicala", "a"],
    ["lanaria", "a"],
    ["mixta", "a"],
  ])(
    "%s replays to the same state and box, which never carries what a rival opened",
    (id, seed) => {
      const start = startOf(id, marked);
      let s = startSeason(ctx, seed, start);
      const inputs: RunInput[] = [start];
      const step = (input: RunInput) => {
        inputs.push(input);
        s = advanceSeason(ctx, s, input);
      };
      while (s.status === "active") {
        const buy = s.inheritedSkills?.find(
          (x) =>
            ctx.content.getSkill(x).upgradeOf === undefined &&
            !s.learnedSkills.includes(x) &&
            !s.learnedSkills.includes(goldFor(ctx, x) ?? "") &&
            skillCost(ctx, s, x) <= s.skillPoints,
        );
        if (buy !== undefined)
          step({ kind: "workshop:visit", ops: [{ op: "learn-skill", skillId: buy }] });
        if (s.fatigue > 50 || s.injuryTurns > 0) step({ kind: "rest" });
        else if (optionalOffers(ctx, s).length > 0) step(race(s, bestLetterPosition(ctx, s)));
        else step({ kind: "train:agility" });
      }
      const again = replaySeason(ctx, seed, inputs);
      expect(again).toEqual(s);
      const box = blackBoxFor(ctx, s, inputs);
      expect(blackBoxFor(ctx, again, inputs)).toEqual(box);
      const learned = s.learnedSkills.filter((x) => s.inheritedSkills?.includes(x));
      expect(learned.length).toBeGreaterThan(0);
      // the box's luck comes from the season's seed: twenty boxes of the same season
      const skillsOf = (state: SeasonState) =>
        Array.from({ length: 20 }, (_, k) => {
          const luck = { ...state, seed: `${seed}/${k}` };
          return blackBoxFor(ctx, luck, inputs)?.factors?.skills ?? [];
        }).flat();
      for (const x of learned) expect(skillsOf(s)).not.toContain(x);
      // without the note of what was opened, some of them would carry it
      const { inheritedSkills: _, ...unnoted } = s;
      expect(skillsOf(unnoted).some((x) => learned.includes(x))).toBe(true);
    },
  );
});
