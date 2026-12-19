import { loadRawContent, loadSeasonContent } from "@falconess/content";
import {
  buildContentIndex,
  ContentError,
  type ContentIndex,
  type Falconess,
  type Manufacturer,
  type Position,
  type RunInput,
  type SeasonState,
  type Skill,
} from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { freezeSkill, raceSkillId, skillsForRace } from "../race/entry.js";
import { distanceOfLength, flightOf } from "../race/flight.js";
import { getRuleset, RULESET_V4, RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { type KitKnobs, WORKSHOP } from "../rulesets/v5/constants.js";
import { advanceSeason } from "./advance.js";
import type { SimContext } from "./context.js";
import { startSeason } from "./start.js";
import { KIT_OFF, kitOf, skillAvailable, skillCost, uniqueSkillsOf } from "./workshop.js";

/**
 * F-8a (ADR-0028 §8): the rules of a Falconess's kit in the v5, behind knobs that this PR leaves
 * off. Her kit's whites and golds start the season with a hint; a gold needs a hint (her kit, a
 * box, a crew) to be learned; a crew present at a training may give the hint of one of its
 * families; and the first time her bond with a crew reaches the top, the crew teaches its gold and
 * that gold's white at the top discount (owner 2026-12-11: not learned for free). v1-v4 never read
 * any of it, and a unique of a ruleset is only hers in that ruleset.
 */

/** The knobs on, with the plan's provisional numbers (F-9 sets the real ones). */
const ON: KitKnobs = {
  kitHintPm: 200,
  goldNeedsHint: true,
  crewHint: { chancePm: 1000, stepPm: 100 },
  bondGoldPm: 500,
};
const withKit = (kit: KitKnobs): Ruleset => ({
  ...RULESET_V5,
  workshop: { ...WORKSHOP, kit },
});

/** Peregrina's kit and Koryu's crew as F-8c writes them, laid over the real content. */
function kitContent(base: ContentIndex): ContentIndex {
  const peregrina: Falconess = {
    ...base.getFalconess("peregrina"),
    skillKit: ["closer-kick", "clean-start-v5"],
  };
  const k = base.getManufacturer("koryu");
  const koryu: Manufacturer = {
    ...k,
    crew: {
      ...k.crew,
      hints: ["closer-kick", "clean-start-v5", "closer-breath"],
      bondGold: "closer-kick-gold",
    },
  };
  return {
    ...base,
    getFalconess: (id) => (id === "peregrina" ? peregrina : base.getFalconess(id)),
    getManufacturer: (id) => (id === "koryu" ? koryu : base.getManufacturer(id)),
  };
}

const V5_CONTENT = kitContent(loadSeasonContent("v5"));
const ctxOf = (ruleset: Ruleset, content: ContentIndex = V5_CONTENT): SimContext => ({
  ruleset,
  content,
});
/** The v5 with its kit knobs off (`KIT_OFF`), as it was before F-8c turned them on. */
const V5 = ctxOf(withKit(KIT_OFF));
const V5_ON = ctxOf(withKit(ON));

const START: Extract<RunInput, { kind: "start" }> = {
  kind: "start",
  falconessId: "peregrina",
  hangar: ["shiden", "mule", "kite", "falke"],
  parents: [],
};

/** A season with Koryu's crew standing at the agility training, her bond `bond`. */
function atKoryu(ctx: SimContext, bond: number, extra: Partial<SeasonState> = {}): SeasonState {
  const s = startSeason(ctx, "kit-crew", START);
  return {
    ...s,
    crewPresence: { ...s.crewPresence, "train:agility": ["koryu"] },
    bond: { koryu: bond },
    ...extra,
  };
}

const learn = (skillId: string): RunInput => ({
  kind: "workshop:visit",
  ops: [{ op: "learn-skill", skillId }],
});

describe("F-8a: the kit rules (ADR-0028 §8)", () => {
  it("can be turned off in the v5 and are absent in v4", () => {
    expect(kitOf(V5)).toEqual(KIT_OFF);
    expect(kitOf(ctxOf(RULESET_V4))).toEqual(KIT_OFF);
    expect(RULESET_V4.workshop).toBeUndefined();
  });

  it("off, a kit in the content changes nothing: the same season byte for byte", () => {
    const plain = ctxOf(withKit(KIT_OFF), loadSeasonContent("v5"));
    const inputs: RunInput[] = [
      { kind: "train:agility" },
      { kind: "train:simulator" },
      { kind: "outing" },
    ];
    let a = startSeason(V5, "kit-off", START);
    let b = startSeason(plain, "kit-off", START);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    for (const input of inputs) {
      a = advanceSeason(V5, a, input);
      b = advanceSeason(plain, b, input);
    }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    // and a gold outside her kit is learned without a hint, as today
    const s = { ...a, skillPoints: 2000 };
    const white = advanceSeason(V5, s, learn("medium-kick"));
    expect(advanceSeason(V5, white, learn("medium-kick-gold")).learnedSkills).toContain(
      "medium-kick-gold",
    );
  });

  it("her kit's whites and golds start with a hint", () => {
    const s = startSeason(V5_ON, "kit-start", START);
    expect(s.skillHints).toEqual({
      "closer-kick": 200,
      "closer-kick-gold": 200,
      "clean-start-v5": 200,
      "clean-start-gold": 200,
    });
    const full = WORKSHOP.skillPrices?.["closer-kick"] ?? 0;
    expect(skillCost(V5_ON, s, "closer-kick")).toBe(Math.floor((full * 800) / 1000));
    // another Falconess starts with her own kit's hints (F-8c), none of Peregrina's
    const other = startSeason(V5_ON, "kit-start", { ...START, falconessId: "cernicala" });
    expect(Object.keys(other.skillHints ?? {}).sort()).toEqual([
      "curve-breath",
      "curve-breath-gold",
      "stalk-break",
      "stalk-break-gold",
    ]);
  });

  it("a gold needs a hint: her kit's goes, another one only with its hint", () => {
    const s = { ...startSeason(V5_ON, "kit-gold", START), skillPoints: 2000 };
    const kit = advanceSeason(V5_ON, advanceSeason(V5_ON, s, learn("closer-kick")), {
      ...learn("closer-kick-gold"),
    });
    expect(kit.learnedSkills).toContain("closer-kick-gold");

    const white = advanceSeason(V5_ON, s, learn("medium-kick"));
    expect(() => advanceSeason(V5_ON, white, learn("medium-kick-gold"))).toThrow(/needs a hint/);
    const hinted = { ...white, skillHints: { ...white.skillHints, "medium-kick-gold": 100 } };
    expect(advanceSeason(V5_ON, hinted, learn("medium-kick-gold")).learnedSkills).toContain(
      "medium-kick-gold",
    );
    // the whites stay open to every Falconess
    expect(white.learnedSkills).toContain("medium-kick");
  });

  /** The gold that sits on a white (ADR-0028 §7). */
  const goldOfWhite = (white: string): string => {
    const gold = [...V5_ON.content.skills.values()].find((k) => k.upgradeOf === white)?.id;
    if (gold === undefined) throw new Error(`${white} has no gold`);
    return gold;
  };

  it("a crew at her training may give a family's hint, from a stream of its own", () => {
    const off = withKit({ ...ON, crewHint: { chancePm: 0, stepPm: 100 } });
    const s = atKoryu(V5_ON, 0);
    const hinted = advanceSeason(V5_ON, s, { kind: "train:agility" });
    const plain = advanceSeason(ctxOf(off), s, { kind: "train:agility" });
    // the week is the same but for the hint: stats, vigor, mood, bond and every draw
    // F-10.7b: the log also says which crew gave it (`hints`), so that field is left out too
    const bare = (t: SeasonState) => ({
      ...t,
      skillHints: undefined,
      log: t.log.map(({ hints: _, ...e }) => e),
    });
    expect(bare(hinted)).toEqual(bare(plain));
    const before = s.skillHints ?? {};
    const after = hinted.skillHints ?? {};
    const raised = Object.keys(after).filter((id) => (after[id] ?? 0) > (before[id] ?? 0));
    // one family of Koryu's list: its white and its gold, 100 ‰ each
    expect(raised).toHaveLength(2);
    const white = raised.find((id) => V5_ON.content.skills.get(id)?.upgradeOf === undefined);
    expect(["closer-kick", "clean-start-v5", "closer-breath"]).toContain(white);
    // F-10.1: clean-start-v5's gold keeps its id, clean-start-gold
    expect(raised.filter((id) => id !== white)).toEqual([goldOfWhite(white ?? "")]);
    for (const id of raised) expect((after[id] ?? 0) - (before[id] ?? 0)).toBe(100);
  });

  it("a crew's hints stop at the top discount", () => {
    const near = Object.fromEntries(
      ["closer-kick", "clean-start-v5", "closer-breath"].flatMap((w) => [
        [w, 450],
        [goldOfWhite(w), 450],
      ]),
    );
    const s = atKoryu(V5_ON, 0, { skillHints: near });
    const t = advanceSeason(V5_ON, s, { kind: "train:agility" });
    expect(Object.values(t.skillHints ?? {}).sort()).toEqual([450, 450, 450, 450, 500, 500]);
  });

  it("the first time the bond reaches the top, the crew teaches its gold and that gold's white", () => {
    const noHints = withKit({ ...ON, crewHint: { chancePm: 0, stepPm: 100 } });
    const ctx = ctxOf(noHints);
    const s = atKoryu(ctx, 90);
    const t = advanceSeason(ctx, s, { kind: "train:agility" });
    expect(t.bond.koryu).toBe(100);
    expect(t.skillHints?.["closer-kick-gold"]).toBe(500);
    expect(t.skillHints?.["closer-kick"]).toBe(500);
    // taught is not learned: no slot, no skill
    expect(t.learnedSkills).toEqual(s.learnedSkills);
    // already at the top: nothing more
    const again = advanceSeason(ctx, { ...t, skillHints: {} }, { kind: "train:agility" });
    expect(again.skillHints).toEqual({});
  });

  it("an outing to the top teaches too; a learned white leaves only the gold, a learned gold nothing", () => {
    const ctx = ctxOf(withKit({ ...ON, crewHint: { chancePm: 0, stepPm: 100 } }));
    const s = atKoryu(ctx, 95);
    const white = { ...s, learnedSkills: [...s.learnedSkills, "closer-kick"] };
    const t = advanceSeason(ctx, white, { kind: "outing", manufacturer: "koryu" });
    expect(t.skillHints?.["closer-kick-gold"]).toBe(500);
    expect(t.skillHints?.["closer-kick"]).toBe(200); // her kit's, untouched
    const gold = { ...s, learnedSkills: [...s.learnedSkills, "closer-kick-gold"] };
    const g = advanceSeason(ctx, gold, { kind: "outing", manufacturer: "koryu" });
    expect(g.skillHints).toEqual(s.skillHints);
  });

  it("v4 never reads a kit, a crew's hints or its gold", () => {
    const v4 = ctxOf(RULESET_V4, kitContent(loadSeasonContent("v4")));
    const plain = ctxOf(RULESET_V4, loadSeasonContent("v4"));
    let a = atKoryu(v4, 90);
    let b = atKoryu(plain, 90);
    for (const input of [{ kind: "train:agility" }, { kind: "outing" }] as RunInput[]) {
      a = advanceSeason(v4, a, input);
      b = advanceSeason(plain, b, input);
    }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.skillHints).toBeUndefined();
  });
});

