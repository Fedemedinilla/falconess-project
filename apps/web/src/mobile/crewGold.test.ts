import type { RunInput, SeasonState } from "@falconess/schema";
import { advanceSeason, kitOf, startSeason, withRepertoire } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { getContent, simContext } from "../content/load";
import { workshopSkills } from "../screens/model/workshop";
import { crewGold } from "./crewGold";
import { trainResultOf } from "./flow/trainResult";
import { weekFx } from "./weekFx";

describe("crewGold: what a crew's bond teaches (F-10.7b, ADR-0028 §8)", () => {
  const v5 = simContext("v5");
  const s5 = (bond: number, learned: string[] = []): SeasonState => ({
    ...startSeason(v5, "crew-gold", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    }),
    bond: { koryu: bond },
    learnedSkills: learned,
  });
  const gold = getContent().getManufacturer("koryu").crew.bondGold ?? "";

  it("names the gold, and how far the bond is from teaching it", () => {
    expect(crewGold(v5, s5(60), "koryu")).toEqual({ gold, status: "bond", toGo: 40 });
  });
  it("taught at bond 100, learned once she bought it", () => {
    expect(crewGold(v5, s5(100), "koryu")).toEqual({ gold, status: "taught", toGo: 0 });
    expect(crewGold(v5, s5(100, [gold]), "koryu")?.status).toBe("learned");
  });
  it("nothing from a crew that is not her companion, whose bond never grows (ADR-0047)", () => {
    const s = { ...s5(60), companions: ["boneyard", "altair"] };
    expect(crewGold(v5, s, "koryu")).toBeUndefined();
    expect(crewGold(v5, s, "altair")).toMatchObject({ status: "bond", toGo: 100 });
  });
  it("nothing on a ruleset without the crews' golds (v4)", () => {
    const v4 = simContext("v4");
    const s = startSeason(v4, "crew-gold", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    });
    expect(crewGold(v4, s, "koryu")).toBeUndefined();
  });
});

