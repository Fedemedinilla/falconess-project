import {
  loadCalendar,
  loadCatalogueCourses,
  loadContent,
  loadSeasonContent,
} from "@falconess/content";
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
// the web and the CLI read these from the package: they are tested through its index
import {
  bestLetterPosition,
  kitWhitesOf,
  offered,
  repertoireOf,
  withRepertoire,
} from "../index.js";
import { getRuleset, RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { WORKSHOP } from "../rulesets/v5/constants.js";
import lists from "./__fixtures__/repertoires.json" with { type: "json" };
import { advanceSeason } from "./advance.js";
import type { Draft, SimContext } from "./context.js";
import { applyEffects } from "./events.js";
import { createBlackBox } from "./grade.js";
import { newSeason } from "./kin.js";
import { blackBoxFor } from "./replay.js";
import { startSeason } from "./start.js";
import {
  goldFor,
  goldOf,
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
const NEVER = withHints(REP, 0);
const CAP = RULESET_V5.season.inheritance?.luck?.skillDiscountMaxPm ?? 0;
const BOND_PM = kitOf(REP).bondGoldPm;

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
const upgradeOf = (id: string) => LISTED.getSkill(id).upgradeOf;
/** The skills whose hint rose between two states, by how much. */
const risen = (a: SeasonState, b: SeasonState): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [id, pm] of Object.entries(b.skillHints ?? {})) {
    const by = pm - (a.skillHints?.[id] ?? 0);
    if (by !== 0) out[id] = by;
  }
  return out;
};
const list = (id: string): Repertoire => {
  const r = TEN[id];
  if (r === undefined) throw new Error(`no list for ${id}`);
  return r;
};
const goldsOf = (whites: readonly string[]): string[] =>
  whites.flatMap((w) => goldFor(REP, w) ?? []);
const FALCONESS = Object.keys(TEN);
const CREWS = ["altair", "boneyard", "koryu", "lumiere", "steinhaus"];