describe("F-8a: a unique of a ruleset is hers only there", () => {
  /** A unique for Lanaria that exists only in the v5, as F-8b.1 adds them. */
  function withV5Unique(base: ContentIndex): ContentIndex {
    const og = base.getSkill("stoop-strike");
    const unique: Skill = { ...og, id: "test-v5-unique", uniqueTo: "lanaria", rulesets: ["v5"] };
    const lanaria: Falconess = { ...base.getFalconess("lanaria"), uniqueSkills: [unique.id] };
    const skills = new Map(base.skills);
    skills.set(unique.id, unique);
    return {
      ...base,
      skills,
      getSkill: (id) => (id === unique.id ? unique : base.getSkill(id)),
      getFalconess: (id) => (id === "lanaria" ? lanaria : base.getFalconess(id)),
    };
  }

  it("starts learned in a v5 season and not in a v4 one", () => {
    const start = { ...START, falconessId: "lanaria" };
    const v5 = ctxOf(RULESET_V5, withV5Unique(loadSeasonContent("v5")));
    const v4 = ctxOf(RULESET_V4, withV5Unique(loadSeasonContent("v4")));
    expect(startSeason(v5, "u", start).learnedSkills).toEqual(["test-v5-unique"]);
    expect(startSeason(v4, "u", start).learnedSkills).toEqual([]);
    expect(uniqueSkillsOf(v4, v4.content.getFalconess("lanaria"))).toEqual([]);
    expect(uniqueSkillsOf(v5, v5.content.getFalconess("lanaria"))).toEqual(["test-v5-unique"]);
  });

  it("leaves today's uniques as they are in every ruleset; the v5's only in the v5", () => {
    // F-8b.1 and F-8b.2: the uniques of the v5 (rulesets ["v5"]), and the two it retires (§4)
    const v5Only = new Set([
      "lanner-snap",
      "kestrel-break",
      "chimango-rest",
      "azure-glide",
      "mixed-arc",
      "wind-hover-v5",
      "scavenger-stride-v5",
    ]);
    const retired = new Set(["wind-hover", "scavenger-stride"]);
    for (const ruleset of ["v1", "v2", "v3", "v4", "v5"]) {
      const ctx = ctxOf(getRuleset(ruleset), loadSeasonContent(ruleset));
      for (const f of ctx.content.falconess.values())
        expect(uniqueSkillsOf(ctx, f), `${ruleset} ${f.id}`).toEqual(
          f.uniqueSkills.filter((id) => (ruleset === "v5" ? !retired.has(id) : !v5Only.has(id))),
        );
    }
  });
});

