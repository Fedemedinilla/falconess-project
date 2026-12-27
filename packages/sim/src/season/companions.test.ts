import { loadSeasonContent } from "@falconess/content";
import { RunInput, type SeasonState, type TrainingKind } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { advanceSeason } from "./advance.js";
import type { SimContext } from "./context.js";
import { crewBonusPm, inSync } from "./crew-sync.js";
import { withRepertoire } from "./repertoire.js";
import { blackBoxFor, replaySeason } from "./replay.js";
import { startSeason } from "./start.js";
import { trainingGains } from "./training.js";

/** ADR-0047: the two companions of a season, behind the `companions` of its start. */
const ctx: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
type Start = Extract<RunInput, { kind: "start" }>;

const startOf = (extra: Partial<Start> = {}): Start => ({
  ...withRepertoire(ctx, {
    kind: "start",
    falconessId: "peregrina",
    // koryu, boneyard, altair and steinhaus
    hangar: ["shiden", "mule", "nimbus", "falke"],
    parents: [],
  }),
  ...extra,
});
const PAIR = ["koryu", "altair"];
const begin = (extra: Partial<Start> = {}, seed = "pair") => startSeason(ctx, seed, startOf(extra));
const paired = (extra: Partial<Start> = {}, seed?: string) =>
  begin({ companions: PAIR, ...extra }, seed);
/** Only `crew` stands at the week's agility training. */
const withCrew = (s: SeasonState, crew: string, bond = 0): SeasonState => ({
  ...s,
  mood: 0,
  crewPresence: { "train:agility": [crew] },
  bond: { ...s.bond, [crew]: bond },
});

describe("the companions of a start (ADR-0047)", () => {
  it("stay in the state, and only a ruleset with their table takes them", () => {
    expect(paired().companions).toEqual(PAIR);
    expect(begin()).not.toHaveProperty("companions");
    const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
    expect(() =>
      startSeason(v4, "x", {
        kind: "start",
        falconessId: "peregrina",
        hangar: ["shiden", "nimbus"],
        parents: [],
        companions: PAIR,
      }),
    ).toThrow("companions");
  });

  it("are two different crews of her hangar, in its order", () => {
    // the box hashes the inputs: another order would be another draw of its luck
    expect(() => begin({ companions: ["altair", "koryu"] })).toThrow("companions");
    expect(() => begin({ companions: ["koryu", "koryu"] })).toThrow("companions");
    expect(() => begin({ companions: ["koryu", "lumiere"] })).toThrow("companions");
    expect(RunInput.safeParse(startOf({ companions: ["koryu"] })).success).toBe(false);
    expect(RunInput.safeParse(startOf({ companions: PAIR })).success).toBe(true);
  });

  it("nobody sets them yet, and a start that has them keeps the schema's order of keys", () => {
    expect(startOf()).not.toHaveProperty("companions");
    const again = withRepertoire(ctx, startOf({ leanStats: true, companions: PAIR }));
    expect(Object.keys(again).slice(-2)).toEqual(["leanStats", "companions"]);
    expect(Object.keys(RunInput.parse(again))).toEqual(Object.keys(again));
  });
});

describe("what a crew adds", () => {
  it("40 % from a companion in sintonía, 5 % from anyone else", () => {
    const s = paired();
    expect(crewBonusPm(ctx, "koryu", 0, s)).toBe(50);
    expect(crewBonusPm(ctx, "koryu", 79, s)).toBe(50);
    expect(crewBonusPm(ctx, "koryu", 80, s)).toBe(400);
    expect(crewBonusPm(ctx, "boneyard", 0, s)).toBe(50);
    // without companions, the bonuses of ADR-0016
    expect(crewBonusPm(ctx, "koryu", 0, begin())).toBe(100);
    expect(crewBonusPm(ctx, "koryu", 80, begin())).toBe(250);
  });

  it("and the training pays it", () => {
    const gain = (s: SeasonState) => trainingGains(ctx, s, "train:agility")[0]?.gain ?? 0;
    const alone = gain({ ...paired(), mood: 0, crewPresence: {} });
    const ratio = (s: SeasonState) => gain(s) / alone;
    expect(ratio(withCrew(paired(), "koryu"))).toBeCloseTo(1.05, 1);
    expect(ratio(withCrew(paired(), "koryu", 80))).toBeCloseTo(1.4, 1);
    expect(gain(withCrew(paired(), "koryu", 80))).toBeGreaterThan(
      gain(withCrew(begin(), "koryu", 80)),
    );
    expect(gain(withCrew(paired(), "boneyard"))).toBeLessThan(gain(withCrew(begin(), "boneyard")));
  });
});

describe("the bond", () => {
  it("only grows with a companion: trainings and outings", () => {
    const after = (s: SeasonState, crew: string) =>
      advanceSeason(ctx, withCrew(s, crew), { kind: "train:agility" }).bond[crew] ?? 0;
    expect(after(paired(), "koryu")).toBe(14);
    expect(after(paired(), "boneyard")).toBe(0);
    expect(after(begin(), "boneyard")).toBe(14);
    const out = (s: SeasonState, manufacturer: string) =>
      advanceSeason(ctx, s, { kind: "outing", manufacturer }).bond[manufacturer] ?? 0;
    expect(out(paired(), "altair")).toBe(10);
    expect(out(paired(), "steinhaus")).toBe(0);
    expect(out(begin(), "steinhaus")).toBe(10);
  });

  /** A whole season training wherever a crew stands. */
  const play = (start: Start, seed: string) => {
    const inputs: RunInput[] = [start];
    let s = startSeason(ctx, seed, start);
    while (s.status === "active") {
      const kinds = Object.keys(s.crewPresence) as TrainingKind[];
      const kind =
        kinds.find((k) => k !== "train:risk-flight" && (s.crewPresence[k]?.length ?? 0) > 0) ??
        "train:agility";
      const input: RunInput = s.fatigue >= 50 ? { kind: "rest" } : { kind };
      inputs.push(input);
      s = advanceSeason(ctx, s, input);
    }
    return { s, inputs };
  };

  it("takes only the two of them to sintonía and to their gold, and it replays the same", () => {
    let synced = 0;
    let golds = 0;
    for (let i = 0; i < 6; i++) {
      const seed = `whole-${i}`;
      const { s, inputs } = play(startOf({ companions: PAIR }), seed);
      const saved = inputs.map((x) => RunInput.parse(JSON.parse(JSON.stringify(x))));
      const again = replaySeason(ctx, seed, saved);
      expect(again).toEqual(s);
      expect(blackBoxFor(ctx, again, saved)).toEqual(blackBoxFor(ctx, s, inputs));
      const friends = Object.keys(s.bond).filter((m) => (s.bond[m] ?? 0) > 0);
      for (const m of friends) expect(PAIR).toContain(m);
      synced += friends.filter((m) => inSync(ctx, s.bond[m] ?? 0)).length;
      const taught = s.log.flatMap((l) => l.hints ?? []).filter((h) => h.source === "bond");
      golds += taught.length;
      for (const h of taught) expect(PAIR).toContain(h.crew);
    }
    expect(synced).toBeGreaterThan(0);
    expect(golds).toBeGreaterThan(0);
  });
});
