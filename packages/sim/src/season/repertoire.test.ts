import { loadCalendar, loadCatalogueCourses, loadContent } from "@falconess/content";
import {
  type BlackBox,
  Calendar,
  type ContentIndex,
  EventEffects,
  type Repertoire,
  RunInput,
  SeasonState,
  withCalendar,
} from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { getRuleset, RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { WORKSHOP } from "../rulesets/v5/constants.js";
import lists from "./__fixtures__/repertoires.json" with { type: "json" };
import { advanceSeason } from "./advance.js";
import type { Draft, SimContext } from "./context.js";
import { applyEffects } from "./events.js";
import { createBlackBox } from "./grade.js";
import { newSeason } from "./kin.js";
import { kitWhitesOf, offered, repertoireOf, withRepertoire } from "./repertoire.js";
import { blackBoxFor } from "./replay.js";
import { startSeason } from "./start.js";
import {
  goldFor,
  goldUnlocked,
  kitOf,
  skillAvailable,
  skillCost,
  uniqueSkillsOf,
  WorkshopError,
} from "./workshop.js";

/**
 * ADR-0042: a Falconess's repertoire. Everything here is behind the mark of the season's `start`;
 * that a season without it did not move is what `old-seasons.test.ts` proves. The ten lists are the
 * tests' own copy, laid over the real content through a calendar: changing the game's leaves these
 * rules alone.
 */
const TEN: Record<string, Repertoire> = lists;

/** The v5's season content with these repertoires in its calendar, whatever the real one brings. */
const contentWith = (repertoire: Record<string, Repertoire>): ContentIndex =>
  withCalendar(
    loadContent(),
    Calendar.parse({ ...loadCalendar("v5"), repertoire }),
    loadCatalogueCourses(),
  );
const LISTED = contentWith(TEN);
const REP: SimContext = { ruleset: RULESET_V5, content: LISTED };
const BARE: SimContext = { ruleset: RULESET_V5, content: contentWith({}) };

/** The v5 with a crew's hint at every training (`chancePm` 1000) or at none (0). */
const withHints = (ctx: SimContext, chancePm: number): SimContext => {
  const kit = { ...kitOf(ctx), crewHint: { chancePm, stepPm: 100 } };
  const ruleset: Ruleset = { ...RULESET_V5, workshop: { ...WORKSHOP, kit } };
  return { ...ctx, ruleset };
};
const SURE = withHints(REP, 1000);

type Start = Extract<RunInput, { kind: "start" }>;
const start = (falconessId: string, over: Partial<Start> = {}): Start => ({
  kind: "start",
  falconessId,
  hangar: ["shiden", "mule", "nimbus", "falke"],
  parents: [],
  ...over,
});
/** Her season with the mark. */
const marked = (falconessId: string, parents: BlackBox[] = [], ctx = REP): SeasonState =>
  startSeason(ctx, `rep-${falconessId}`, withRepertoire(ctx, start(falconessId, { parents })));

type Skills = readonly (readonly [id: string, stars: 1 | 2 | 3])[];
const factors = (skills: Skills, unique?: string): BlackBox["factors"] => ({
  stat: { stat: "agility", stars: 1 },
  aptitude: { kind: "position", key: "lead", letter: "A", stars: 1 },
  skills: skills.map(([id]) => id),
  skillStars: skills.map(([, stars]) => stars),
  ...(unique === undefined ? {} : { unique: { skill: unique, stars: 2 as const } }),
  frameAffinity: "koryu",
});
/** A mother's box: her skills, her unique, and the skills of one grandmother. */
const box = (
  falconessId: string,
  skills: Skills,
  more: { unique?: string; grandmother?: Skills; version?: "v4" | "v5" } = {},
): BlackBox => ({
  id: `b-${falconessId}`,
  rulesetVersion: more.version ?? "v5",
  falconessId,
  grade: "A",
  factors: factors(skills, more.unique),
  ancestors: more.grandmother ? [{ falconessId: "mixta", factors: factors(more.grandmother) }] : [],
  charges: 2,
  seed: "x",
  inputsHash: "00",
});

const visit = (...ids: string[]): RunInput => ({
  kind: "workshop:visit",
  ops: ids.map((skillId) => ({ op: "learn-skill", skillId })),
});
const rich = (s: SeasonState, over: Partial<SeasonState> = {}): SeasonState => ({
  ...s,
  skillPoints: 5000,
  ...over,
});
const copy = (s: SeasonState): Draft => JSON.parse(JSON.stringify(s)) as Draft;
const list = (id: string): Repertoire => {
  const r = TEN[id];
  if (r === undefined) throw new Error(`no list for ${id}`);
  return r;
};
const goldsOf = (whites: readonly string[]): string[] =>
  whites.flatMap((w) => goldFor(REP, w) ?? []);
const FALCONESS = Object.keys(TEN);

describe("the mark of the start (ADR-0042)", () => {
  it("withRepertoire marks a start only when the content brings her repertoire", () => {
    const plain = start("peregrina", { difficulty: "exigente" });
    expect(withRepertoire(BARE, plain)).toBe(plain);
    expect(withRepertoire(REP, plain)).toEqual({ ...plain, repertoire: true });
    expect(plain.repertoire).toBeUndefined();
    const one: SimContext = { ...REP, content: contentWith({ lanaria: list("lanaria") }) };
    expect(withRepertoire(one, plain)).toBe(plain);
    expect(withRepertoire(one, start("lanaria")).repertoire).toBe(true);
  });

  it("the mark goes last in the JSON, where the schema puts it: the box's hash is the same", () => {
    const plain = start("peregrina", { difficulty: "exigente" });
    const again: Start = { repertoire: true, ...plain };
    for (const s of [plain, again]) {
      const m = withRepertoire(REP, s);
      expect(Object.keys(m).at(-1)).toBe("repertoire");
      expect(JSON.stringify(RunInput.parse(m))).toBe(JSON.stringify(m));
    }
  });

  it("rejects a mark with no repertoire to read, as in every ruleset before the v5", () => {
    const m = start("peregrina", { repertoire: true });
    expect(() => startSeason(BARE, "x", m)).toThrow(/ruleset v5 has no repertoire for peregrina/);
    for (const v of ["v1", "v2", "v3", "v4"]) {
      const ctx: SimContext = { ruleset: getRuleset(v), content: loadContent() };
      expect(() => startSeason(ctx, "x", m), v).toThrow(/has no repertoire for peregrina/);
    }
  });

  it("without the mark a repertoire in the content changes nothing, start and weeks", () => {
    const parents = [box("lanaria", [["medium-kick-gold", 2]], { unique: "lanner-snap" })];
    const inputs: RunInput[] = [
      { kind: "train:agility" },
      visit("medium-kick", "medium-kick-gold"),
      { kind: "outing", manufacturer: "koryu" },
      { kind: "train:simulator" },
    ];
    const play = (ctx: SimContext) => {
      let s = rich(startSeason(ctx, "unmarked", start("peregrina", { parents })), {
        bond: { koryu: 95 },
      });
      for (const input of inputs) s = advanceSeason(ctx, s, input);
      return s;
    };
    expect(JSON.stringify(play(SURE))).toBe(JSON.stringify(play(withHints(BARE, 1000))));
    expect(repertoireOf(REP, play(SURE))).toBeUndefined();
  });

  it("she starts knowing her uniques and then the white of her repertoire", () => {
    for (const id of FALCONESS) {
      const s = marked(id);
      expect(s.repertoire, id).toBe(true);
      expect(repertoireOf(REP, s), id).toEqual(list(id));
      const uniques = uniqueSkillsOf(REP, LISTED.getFalconess(id));
      expect(s.learnedSkills, id).toEqual([...uniques, list(id).knows]);
      expect(startSeason(REP, "x", start(id)).learnedSkills, id).toEqual(uniques);
      expect(() => SeasonState.parse(s), id).not.toThrow();
    }
  });
});

describe("what the boxes open (ADR-0042)", () => {
  const opened = (parents: BlackBox[]) => marked("peregrina", parents).inheritedSkills;

  it("a white from outside opens that white and not its gold", () => {
    const s = rich(marked("peregrina", [box("lanaria", [["medium-kick", 2]])]));
    expect(s.inheritedSkills).toEqual(["medium-kick"]);
    const white = advanceSeason(REP, s, visit("medium-kick"));
    expect(white.learnedSkills).toContain("medium-kick");
    // not even with a hint: it is not hers and no box brought it
    const hinted = { ...white, skillHints: { ...white.skillHints, "medium-kick-gold": 300 } };
    expect(() => advanceSeason(REP, hinted, visit("medium-kick-gold"))).toThrow(
      /medium-kick-gold is not in her repertoire/,
    );
  });

  it("a gold from outside opens its white too, at full price", () => {
    const s = rich(marked("peregrina", [box("lanaria", [["medium-kick-gold", 2]])]));
    expect(s.inheritedSkills).toEqual(["medium-kick", "medium-kick-gold"]);
    expect(s.skillHints?.["medium-kick"]).toBeUndefined();
    expect(skillCost(REP, s, "medium-kick")).toBe(80);
    expect(skillCost(REP, s, "medium-kick-gold")).toBe(128);
    const t = advanceSeason(REP, s, visit("medium-kick", "medium-kick-gold"));
    expect(t.learnedSkills).toContain("medium-kick-gold");
  });

  it("once each: the same skill in mother and grandmother, a gold and its white apart", () => {
    const twice = box("lanaria", [["pack-kick", 1]], { grandmother: [["pack-kick", 2]] });
    expect(opened([twice])).toEqual(["pack-kick"]);
    const apart = [box("lanaria", [["pack-breath", 1]]), box("azora", [["pack-breath-gold", 1]])];
    for (const parents of [apart, [...apart].reverse()]) {
      const s = marked("peregrina", parents);
      expect([...(s.inheritedSkills ?? [])].sort()).toEqual(["pack-breath", "pack-breath-gold"]);
      // the white came in a box of its own, so it keeps its discount
      expect(s.skillHints?.["pack-breath"]).toBe(100);
    }
  });

  it("a grandmother's box opens as a mother's does", () => {
    expect(opened([box("lanaria", [], { grandmother: [["stalk-break-gold", 1]] })])).toEqual([
      "stalk-break",
      "stalk-break-gold",
    ]);
  });

  it("nothing of her repertoire is inherited: a gold of hers off the kit only gets its hint", () => {
    // lead-kick is one of Peregrina's whites and not of her kit
    expect(list("peregrina").kit).not.toContain("lead-kick");
    const without = rich(marked("peregrina"));
    const learnGold = (s: SeasonState) =>
      advanceSeason(REP, s, visit("lead-kick", "lead-kick-gold"));
    expect(() => learnGold(without)).toThrow(/lead-kick-gold needs a hint/);
    const s = rich(
      marked("peregrina", [
        box("lanaria", [
          ["lead-kick-gold", 1],
          ["mile-kick", 3],
        ]),
      ]),
    );
    expect(s).not.toHaveProperty("inheritedSkills");
    expect(learnGold(s).learnedSkills).toContain("lead-kick-gold");
  });

  it("another's unique is not listed: it is learned by its hint, as before", () => {
    const s = rich(marked("peregrina", [box("mixta", [], { unique: "mixed-arc" })]));
    expect(s).not.toHaveProperty("inheritedSkills");
    expect(advanceSeason(REP, s, visit("mixed-arc")).learnedSkills).toContain(
      "mixed-arc-inherited",
    );
    expect(() => advanceSeason(REP, rich(marked("peregrina")), visit("mixed-arc"))).toThrow(
      /unique to mixta/,
    );
  });

  it("skips what the v5 does not have: a v4 box's retired skills, a passive, an unknown id", () => {
    const old = box(
      "lanaria",
      [
        ["clean-start", 3],
        ["last-gasp", 2],
        ["pack-regen", 1],
      ],
      {
        version: "v4",
        unique: "wind-hover",
        grandmother: [["not-a-skill", 3]],
      },
    );
    expect(marked("peregrina", [old])).not.toHaveProperty("inheritedSkills");
    // and next to one that exists, only that one
    const mixed = box(
      "lanaria",
      [
        ["iron-wings", 3],
        ["pack-kick", 1],
      ],
      { version: "v4" },
    );
    expect(opened([mixed])).toEqual(["pack-kick"]);
  });

  it("without the mark the state never has it", () => {
    const parents = [box("lanaria", [["medium-kick-gold", 2]])];
    expect(startSeason(REP, "x", start("peregrina", { parents }))).not.toHaveProperty(
      "inheritedSkills",
    );
  });
});

describe("the door: what the workshop and the events may teach (ADR-0042)", () => {
  it("offers her whites, their golds, what a box opened and every unique; without the mark, all", () => {
    const s = marked("peregrina", [box("lanaria", [["medium-kick", 1]])]);
    const hers = new Set([...list("peregrina").whites, ...goldsOf(list("peregrina").whites)]);
    for (const skill of LISTED.skills.values()) {
      const open = hers.has(skill.id) || skill.id === "medium-kick" || skill.uniqueTo !== undefined;
      expect(offered(REP, s, skill.id), skill.id).toBe(open);
      expect(offered(REP, startSeason(REP, "x", start("peregrina")), skill.id)).toBe(true);
    }
    // the door does not ask whether the ruleset has the skill; the rivals and v1-v4 use that one
    expect(skillAvailable(REP, "medium-kick-gold")).toBe(true);
  });

  it("the workshop sells her repertoire and rejects the rest, in a week and in a visit", () => {
    for (const id of FALCONESS) {
      const s = rich(marked(id));
      const { whites, knows } = list(id);
      for (const skill of LISTED.skills.values()) {
        if (skill.kind !== "active" || skill.uniqueTo !== undefined) continue;
        if (skill.upgradeOf !== undefined || !skillAvailable(REP, skill.id)) continue;
        if (skill.id === knows) {
          expect(() => advanceSeason(REP, s, visit(skill.id)), id).toThrow(/already learned/);
        } else if (whites.includes(skill.id)) {
          expect(advanceSeason(REP, s, visit(skill.id)).learnedSkills).toContain(skill.id);
        } else {
          const rejected = new RegExp(`^${skill.id} is not in her repertoire$`);
          expect(() => advanceSeason(REP, s, visit(skill.id)), id).toThrow(rejected);
          const week: RunInput = {
            kind: "workshop",
            ops: [{ op: "learn-skill", skillId: skill.id }],
          };
          expect(() => advanceSeason(REP, s, week), id).toThrow(WorkshopError);
          // the same purchase goes through without the mark
          const free = rich(startSeason(REP, "x", start(id)));
          expect(advanceSeason(REP, free, visit(skill.id)).learnedSkills).toContain(skill.id);
        }
      }
    }
  });

  it("an event teaches only what the workshop would sell her", () => {
    const taught = (s: SeasonState, learnSkill: string): boolean => {
      const d = copy(s);
      applyEffects(REP, d, EventEffects.parse({ learnSkill }));
      return d.learnedSkills.includes(learnSkill);
    };
    const s = marked("peregrina", [box("lanaria", [["pack-kick", 1]])]);
    expect(taught(s, "mile-kick")).toBe(true);
    expect(taught(s, "pack-kick")).toBe(true); // a box opened it
    expect(taught(s, "stalk-kick")).toBe(false);
    expect(taught(startSeason(REP, "x", start("peregrina")), "stalk-kick")).toBe(true);
  });
});

describe("the kit of the repertoire (ADR-0042)", () => {
  // two families of Peregrina's old kit and one new, so the three cases show apart
  const mine: Repertoire = {
    knows: "sprint-kick",
    kit: ["clean-start-v5", "lead-kick"],
    whites: ["clean-start-v5", "lead-kick", "closer-kick", "sprint-kick", "mile-kick"],
  };
  const ctx: SimContext = { ...REP, content: contentWith({ peregrina: mine }) };
  const s = startSeason(ctx, "kit", withRepertoire(ctx, start("peregrina")));
  const free = startSeason(ctx, "kit", start("peregrina"));

  it("takes the place of the old kit in the hints of the start", () => {
    expect(kitWhitesOf(ctx, s)).toEqual(mine.kit);
    expect(s.skillHints).toEqual({
      "clean-start-v5": 200,
      "clean-start-gold": 200,
      "lead-kick": 200,
      "lead-kick-gold": 200,
    });
    expect(LISTED.getFalconess("peregrina").skillKit).toEqual(["closer-kick", "clean-start-v5"]);
    expect(kitWhitesOf(ctx, free)).toEqual(["closer-kick", "clean-start-v5"]);
    expect(free.skillHints).toHaveProperty("closer-kick-gold", 200);
    expect(free.skillHints).not.toHaveProperty("lead-kick-gold");
  });

  it("and in which golds need no hint: a gold of hers off the kit asks for one", () => {
    const none = (x: SeasonState) => ({ ...x, skillHints: {} });
    const open = (x: SeasonState, id: string) => goldUnlocked(ctx, none(x), id);
    expect([open(s, "lead-kick-gold"), open(s, "closer-kick-gold")]).toEqual([true, false]);
    expect([open(free, "lead-kick-gold"), open(free, "closer-kick-gold")]).toEqual([false, true]);
    expect(() => advanceSeason(ctx, rich(s), visit("closer-kick", "closer-kick-gold"))).toThrow(
      /closer-kick-gold needs a hint/,
    );
  });
});

describe("the box she leaves (ADR-0042)", () => {
  const inputs: RunInput[] = [start("peregrina"), { kind: "rest" }];
  const leave = (seed: string, learnedSkills: string[], inheritedSkills?: string[]) => {
    const d = copy(marked("peregrina"));
    Object.assign(d, { seed, learnedSkills, status: "ended", endReason: "completed", grade: "A" });
    if (inheritedSkills !== undefined) d.inheritedSkills = inheritedSkills;
    return createBlackBox(REP, d, inputs).factors;
  };
  const seeds = Array.from({ length: 40 }, (_, i) => `box-${i}`);

  it("leaves out what a box opened, before its draw: the rest is as if she had never learned it", () => {
    let kept = 0;
    for (const seed of seeds) {
      const opened = ["pack-kick", "medium-kick", "medium-kick-gold"];
      const got = leave(seed, ["pack-kick", "mile-kick", "medium-kick-gold", "lead-kick"], opened);
      const never = leave(seed, ["mile-kick", "lead-kick"]);
      expect(got, seed).toEqual(never);
      kept += got.skills.length;
    }
    expect(kept).toBeGreaterThan(0);
  });

  it("and the same skill goes in when no box opened it", () => {
    const boxes = seeds.map((seed) => leave(seed, ["pack-kick", "mile-kick"]).skills);
    expect(boxes.some((skills) => skills.includes("pack-kick"))).toBe(true);
  });
});

describe("a whole season of a buyer that tries everything (ADR-0042)", () => {
  const PARENTS: Record<"a" | "b", BlackBox> = {
    a: box(
      "mixta",
      [
        ["stalk-break-gold", 2],
        ["corner-carver", 1],
      ],
      { unique: "mixed-arc" },
    ),
    b: box("eleonora", [["canyon-sense", 2]], {
      unique: "long-tide",
      grandmother: [["closer-breath-gold", 3]],
    }),
  };
  const KINDS = ["train:agility", "train:stamina", "rest", "train:simulator", "outing"] as const;

  it("learns only her uniques, her repertoire and what her boxes opened; none of that is in her box", {
    timeout: 60_000,
  }, () => {
    const ids = [...LISTED.skills.keys()].sort();
    let opened = 0;
    let boxed = 0;
    FALCONESS.forEach((id, n) => {
      const parents = [PARENTS.a, PARENTS.b].filter((p) => p.falconessId !== id);
      const difficulty = n % 2 === 0 ? ("normal" as const) : ("exigente" as const);
      const first = withRepertoire(SURE, start(id, { parents, difficulty }));
      const inputs: RunInput[] = [first];
      let s = newSeason(SURE, `buyer-${id}`, first);
      const own = new Set([
        ...uniqueSkillsOf(SURE, LISTED.getFalconess(id)),
        ...parents.flatMap((p) =>
          p.factors.unique ? [`${p.factors.unique.skill}-inherited`] : [],
        ),
        ...list(id).whites,
        ...goldsOf(list(id).whites),
        ...(s.inheritedSkills ?? []),
      ]);
      while (s.status === "active") {
        // from another place of the list each time, so her few slots do not go to the same ones
        if (s.turn % 6 === 1)
          for (let i = 0; i < ids.length; i++) {
            const input = visit(ids[(i + s.turn * 7 + n * 11) % ids.length] ?? "");
            try {
              s = advanceSeason(SURE, rich(s), input);
              inputs.push(input);
            } catch (e) {
              if (!(e instanceof WorkshopError)) throw e;
            }
          }
        const input: RunInput = s.pendingEvent
          ? { kind: "event:choose", option: 0 }
          : { kind: KINDS[s.inputsApplied % KINDS.length] ?? "rest" };
        s = advanceSeason(SURE, s, input);
        inputs.push(input);
        for (const learned of s.learnedSkills) expect(own, id).toContain(learned);
      }
      expect(() => SeasonState.parse(s), id).not.toThrow();
      const inherited = s.learnedSkills.filter((k) => s.inheritedSkills?.includes(k));
      opened += inherited.length;
      const left = blackBoxFor(SURE, s, inputs).factors.skills;
      boxed += left.length;
      for (const k of left) expect(s.inheritedSkills ?? [], id).not.toContain(k);
    });
    // the season did reach both: some bought what a box opened, and some left skills in theirs
    expect(opened).toBeGreaterThan(3);
    expect(boxed).toBeGreaterThan(3);
  });
});