describe("F-8a: the content of a kit (ADR-0028 §8)", () => {
  type Raw = ReturnType<typeof loadRawContent>;
  /** The raw content with `edit` applied to one entity, for a validation error. */
  function rawWith(kind: "falconess" | "manufacturers", id: string, edit: object): Raw {
    const raw = loadRawContent();
    return {
      ...raw,
      [kind]: raw[kind].map((x) =>
        (x as { id: string }).id === id ? { ...(x as object), ...edit } : x,
      ),
    };
  }
  const problems = (raw: Raw): readonly string[] => {
    try {
      buildContentIndex(raw);
      return [];
    } catch (e) {
      if (e instanceof ContentError) return e.problems;
      throw e;
    }
  };
  const koryuCrew = (crew: object) => {
    const k = loadRawContent().manufacturers.find((x) => (x as { id: string }).id === "koryu");
    return { crew: { ...(k as { crew: object }).crew, ...crew } };
  };

  it("takes a kit of whites with a gold, and a crew's families and gold", () => {
    const raw = rawWith("falconess", "peregrina", { skillKit: ["closer-kick", "clean-start-v5"] });
    const both = {
      ...raw,
      manufacturers: rawWith(
        "manufacturers",
        "koryu",
        koryuCrew({ hints: ["closer-kick"], bondGold: "closer-kick-gold" }),
      ).manufacturers,
    };
    expect(problems(both)).toEqual([]);
  });

  it("rejects a kit skill that is unknown, a gold or a white with no gold", () => {
    expect(problems(rawWith("falconess", "peregrina", { skillKit: ["nope"] }))).toEqual([
      'falconess/peregrina: unknown skill "nope"',
    ]);
    expect(problems(rawWith("falconess", "peregrina", { skillKit: ["closer-kick-gold"] }))).toEqual(
      ['falconess/peregrina: kit skill "closer-kick-gold" is not a white with a gold'],
    );
    expect(
      problems(
        rawWith("falconess", "peregrina", { skillKit: ["clean-start-v5", "clean-start-v5"] }),
      ),
    ).toEqual(['falconess/peregrina: kit skill "clean-start-v5" twice']);
  });

  it("rejects a crew's family that is not a white with a gold, and a bond gold that is no gold", () => {
    expect(
      problems(rawWith("manufacturers", "koryu", koryuCrew({ hints: ["closer-kick-gold"] }))),
    ).toEqual(['manufacturers/koryu: hint "closer-kick-gold" is not a white with a gold']);
    expect(
      problems(rawWith("manufacturers", "koryu", koryuCrew({ bondGold: "closer-kick" }))),
    ).toEqual(['manufacturers/koryu: bond gold "closer-kick" is not a gold']);
  });
});

