import { loadSeasonContent } from "@falconess/content";
import type { BlackBox, EntryInput, RunInput, SeasonState } from "@falconess/schema";
import { RaceEntry, RaceSkillEffect, RunInput as RunInputSchema } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import type { SimContext } from "../season/context.js";
import { withRepertoire } from "../season/repertoire.js";
import { startSeason } from "../season/start.js";
import { skillAvailable } from "../season/workshop.js";
import { freezeEntry, freezeSkill } from "./entry.js";
import { goalRaceSetup, playerEntryInput } from "./field.js";
import { strengthen, widePm } from "./wide.js";

/** ADR-0054: a wide repertoire, behind the `wideRepertoire` mark of the start. */
const ctx: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const { content } = ctx;
const course = content.getCourse("ridge");
const marked = { wideRepertoire: true } as const;

/** Eight that fire for a closer on the ridge (a middle distance), and two that never do. */
const FIRE = [
  "clean-start-v5",
  "closer-breath",
  "closer-kick",
  "corner-carver",
  "curve-breath",
  "gravity-friend",
  "medium-kick",
  "second-wind",
];
const STAY_OUT = ["lead-kick", "sprint-kick"];

const input = (learnedSkills: string[], extra: Partial<EntryInput> = {}): EntryInput => ({
  runnerId: "player",
  kind: "player",
  falconessId: null,
  baseStats: { agility: 600, stamina: 600, technique: 600, courage: 600, intelligence: 600 },
  mood: 0,
  positionAptitude: { lead: "B", pack: "B", stalk: "B", closer: "B" },
  position: "closer",
  frameId: "kite",
  parts: [],
  quirks: [],
  learnedSkills,
  durability: null,
  ...extra,
});
const freeze = (ids: string[], extra?: Partial<EntryInput>) =>
  freezeEntry(ctx.ruleset, content, input(ids, extra), course, 0);

type Start = Extract<RunInput, { kind: "start" }>;
const startOf = (extra: Partial<Start> = {}): Start => ({
  ...withRepertoire(ctx, {
    kind: "start",
    falconessId: "peregrina",
    hangar: ["kite", "mule"],
    parents: [] as BlackBox[],
  }),
  ...extra,
});

describe("how strong her skills are", () => {
  it("adds 15 % for each one past the sixth, up to 18 skills", () => {
    const at = [0, 6, 7, 10, 12, 18, 19, 24].map((n) => widePm(RULESET_V5, n));
    expect(at).toEqual([1000, 1000, 1150, 1600, 1900, 2800, 2800, 2800]);
  });

  it("reaches speed, acceleration and energy, and never how long a skill lasts", () => {
    const kick = freezeSkill(content, "kestrel-break");
    const breath = freezeSkill(content, "second-wind");
    expect(strengthen(kick, 1150).effect).toEqual({
      ...kick.effect,
      speedMms: 1150,
      accelMms2: 345,
    });
    expect(strengthen(breath, 1150).effect).toEqual({
      ...breath.effect,
      energyRefundMilli: 11_500,
    });
    expect(strengthen(kick, 1000)).toBe(kick);
  });

  it("fits the schema for the ruleset's strongest skill at the most it gives", () => {
    const top = widePm(RULESET_V5, 24);
    for (const s of content.skills.values()) {
      if (s.kind !== "active" || !skillAvailable(ctx, s.id)) continue;
      const { effect } = strengthen(freezeSkill(content, s.id), top);
      expect(RaceSkillEffect.safeParse(effect).success, s.id).toBe(true);
    }
  });
});

describe("in a race", () => {
  it("changes nothing with six skills, nor without the mark", () => {
    const six = FIRE.slice(0, 6);
    expect(freeze(six, marked)).toEqual(freeze(six));
    expect(freeze(FIRE).skills.map((s) => s.effect.speedMms)).toEqual(
      FIRE.map((id) => freezeSkill(content, id).effect.speedMms),
    );
  });

  it("makes all eight 30 % stronger, the first ones too", () => {
    const plain = freeze(FIRE);
    const wide = freeze(FIRE, marked);
    expect(plain.skills).toHaveLength(8);
    expect(wide.skills).toEqual(plain.skills.map((s) => strengthen(s, 1300)));
    expect(RaceEntry.safeParse(wide).success).toBe(true);
  });

  it("counts every skill she learned, also the ones that do not enter this race", () => {
    const wide = freeze([...FIRE, ...STAY_OUT], marked);
    expect(wide.skills.map((s) => s.id)).toEqual(FIRE);
    expect(wide.skills).toEqual(freeze(FIRE).skills.map((s) => strengthen(s, 1600)));
  });
});

describe("in a season", () => {
  it("goes from the start to the state and to her entry, and only with the mark", () => {
    const on = startSeason(ctx, "a", startOf(marked));
    const off = startSeason(ctx, "a", startOf());
    expect(on).toEqual({ ...off, wideRepertoire: true });
    expect(playerEntryInput(on).wideRepertoire).toBe(true);
    expect("wideRepertoire" in off || "wideRepertoire" in playerEntryInput(off)).toBe(false);
  });

  it("strengthens the player of a goal race and none of her rivals", () => {
    const state: SeasonState = {
      ...startSeason(ctx, "a", startOf(marked)),
      learnedSkills: [...FIRE],
    };
    const goal = content.getFalconess("peregrina").seasonGoals[0];
    if (goal === undefined) throw new Error("no goal");
    const { wideRepertoire: _, ...without } = state;
    const wide = goalRaceSetup(ctx, state, goal).entries;
    const plain = goalRaceSetup(ctx, without, goal).entries;
    const skillsOf = (all: typeof wide, player: boolean) =>
      all.filter((e) => (e.kind === "player") === player).map((e) => e.skills);
    expect(skillsOf(wide, false)).toEqual(skillsOf(plain, false));
    expect(skillsOf(wide, true)).toEqual(
      skillsOf(plain, true).map((own) => own.map((s) => strengthen(s, 1300))),
    );
  });

  it("keeps the mark last in the start, where the box hashes it", () => {
    const start = withRepertoire(ctx, { ...startOf(marked), rivalHints: true });
    expect(Object.keys(start).slice(-2)).toEqual(["rivalHints", "wideRepertoire"]);
    expect(Object.keys(RunInputSchema.parse(start)).at(-1)).toBe("wideRepertoire");
  });

  it("is an error in a ruleset without it", () => {
    const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
    const start: RunInput = {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["kite", "mule"],
      parents: [],
      wideRepertoire: true,
    };
    expect(() => startSeason(v4, "a", start)).toThrow("no wideRepertoire");
  });
});