describe("the mark of the start (ADR-0042)", () => {
  it("withRepertoire marks a start only when the content brings her repertoire", () => {
    const plain = start("peregrina", { difficulty: "exigente" });
    expect(withRepertoire(BARE, plain)).toBe(plain);
    expect(withRepertoire(REP, plain)).toEqual({
      ...plain,
      repertoire: true,
      bondByPosition: true,
      optionalRaces: true,
    });
    expect(plain.repertoire).toBeUndefined();
    const one: SimContext = { ...REP, content: contentWith({ lanaria: list("lanaria") }) };
    expect(withRepertoire(one, plain)).toBe(plain);
    expect(withRepertoire(one, start("lanaria")).repertoire).toBe(true);
  });

  it("the marks go last in the JSON, where the schema puts it: the box's hash is the same", () => {
    const plain = start("peregrina", { difficulty: "exigente" });
    const again: Start = { repertoire: true, ...plain };
    for (const s of [plain, again]) {
      const m = withRepertoire(REP, s);
      expect(Object.keys(m).slice(-3)).toEqual(["repertoire", "bondByPosition", "optionalRaces"]);
      expect(JSON.stringify(RunInput.parse(m))).toBe(JSON.stringify(m));
    }
  });

  it("rejects a mark with no repertoire to read, as in every ruleset before the v5", () => {
    const m = start("peregrina", { repertoire: true });
    expect(() => startSeason(BARE, "x", m)).toThrow(/ruleset v5 has no repertoire for peregrina/);
    for (const v of ["v1", "v2", "v3", "v4"]) {
      const ctx: SimContext = { ruleset: getRuleset(v), content: loadSeasonContent(v) };
      for (const id of FALCONESS) {
        const plain = start(id);
        expect(withRepertoire(ctx, plain), `${v} ${id}`).toBe(plain);
        expect(() => startSeason(ctx, "x", { ...plain, repertoire: true }), v).toThrow(
          `ruleset ${v} has no repertoire for ${id}`,
        );
      }
    }
  });

  it("rejects bondByPosition without a repertoire: it would only change her box (ADR-0043)", () => {
    const alone = start("peregrina", { bondByPosition: true });
    expect(() => startSeason(REP, "x", alone)).toThrow(/bondByPosition needs/);
  });

  it("rejects a repertoire with a white the ruleset retired, which the calendar cannot see", () => {
    const { whites, knows, kit } = list("peregrina");
    const others = whites.filter((w) => w !== knows);
    for (const r of [
      { knows: "clean-start", kit, whites: ["clean-start", ...others] },
      { knows, kit, whites: [...whites.slice(0, 7), "clean-start"] },
    ]) {
      const ctx: SimContext = { ...REP, content: contentWith({ peregrina: r }) };
      const plain = start("peregrina");
      expect(() => startSeason(ctx, "x", withRepertoire(ctx, plain))).toThrow(
        /repertoire of peregrina: clean-start is not in ruleset v5/,
      );
      expect(() => startSeason(ctx, "x", plain)).not.toThrow();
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
          // and that is the reason she gets also when she could not pay for it
          expect(() => advanceSeason(REP, marked(id), visit(skill.id)), id).toThrow(rejected);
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

describe("a crew's hint at a training (ADR-0042)", () => {
  /** Her next training with these crews standing there, in this order. */
  const train = (
    ctx: SimContext,
    s: SeasonState,
    crews: string | readonly string[],
    seed = s.seed,
  ): SeasonState =>
    advanceSeason(
      ctx,
      { ...s, seed, crewPresence: { ...s.crewPresence, "train:agility": [crews].flat() } },
      { kind: "train:agility" },
    );
  const hintOf = (s: SeasonState) => s.log.at(-1)?.hints;
  const seeds = Array.from({ length: 24 }, (_, i) => `hint-${i}`);
  /** The families `crew` picked over 24 seeds, sorted; each hint checked on the way. */
  const picks = (s: SeasonState, crew = "koryu"): string[] => {
    const out = new Set<string>();
    for (const seed of seeds) {
      const t = train(SURE, s, crew, seed);
      const hints = hintOf(t);
      if (hints === undefined) {
        expect(risen(s, t)).toEqual({});
        out.add("nothing");
        continue;
      }
      expect(hints).toEqual([{ source: "crew", crew, skill: expect.any(String) }]);
      const white = hints[0]?.skill ?? "";
      const up = Object.entries(risen(s, t));
      expect(up.length, white).toBeGreaterThan(0);
      for (const [id, by] of up) {
        expect([white, goldFor(SURE, white)], id).toContain(id);
        expect(s.learnedSkills, id).not.toContain(id);
        expect(by, id).toBeLessThanOrEqual(100);
      }
      out.add(white);
    }
    return [...out].sort();
  };
  /** The same state with these golds over their whites, as the workshop leaves them. */
  const withGolds = (s: SeasonState, golds: readonly string[]): SeasonState => {
    const whites = new Set(golds.map(upgradeOf));
    return {
      ...s,
      learnedSkills: [...s.learnedSkills.filter((id) => !whites.has(id)), ...golds],
    };
  };

  it("first its own families that are hers", () => {
    // Koryu: closer-kick, clean-start-v5, closer-breath; only one of them is Peregrina's
    expect(picks(marked("peregrina"))).toEqual(["clean-start-v5"]);
    expect(picks(marked("lanaria"))).toEqual(["closer-breath", "closer-kick"]);
  });

  it("then any family of hers with a gold, then her whites with none, then nothing", () => {
    const s = marked("peregrina");
    const { whites } = list("peregrina");
    const done = withGolds(s, ["clean-start-gold"]);
    expect(picks(done)).toEqual(["curve-breath", "lead-kick"]);
    const golds = withGolds(s, goldsOf(whites));
    // sprint-kick is the one she knew from the start
    expect(picks(golds)).toEqual(["gravity-friend", "lead-breath", "mile-kick", "second-wind"]);
    const all = {
      ...golds,
      learnedSkills: [...golds.learnedSkills, "gravity-friend", "lead-breath", "mile-kick"],
    };
    expect(picks(all)).toEqual(["second-wind"]);
    const learned = { ...all, learnedSkills: [...all.learnedSkills, "second-wind"] };
    expect(picks(learned)).toEqual(["nothing"]);
  });

  it("a hint at the top gains nothing: the crew goes on to another family", () => {
    const s = marked("peregrina");
    const at = (hints: Record<string, number>) => ({ ...s, skillHints: hints });
    expect(picks(at({ "clean-start-v5": CAP, "clean-start-gold": CAP }))).toEqual([
      "curve-breath",
      "lead-kick",
    ]);
    // one of the two below the top is enough to stay
    expect(picks(at({ "clean-start-v5": CAP, "clean-start-gold": CAP - 50 }))).toEqual([
      "clean-start-v5",
    ]);
    expect(picks(at({ "clean-start-v5": CAP - 50, "clean-start-gold": CAP }))).toEqual([
      "clean-start-v5",
    ]);
    const top = Object.fromEntries(
      list("peregrina").whites.flatMap((w) => [
        [w, CAP],
        [goldFor(REP, w) ?? w, CAP],
      ]),
    );
    expect(picks(at(top))).toEqual(["nothing"]);
  });

  it("a white she learned gets none, its gold does; without the mark both do", () => {
    const learned = (s: SeasonState) => ({
      ...s,
      learnedSkills: [...s.learnedSkills, "clean-start-v5"],
    });
    const s = learned(marked("peregrina"));
    expect(risen(s, train(SURE, s, "koryu"))).toEqual({ "clean-start-gold": 100 });
    // the white learned and the gold at the top: nothing left in that family
    const top = { ...s, skillHints: { ...s.skillHints, "clean-start-gold": CAP } };
    expect(picks(top)).toEqual(["curve-breath", "lead-kick"]);
    const free = learned(startSeason(SURE, "x", start("peregrina")));
    const both = seeds.map((seed) => risen(free, train(SURE, free, "koryu", seed)));
    expect(both).toContainEqual({ "clean-start-v5": 100, "clean-start-gold": 100 });
  });

  it("two crews at one training: the second looks at what the first one just raised", () => {
    // one hint away from the top: Koryu, whose only family of Peregrina's is this one, finishes it
    const s = {
      ...marked("peregrina"),
      skillHints: { "clean-start-v5": CAP - 100, "clean-start-gold": CAP - 100 },
    };
    expect(picks(s, "boneyard")).toEqual(["clean-start-v5", "curve-breath"]);
    for (const seed of seeds)
      expect(hintOf(train(SURE, s, ["koryu", "boneyard"], seed)), seed).toEqual([
        { source: "crew", crew: "koryu", skill: "clean-start-v5" },
        { source: "crew", crew: "boneyard", skill: "curve-breath" },
      ]);
  });

  it("draws from the stream of a season without the mark: the same family when the pool is the same", () => {
    // the three families of Koryu are hers here, so both seasons draw among the same three
    const mine: Repertoire = {
      knows: "sprint-kick",
      kit: ["closer-kick", "clean-start-v5"],
      whites: ["closer-breath", "clean-start-v5", "closer-kick", "sprint-kick", "mile-kick"],
    };
    const ctx = withHints({ ...REP, content: contentWith({ peregrina: mine }) }, 1000);
    const first = start("peregrina");
    const drawn = (input: Start): (string | undefined)[] => {
      const s = startSeason(ctx, "stream", input);
      return seeds.map((seed) => hintOf(train(ctx, s, "koryu", seed))?.[0]?.skill);
    };
    const withMark = drawn(withRepertoire(ctx, first));
    expect(new Set(withMark).size).toBe(3);
    expect(withMark).toEqual(drawn(first));
  });

  it("draws nothing from the season's own streams: the rest of the week is the same", () => {
    const s = marked("peregrina");
    const bare = (t: SeasonState) => ({
      ...t,
      skillHints: undefined,
      log: t.log.map(({ hints: _, ...e }) => e),
    });
    expect(bare(train(SURE, s, "koryu"))).toEqual(bare(train(NEVER, s, "koryu")));
  });

  it("the fifty pairs: always something useful, never from outside, now and with its golds learned", () => {
    for (const id of FALCONESS) {
      const { whites } = list(id);
      const s = marked(id);
      for (const crew of CREWS) {
        const families = LISTED.getManufacturer(crew).crew.hints ?? [];
        const learned = withGolds(s, goldsOf(families.filter((w) => whites.includes(w))));
        for (const from of [s, learned]) {
          for (const white of picks(from, crew)) {
            expect(whites, `${crew} and ${id}`).toContain(white);
            // useful: the family is not finished
            expect(goldOf(REP, from.learnedSkills, white), `${crew} and ${id}`).toBeUndefined();
          }
        }
      }
    }
  });
});

describe("the gold of a full bond (ADR-0042)", () => {
  /** Wings of each crew: an outing goes with a crew of her hangar. */
  const WINGS: Record<string, string> = {
    altair: "nimbus",
    boneyard: "mule",
    koryu: "shiden",
    lumiere: "sylphe",
    steinhaus: "falke",
  };
  /** The bond with `crew` reaches the top on an outing. */
  const reach = (s: SeasonState, crew: string): SeasonState =>
    advanceSeason(
      NEVER,
      { ...s, hangar: [WINGS[crew] ?? ""], bond: { [crew]: 95 } },
      { kind: "outing", manufacturer: crew },
    );
  const taught = (s: SeasonState, crew: string): string | undefined => {
    const t = reach(s, crew);
    const hints = t.log.at(-1)?.hints;
    if (hints === undefined) {
      expect(risen(s, t)).toEqual({});
      return undefined;
    }
    const gold = hints[0]?.skill ?? "";
    expect(hints).toEqual([{ source: "bond", crew, skill: gold }]);
    expect(t.skillHints?.[gold]).toBe(BOND_PM);
    expect(goldUnlocked(NEVER, t, gold)).toBe(true);
    const white = upgradeOf(gold) ?? "";
    for (const id of Object.keys(risen(s, t))) expect([gold, white]).toContain(id);
    if (!s.learnedSkills.includes(white))
      expect(t.skillHints?.[white]).toBeGreaterThanOrEqual(BOND_PM);
    else expect(risen(s, t)).not.toHaveProperty(white);
    return gold;
  };

  /** A season started before ADR-0043: her repertoire, and no `bondByPosition`. */
  const before = (id: string): SeasonState => {
    const { bondByPosition: _, ...first } = withRepertoire(REP, start(id));
    const s = startSeason(REP, `rep-${id}`, first);
    expect(s.bondByPosition).toBeUndefined();
    return s;
  };
  /** Every gold the crew teaches from here on, one full bond after another. */
  const all = (from: SeasonState, crew: string): (string | undefined)[] => {
    let s = from;
    const order: (string | undefined)[] = [];
    for (let i = 0; i < 5; i++) {
      order.push(taught(s, crew));
      s = { ...s, skillHints: reach(s, crew).skillHints ?? {} };
    }
    return order;
  };

  it("is first one that fires in her best position, the crew's own among those (ADR-0043)", () => {
    // Peregrina runs as a closer: Steinhaus's own, lead-kick, needs the lead
    const s = marked("peregrina");
    expect(s.bondByPosition).toBe(true);
    expect(bestLetterPosition(REP, s)).toBe("closer");
    expect(taught(before("peregrina"), "steinhaus")).toBe("lead-kick-gold");
    expect(taught(s, "steinhaus")).toBe("clean-start-gold");
    expect(taught(s, "lumiere")).toBe("curve-breath-gold");
    // the one that does not fire comes last, never nothing
    expect(all(s, "steinhaus")).toEqual([
      "clean-start-gold",
      "curve-breath-gold",
      "lead-kick-gold",
      undefined,
      undefined,
    ]);
    // Caracara runs in the pack: the locked one that fires, then the open ones
    expect(all(marked("caracara"), "koryu")).toEqual([
      "clean-start-gold",
      "pack-breath-gold",
      "curve-breath-gold",
      "lead-kick-gold",
      undefined,
    ]);
  });

  it("follows the letters of this season, not the ones she was born with", () => {
    const s = marked("peregrina");
    const lead = { ...s, positionAptitude: { ...s.positionAptitude, lead: "S" as const } };
    expect(bestLetterPosition(REP, lead)).toBe("lead");
    expect(taught(lead, "steinhaus")).toBe("lead-kick-gold");
  });

  it("is the crew's own when it is hers and it still gains", () => {
    expect(taught(marked("caracara"), "boneyard")).toBe("pack-breath-gold");
    // the crew's is Peregrina's old kit, not her repertoire: another of hers
    expect(taught(marked("peregrina"), "koryu")).not.toBe("closer-kick-gold");
  });

  it("else another gold of hers: the locked ones first, then the open ones, in her list's order", () => {
    // Caracara's golds: pack-breath and curve-breath (her kit, open), lead-kick and clean-start.
    // A season started before ADR-0043 keeps this order whatever her position
    expect(all(before("caracara"), "boneyard")).toEqual([
      "pack-breath-gold",
      "lead-kick-gold",
      "clean-start-gold",
      "curve-breath-gold",
      undefined,
    ]);
  });

  it("with none locked, the first open one of her list", () => {
    const s = marked("caracara");
    const open = {
      ...s,
      learnedSkills: [...s.learnedSkills, "lead-kick-gold", "clean-start-gold"],
    };
    // Koryu's own is not hers; the two of her kit are left, both open and both under the bond's hint
    expect(taught(open, "koryu")).toBe("pack-breath-gold");
  });

  it("a gold she learned gains nothing; a white she learned gets no hint", () => {
    const s = marked("caracara");
    const gold = {
      ...s,
      learnedSkills: [...s.learnedSkills, "pack-breath-gold", "lead-kick"],
    };
    expect(taught(gold, "boneyard")).toBe("clean-start-gold");
    const every = {
      ...s,
      learnedSkills: [...s.learnedSkills, ...goldsOf(list("caracara").whites)],
    };
    expect(taught(every, "boneyard")).toBeUndefined();
  });

  it("a crew that teaches no gold teaches none of hers either", () => {
    const k = LISTED.getManufacturer("koryu");
    const { bondGold: _, ...crew } = k.crew;
    const getManufacturer = (id: string) =>
      id === "koryu" ? { ...k, crew } : LISTED.getManufacturer(id);
    const ctx: SimContext = { ...NEVER, content: { ...LISTED, getManufacturer } };
    const s = { ...marked("peregrina"), bond: { koryu: 95 } };
    const t = advanceSeason(ctx, s, { kind: "outing", manufacturer: "koryu" });
    expect(t.bond.koryu).toBe(100);
    expect(risen(s, t)).toEqual({});
  });

  it("the fifty pairs: always a gold of hers, now and with the crew's golds learned", () => {
    for (const id of FALCONESS) {
      const mine = goldsOf(list(id).whites);
      const s = marked(id);
      for (const crew of CREWS) {
        const c = LISTED.getManufacturer(crew).crew;
        expect(mine, `${crew} and ${id}`).toContain(taught(s, crew));
        const theirs = goldsOf(c.hints ?? []).filter((g) => mine.includes(g));
        const learned = { ...s, learnedSkills: [...s.learnedSkills, ...theirs] };
        const left = mine.filter((g) => !theirs.includes(g));
        const next = taught(learned, crew);
        if (left.length === 0) expect(next, `${crew} and ${id}`).toBeUndefined();
        else expect(left, `${crew} and ${id}`).toContain(next);
      }
    }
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