const UNIQUES = {
  lanaria: "lanner-snap",
  primilla: "kestrel-break",
  chimanga: "chimango-rest",
  azora: "azure-glide",
  mixta: "mixed-arc",
} as const;

/** F-8b.1 (ADR-0028 §8): the five Falconess with no unique get one of the v5 only, with its role. */
const POSITIONS: readonly Position[] = ["lead", "pack", "stalk", "closer"];
const v5 = ctxOf(RULESET_V5, loadSeasonContent("v5"));
const v4 = ctxOf(RULESET_V4, loadSeasonContent("v4"));
const lengthMm = (id: string) =>
  v5.content.getCourse(id).segments.reduce((a, sg) => a + sg.length, 0) * 1000;

const start = (falconessId: string): Extract<RunInput, { kind: "start" }> => ({
  ...START,
  falconessId,
});

describe("the five new uniques (F-8b.1)", () => {
  it("are SSR uniques of the v5 only, each with its inherited version at 60 %", () => {
    for (const [owner, id] of Object.entries(UNIQUES)) {
      const u = v5.content.getSkill(id);
      if (u.kind !== "active") throw new Error(`${id} is not active`);
      expect(u.uniqueTo, id).toBe(owner);
      expect(u.rarity, id).toBe("SSR");
      expect(u.cost, id).toBe(0);
      expect(u.rulesets, id).toEqual(["v5"]);
      expect(skillAvailable(v5, id), id).toBe(true);
      expect(skillAvailable(v4, id), id).toBe(false);

      const h = v5.content.getSkill(`${id}-inherited`);
      if (h.kind !== "active") throw new Error(`${id}-inherited is not active`);
      expect(h.inheritOf, id).toBe(id);
      expect(h.uniqueTo, id).toBe(owner);
      expect(h.rulesets, id).toEqual(["v5"]);
      expect(h.trigger, id).toEqual(u.trigger);
      expect(h.effect.speed, id).toBe(Math.round(u.effect.speed * 600) / 1000);
      expect(h.effect.accel, id).toBe(Math.round(u.effect.accel * 600) / 1000);
      expect(h.effect.energyRefund, id).toBe(Math.round((u.effect.energyRefund * 600) / 1000));
      expect(h.effect.durationTicks, id).toBe(u.effect.durationTicks);
      // another Falconess races the inherited version
      expect(raceSkillId(v5.content, "peregrina", id), id).toBe(`${id}-inherited`);
    }
  });

  it("start learned in a v5 season of their owner, and a v4 season has none", () => {
    for (const [owner, id] of Object.entries(UNIQUES)) {
      const f = v5.content.getFalconess(owner);
      expect(f.uniqueSkills, owner).toEqual([id]);
      expect(startSeason(v5, "u5", start(owner)).learnedSkills, owner).toEqual([id]);
      expect(startSeason(v4, "u5", start(owner)).learnedSkills, owner).toEqual([]);
      expect(uniqueSkillsOf(v4, v4.content.getFalconess(owner)), owner).toEqual([]);
    }
  });

  it("enter a race only in their condition", () => {
    const F = flightOf(RULESET_V5);
    if (F === null) throw new Error("v5 has flight constants");
    for (const id of Object.values(UNIQUES)) {
      const s = v5.content.getSkill(id);
      if (s.kind !== "active") throw new Error(id);
      const frozen = freezeSkill(v5.content, id);
      for (const course of v5.content.courses.values()) {
        const L = lengthMm(course.id);
        for (const p of POSITIONS) {
          const ok =
            (s.trigger.runningPosition ?? p) === p &&
            (s.trigger.distance ?? distanceOfLength(F, L)) === distanceOfLength(F, L);
          const entered = skillsForRace(RULESET_V5, v5.content, [frozen], p, L);
          expect(entered.length, `${id} ${course.id} ${p}`).toBe(ok ? 1 : 0);
        }
      }
    }
  });

  it("each has the trigger of its role", () => {
    const t = (id: string) => {
      const s = v5.content.getSkill(id);
      if (s.kind !== "active") throw new Error(id);
      return s;
    };
    // Lanaria: a short, strong burst in the final from the back
    expect(t(UNIQUES.lanaria).trigger.phase).toBe("final");
    expect(t(UNIQUES.lanaria).trigger.positionRange?.[0]).toBeGreaterThanOrEqual(0.5);
    // Primilla: out of the middle of the field in the final, with acceleration
    expect(t(UNIQUES.primilla).trigger.positionRange).toEqual([0.3, 0.7]);
    expect(t(UNIQUES.primilla).effect.accel).toBeGreaterThan(0);
    // Chimanga: energy back in the middle, running in the Pack
    expect(t(UNIQUES.chimanga).trigger.runningPosition).toBe("pack");
    expect(t(UNIQUES.chimanga).effect.energyRefund).toBeGreaterThan(0);
    // Azora: a long, moderate speed from the back
    expect(t(UNIQUES.azora).effect.durationTicks).toBeGreaterThan(
      t(UNIQUES.lanaria).effect.durationTicks,
    );
    expect(t(UNIQUES.azora).effect.speed).toBeLessThan(t(UNIQUES.lanaria).effect.speed);
    // Mixta: a little speed on each curve
    expect(t(UNIQUES.mixta).trigger.segment).toBe("curves");
    expect(t(UNIQUES.mixta).trigger.once).toBe(false);
  });
});