describe("crewGold with her repertoire (ADR-0042): the gold she really gets", () => {
  const v5 = simContext("v5");
  // Peregrina's golds: Salida limpia's, Curva respirada's (Lumière's) and Escapada's (Steinhaus's);
  // Kōryū's and Altair's are not hers
  const HERS = ["clean-start-gold", "curve-breath-gold", "lead-kick-gold"];
  const start = (over: Partial<SeasonState> = {}): SeasonState => ({
    ...startSeason(
      v5,
      "crew-gold",
      withRepertoire(v5, {
        kind: "start",
        falconessId: "peregrina",
        hangar: ["shiden", "mule", "nimbus", "falke"],
        parents: [],
      }),
    ),
    ...over,
  });
  const outing = (manufacturer: string): RunInput => ({ kind: "outing", manufacturer });
  /** The week her bond with `crew` reaches 100, by an outing with it, and what its notice names. */
  const reach = (crew: string, over: Partial<SeasonState> = {}) => {
    const before = start({ ...over, bond: { [crew]: 99 } });
    const input = outing(crew);
    const after = advanceSeason(v5, before, input);
    const fx = weekFx({ before, input, after }, v5.ruleset, "all", v5.content);
    return { after, notice: fx.find((e) => e.kind === "bond-gold") };
  };
  const nameless = { status: "hers", toGo: 40 };
  /** What the log says the bonds taught her. */
  const bondHints = (s: SeasonState) =>
    s.log.flatMap((e) => e.hints ?? []).filter((h) => h.source === "bond");

  it("on the way: the crew's own gold when it is the one she gets, else no promise", () => {
    const s = start({ bond: { steinhaus: 60, lumiere: 60, koryu: 60, altair: 60 } });
    const own = { gold: "curve-breath-gold", status: "bond", toGo: 40 };
    expect(crewGold(v5, s, "lumiere")).toEqual(own);
    // hers, but she runs as a closer and it needs the lead: it will be another (ADR-0043)
    expect(crewGold(v5, s, "steinhaus")).toMatchObject({ gold: "lead-kick-gold", ...nameless });
    expect(crewGold(v5, s, "koryu")).toMatchObject(nameless);
    expect(crewGold(v5, s, "altair")).toMatchObject(nameless);
    // hers but already learned: it will be another
    const got = { ...s, learnedSkills: [...s.learnedSkills, "curve-breath-gold"] };
    expect(crewGold(v5, got, "lumiere")).toMatchObject(nameless);
  });

  it("another too when her hint on the crew's own is already what the bond gives", () => {
    const pm = kitOf(v5).bondGoldPm;
    const hinted = (hint: number, bond: number) =>
      start({
        skillHints: { "curve-breath-gold": hint },
        bond: { lumiere: bond },
        hangar: ["sylphe"],
      });
    expect(crewGold(v5, hinted(pm - 1, 60), "lumiere")).toMatchObject({ status: "bond" });
    expect(crewGold(v5, hinted(pm, 60), "lumiere")).toMatchObject(nameless);
    // and at 100 it does teach another
    const after = advanceSeason(v5, hinted(pm, 99), outing("lumiere"));
    expect(bondHints(after)).toHaveLength(1);
    expect(bondHints(after)[0]?.skill).not.toBe("curve-breath-gold");
  });

  it("at 100 it is the one the log names, not the crew's own, and the notice says the same", () => {
    const { after, notice } = reach("koryu");
    const taught = bondHints(after)[0]?.skill ?? "";
    expect(HERS).toContain(taught);
    expect(v5.content.getManufacturer("koryu").crew.bondGold).not.toBe(taught);
    expect(crewGold(v5, after, "koryu")).toMatchObject({ gold: taught, toGo: 0 });
    expect(notice?.crews).toEqual(["koryu"]);
    expect(notice?.skills).toEqual([taught]);
  });

  it("says it is in the workshop only once it is there: with its white, until she learns it", () => {
    const { after } = reach("koryu");
    const gold = bondHints(after)[0]?.skill ?? "";
    const skill = v5.content.getSkill(gold);
    const white = (skill.kind === "active" && skill.upgradeOf) || "";
    /** What Cuadrillas says, and whether the workshop lists the gold. */
    const seen = (...learned: string[]) => {
      const s = { ...after, learnedSkills: [...after.learnedSkills, ...learned] };
      const listed = workshopSkills(v5, s).some((k) => k.id === gold);
      return { status: crewGold(v5, s, "koryu")?.status, listed };
    };
    expect(seen()).toEqual({ status: "waits", listed: false });
    expect(seen(white)).toEqual({ status: "taught", listed: true });
    expect(seen(gold)).toEqual({ status: "learned", listed: false });
  });

  it("reads the bond's hint, not one the same crew gave her in a training before", () => {
    // the first seed whose training with Kōryū gives a hint
    const trained = Array.from({ length: 400 }, (_, i) => {
      const s = start({ seed: `pista-${i}` });
      const crewPresence = { ...s.crewPresence, "train:agility": ["koryu"] };
      return advanceSeason(v5, { ...s, crewPresence }, { kind: "train:agility" });
    }).find((s) => s.log.some((e) => (e.hints ?? []).length > 0));
    if (trained === undefined) throw new Error("no hint in 400 seeds");
    const before: SeasonState = { ...trained, bond: { koryu: 99 } };
    const after = advanceSeason(v5, before, outing("koryu"));
    const hints = after.log.flatMap((e) => e.hints ?? []);
    expect(hints.map((h) => [h.source, h.crew])).toEqual([
      ["crew", "koryu"],
      ["bond", "koryu"],
    ]);
    const [crew, bond] = hints.map((h) => h.skill);
    expect(HERS).toContain(bond);
    expect(crew).not.toBe(bond);
    expect(crewGold(v5, after, "koryu")?.gold).toBe(bond);
    const fx = weekFx({ before, input: outing("koryu"), after }, v5.ruleset, "all", v5.content);
    expect(fx.find((e) => e.kind === "bond-gold")?.skills).toEqual([bond]);
  });

  it("with two crews at 100, each says the gold it taught, and so does the second's notice", () => {
    const first = advanceSeason(v5, start({ bond: { altair: 99, koryu: 99 } }), outing("altair"));
    const after = advanceSeason(v5, first, outing("koryu"));
    const hints = bondHints(after);
    expect(hints.map((h) => h.crew)).toEqual(["altair", "koryu"]);
    const [altairs, koryus] = hints.map((h) => h.skill);
    expect(koryus).not.toBe(altairs);
    expect(crewGold(v5, after, "altair")?.gold).toBe(altairs);
    expect(crewGold(v5, after, "koryu")?.gold).toBe(koryus);
    const step = { before: first, input: outing("koryu"), after };
    const notice = weekFx(step, v5.ruleset, "all", v5.content).find((e) => e.kind === "bond-gold");
    expect(notice?.crews).toEqual(["koryu"]);
    expect(notice?.skills).toEqual([koryus]);
  });

  it("with none of her golds left it says so, before and at 100, and there is no notice", () => {
    const learnedSkills = [...start().learnedSkills, ...HERS];
    const before = start({ learnedSkills, bond: { steinhaus: 60 } });
    expect(crewGold(v5, before, "steinhaus")).toMatchObject({ status: "none", toGo: 40 });
    // Kōryū's own is not hers: a notice that read the crew's sheet would name it
    const { after, notice } = reach("koryu", { learnedSkills });
    expect(after.bond.koryu).toBe(100);
    expect(crewGold(v5, after, "koryu")).toMatchObject({ status: "none", toGo: 0 });
    expect(notice).toBeUndefined();
  });

  it("a training's result puts on the crew the hint it gave, also of no family of its own", () => {
    // Kōryū's family in her repertoire at its cap: its hint is of another family of hers
    const families = v5.content.getManufacturer("koryu").crew.hints ?? [];
    const full = { "clean-start-v5": 1000, "clean-start-gold": 1000 };
    const found = Array.from({ length: 400 }, (_, i) => {
      const s = start({ seed: `pista-${i}` });
      const before: SeasonState = {
        ...s,
        skillHints: { ...s.skillHints, ...full },
        crewPresence: { ...s.crewPresence, "train:agility": ["koryu"] },
      };
      const after = advanceSeason(v5, before, { kind: "train:agility" });
      const step = { before, input: { kind: "train:agility" } as const, after };
      return trainResultOf(v5, "train:agility", "success", step, 0).hints;
    }).find((h) => h.length > 0);
    expect(found?.map((h) => h.crew)).toEqual(["koryu"]);
    const [hint] = found ?? [];
    expect(families).not.toContain(hint?.skill);
    expect(v5.content.getFalconess("peregrina").repertoire?.whites).toContain(hint?.skill);
  });

  it("a training's result names the gold when she already knows the white of the family", () => {
    // Cernícala starts knowing «medium-kick»: Kōryū's crew can only lower its gold's price
    const before = startSeason(
      v5,
      "min-0",
      withRepertoire(v5, {
        kind: "start",
        falconessId: "cernicala",
        hangar: ["shiden", "mule", "nimbus", "falke"],
        parents: [],
      }),
    );
    expect(before.learnedSkills).toContain("medium-kick");
    const after = advanceSeason(v5, before, { kind: "train:agility" });
    const step = { before, input: { kind: "train:agility" } as const, after };
    const result = trainResultOf(v5, "train:agility", "success", step, 0);
    expect(after.log.flatMap((e) => e.hints ?? []).map((h) => h.skill)).toEqual(["medium-kick"]);
    expect(result.hints.map((h) => h.skill)).toEqual(["medium-kick-gold"]);
  });
});