/**
 * F-8b.2 (ADR-0028 §4 and §8): Cernícala's and Caracara's uniques get a v5 version without the
 * heat they cooled (Suspensión en el pelotón) and without the wings' guard (Zancada carroñera),
 * which the v5 does not have. The old versions are retired in the v5 (§4), and v1-v4 keep them.
 */
const V5_VERSIONS = {
  cernicala: ["wind-hover", "wind-hover-v5"],
  caracara: ["scavenger-stride", "scavenger-stride-v5"],
} as const;
/** F-10.3 (owner 2026-12-15): what the v5 version changes on top of the old one. */
const F10_3: Record<string, { trigger?: object; effect?: object }> = {
  "wind-hover-v5": { trigger: { phase: "final" }, effect: { energyRefund: 20 } },
  "scavenger-stride-v5": { effect: { speed: 1.2 } },
};

describe("Suspensión and Zancada in the v5 (F-8b.2)", () => {
  it("each has a v5 version without heat or wings' guard; the old one is retired in the v5", () => {
    for (const [owner, [old, id]] of Object.entries(V5_VERSIONS)) {
      const o = v5.content.getSkill(old);
      const n = v5.content.getSkill(id);
      if (o.kind !== "active" || n.kind !== "active") throw new Error(id);
      expect(n.uniqueTo, id).toBe(owner);
      expect(n.rarity, id).toBe("SSR");
      expect(n.rulesets, id).toEqual(["v5"]);
      expect(n.trigger, id).toEqual({ ...o.trigger, ...F10_3[id]?.trigger });
      expect(n.effect, id).toEqual({
        ...o.effect,
        heatCool: 0,
        durabilityGuard: false,
        ...F10_3[id]?.effect,
      });
      expect(skillAvailable(v5, id), id).toBe(true);
      expect(skillAvailable(v4, id), id).toBe(false);
      expect(skillAvailable(v5, old), old).toBe(false);
      expect(skillAvailable(v4, old), old).toBe(true);
      expect(RULESET_V5.workshop?.retiredSkills, old).toContain(old);

      const h = v5.content.getSkill(`${id}-inherited`);
      if (h.kind !== "active") throw new Error(`${id}-inherited`);
      expect(h.inheritOf, id).toBe(id);
      expect(h.rulesets, id).toEqual(["v5"]);
      expect(h.effect.speed, id).toBe(Math.round(n.effect.speed * 600) / 1000);
      expect(h.effect.energyRefund, id).toBe(Math.round((n.effect.energyRefund * 600) / 1000));
      expect(skillAvailable(v5, `${old}-inherited`), old).toBe(false);
    }
  });

  it("their owners start the v5 with the v5 version and the v4 with the old one", () => {
    for (const [owner, [old, id]] of Object.entries(V5_VERSIONS)) {
      expect(v5.content.getFalconess(owner).uniqueSkills, owner).toEqual([old, id]);
      expect(startSeason(v5, "u5", start(owner)).learnedSkills, owner).toEqual([id]);
      expect(startSeason(v4, "u5", start(owner)).learnedSkills, owner).toEqual([old]);
    }
  });
});

/**
 * F-8c (ADR-0028 §8, plan approved 2026-12-11): the ten kits and the crews' hints of the plan's
 * tables, and the kit knobs on with the plan's provisional numbers (F-9 sets the real ones).
 */
const KITS: Record<string, readonly [string, string]> = {
  peregrina: ["closer-kick", "clean-start-v5"],
  lanaria: ["closer-kick", "closer-breath"],
  azora: ["closer-breath", "medium-kick"],
  cernicala: ["stalk-break", "curve-breath"],
  primilla: ["stalk-break", "medium-kick"],
  caracara: ["pack-breath", "curve-breath"],
  chimanga: ["pack-breath", "clean-start-v5"],
  mixta: ["medium-kick", "curve-breath"],
  alcotana: ["lead-kick", "clean-start-v5"],
  eleonora: ["lead-kick", "curve-breath"],
};
const CREWS: Record<string, { hints: readonly string[]; bondGold: string }> = {
  koryu: {
    hints: ["closer-kick", "clean-start-v5", "closer-breath"],
    bondGold: "closer-kick-gold",
  },
  altair: { hints: ["stalk-break", "curve-breath", "medium-kick"], bondGold: "stalk-break-gold" },
  boneyard: {
    hints: ["pack-breath", "curve-breath", "clean-start-v5"],
    bondGold: "pack-breath-gold",
  },
  lumiere: { hints: ["lead-kick", "curve-breath", "medium-kick"], bondGold: "curve-breath-gold" },
  steinhaus: {
    hints: ["lead-kick", "clean-start-v5", "closer-breath"],
    bondGold: "lead-kick-gold",
  },
};

describe("F-8c: the ten kits and the crews' hints", () => {
  const real = loadSeasonContent("v5");
  const v5 = ctxOf(RULESET_V5, real);

  it("turns the kit knobs on in the v5 with F-9c.1's numbers, and v4 stays off", () => {
    // F-9c.1 (plan F-9c, owner 2026-12-13): a crew's hint half as often, the bond gold at 300 ‰
    expect(WORKSHOP.kit).toEqual({
      kitHintPm: 200,
      goldNeedsHint: true,
      crewHint: { chancePm: 75, stepPm: 100 },
      bondGoldPm: 300,
    });
    expect(kitOf(ctxOf(RULESET_V4))).toEqual(KIT_OFF);
  });

  it("F-9c.1: Koryu's bond at the top leaves its gold and white at 300 ‰, over her kit's 200", () => {
    const ctx = ctxOf(withKit({ ...kitOf(v5), crewHint: { chancePm: 0, stepPm: 100 } }), real);
    const s = atKoryu(ctx, 90);
    expect(s.skillHints?.["closer-kick-gold"]).toBe(200);
    expect(s.skillHints?.["closer-kick"]).toBe(200);
    const t = advanceSeason(ctx, s, { kind: "train:agility" });
    expect(t.bond.koryu).toBe(100);
    expect(t.skillHints?.["closer-kick-gold"]).toBe(300);
    expect(t.skillHints?.["closer-kick"]).toBe(300);
  });

  it("gives each of the ten her kit of the plan, ten different pairs, no family in more than four", () => {
    expect([...real.falconess.keys()].sort()).toEqual(Object.keys(KITS).sort());
    for (const [id, kit] of Object.entries(KITS))
      expect(real.getFalconess(id).skillKit, id).toEqual([...kit]);
    const pairs = Object.values(KITS).map((k) => [...k].sort().join("+"));
    expect(new Set(pairs).size).toBe(10);
    const uses = new Map<string, number>();
    for (const k of Object.values(KITS)) for (const s of k) uses.set(s, (uses.get(s) ?? 0) + 1);
    for (const [s, n] of uses) expect(n, s).toBeLessThanOrEqual(4);
  });

  it("gives each crew its families and its bond gold, one of its own families", () => {
    expect([...real.manufacturers.keys()].sort()).toEqual(Object.keys(CREWS).sort());
    for (const [id, crew] of Object.entries(CREWS)) {
      const c = real.getManufacturer(id).crew;
      expect(c.hints, id).toEqual([...crew.hints]);
      expect(c.bondGold, id).toBe(crew.bondGold);
      expect(crew.hints, id).toContain(real.getSkill(crew.bondGold).upgradeOf);
    }
  });

  it("names only whites and golds that exist in the v5", () => {
    const whites = [...Object.values(KITS).flat(), ...Object.values(CREWS).flatMap((c) => c.hints)];
    for (const w of whites) {
      expect(skillAvailable(v5, w), w).toBe(true);
      expect(real.getSkill(w).upgradeOf, w).toBeUndefined();
      const gold = [...real.skills.values()].find(
        (s) => s.upgradeOf === w && skillAvailable(v5, s.id),
      );
      expect(gold, `${w} has a v5 gold`).toBeDefined();
    }
    for (const c of Object.values(CREWS))
      expect(skillAvailable(v5, c.bondGold), c.bondGold).toBe(true);
  });

  it("starts a real v5 season with her kit's hints, and a v4 season with none", () => {
    for (const [id, kit] of Object.entries(KITS)) {
      const input = { ...START, falconessId: id };
      const s5 = startSeason(v5, `kit-${id}`, input);
      for (const w of kit) {
        expect(s5.skillHints?.[w], `${id} ${w}`).toBe(200);
        const gold = [...real.skills.values()].find((s) => s.upgradeOf === w);
        expect(gold && s5.skillHints?.[gold.id], `${id} ${w} gold`).toBe(200);
      }
      const s4 = startSeason(ctxOf(RULESET_V4, loadSeasonContent("v4")), `kit-${id}`, input);
      expect(s4.skillHints ?? {}, id).toEqual({});
    }
  });
});

describe("F-10.7b: the log says which crew gave each hint (ADR-0028 §8)", () => {
  const hintsOf = (t: SeasonState) => t.log.at(-1)?.hints;

  const goldOf = (white: string): string =>
    [...V5_ON.content.skills.values()].find((k) => k.upgradeOf === white)?.id ?? "";

  it("a crew's hint at a training: the crew and the family's white", () => {
    const s = atKoryu(V5_ON, 0);
    const t = advanceSeason(V5_ON, s, { kind: "train:agility" });
    const raised = Object.keys(t.skillHints ?? {}).find(
      (id) =>
        V5_ON.content.skills.get(id)?.upgradeOf === undefined &&
        (t.skillHints?.[id] ?? 0) > (s.skillHints?.[id] ?? 0),
    );
    expect(hintsOf(t)).toEqual([{ source: "crew", crew: "koryu", skill: raised }]);
  });

  it("the bond at the top: the crew and the gold it taught", () => {
    const ctx = ctxOf(withKit({ ...ON, crewHint: { chancePm: 0, stepPm: 100 } }));
    const t = advanceSeason(ctx, atKoryu(ctx, 90), { kind: "train:agility" });
    expect(hintsOf(t)).toEqual([{ source: "bond", crew: "koryu", skill: "closer-kick-gold" }]);
    const o = advanceSeason(ctx, atKoryu(ctx, 95), { kind: "outing", manufacturer: "koryu" });
    expect(hintsOf(o)).toEqual([{ source: "bond", crew: "koryu", skill: "closer-kick-gold" }]);
  });

  it("nothing when the hint changed nothing (at the top discount, or the gold learned)", () => {
    const top = Object.fromEntries(
      ["closer-kick", "clean-start-v5", "closer-breath"].flatMap((w) => [
        [w, 500],
        [goldOf(w), 500],
      ]),
    );
    const t = advanceSeason(V5_ON, atKoryu(V5_ON, 0, { skillHints: top }), {
      kind: "train:agility",
    });
    expect(hintsOf(t)).toBeUndefined();
    const ctx = ctxOf(withKit({ ...ON, crewHint: { chancePm: 0, stepPm: 100 } }));
    const s = atKoryu(ctx, 95);
    const g = advanceSeason(
      ctx,
      { ...s, learnedSkills: [...s.learnedSkills, "closer-kick-gold"] },
      { kind: "outing", manufacturer: "koryu" },
    );
    expect(hintsOf(g)).toBeUndefined();
  });

  it("v4 never writes it", () => {
    const v4 = ctxOf(RULESET_V4, kitContent(loadSeasonContent("v4")));
    let a = atKoryu(v4, 90);
    for (const input of [{ kind: "train:agility" }, { kind: "outing" }] as RunInput[])
      a = advanceSeason(v4, a, input);
    expect(a.log.some((e) => e.hints !== undefined)).toBe(false);
  });
});
