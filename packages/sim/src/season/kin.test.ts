import { loadSeasonContent } from "@falconess/content";
import type { BlackBox, RunInput } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V3 } from "../rulesets/index.js";
import type { SimContext } from "./context.js";
import { kinProblems, newSeason } from "./kin.js";
import { startSeason } from "./start.js";

/**
 * ADR-0022 §5 (owner 2026-12-02, and 2026-12-03: «en las temporadas nuevas y en todos lados»): no
 * parent of the Falconess that runs, and the two parents of two different Falconess; the
 * grandparents may be anyone. A new season checks it; a stored run replays unchecked.
 */
const ctx: SimContext = { ruleset: RULESET_V3, content: loadSeasonContent("v3") };

function box(id: string, falconessId: string, ancestors: readonly string[] = []): BlackBox {
  const factors: BlackBox["factors"] = {
    stat: { stat: "agility", stars: 3 },
    aptitude: { kind: "position", key: "closer", letter: "A", stars: 3 },
    skills: [],
    frameAffinity: "koryu",
  };
  return {
    id,
    rulesetVersion: "v3",
    falconessId,
    grade: "A",
    factors,
    ancestors: ancestors.map((a) => ({ falconessId: a, factors })),
    seed: id,
    inputsHash: "0",
  };
}

const start = (falconessId: string, parents: BlackBox[]): Extract<RunInput, { kind: "start" }> => ({
  kind: "start",
  falconessId,
  hangar: ["shiden", "mule", "nimbus", "falke"],
  parents,
  difficulty: "normal",
});

describe("kinProblems", () => {
  it("allows two parents of two other, different Falconess, and no parents at all", () => {
    expect(kinProblems("peregrina", [box("a", "cernicala"), box("b", "caracara")])).toEqual([]);
    expect(kinProblems("peregrina", [box("a", "cernicala")])).toEqual([]);
    expect(kinProblems("peregrina", [])).toEqual([]);
  });

  it("finds a parent of the Falconess that runs (self)", () => {
    expect(kinProblems("peregrina", [box("a", "peregrina"), box("b", "caracara")])).toEqual([
      { kind: "self", boxId: "a", falconessId: "peregrina" },
    ]);
  });

  it("finds two parents of the same Falconess (twin)", () => {
    expect(kinProblems("peregrina", [box("a", "cernicala"), box("b", "cernicala")])).toEqual([
      { kind: "twin", boxId: "b", falconessId: "cernicala" },
    ]);
  });

  it("finds both when two parents are of the Falconess that runs", () => {
    expect(kinProblems("caracara", [box("a", "caracara"), box("b", "caracara")])).toEqual([
      { kind: "self", boxId: "a", falconessId: "caracara" },
      { kind: "self", boxId: "b", falconessId: "caracara" },
      { kind: "twin", boxId: "b", falconessId: "caracara" },
    ]);
  });

  it("lets the grandparents be anyone, the Falconess that runs too", () => {
    const parents = [
      box("a", "cernicala", ["peregrina", "peregrina"]),
      box("b", "caracara", ["peregrina"]),
    ];
    expect(kinProblems("peregrina", parents)).toEqual([]);
  });
});

describe("newSeason", () => {
  it("starts the same season as startSeason when the parents are allowed", () => {
    const input = start("peregrina", [box("a", "cernicala"), box("b", "caracara")]);
    expect(newSeason(ctx, "kin-1", input)).toEqual(startSeason(ctx, "kin-1", input));
  });

  it("refuses a parent of the Falconess that runs, and two of the same Falconess, saying why", () => {
    expect(() => newSeason(ctx, "kin-2", start("peregrina", [box("a", "peregrina")]))).toThrow(
      /self.*a/,
    );
    expect(() =>
      newSeason(ctx, "kin-3", start("peregrina", [box("a", "cernicala"), box("b", "cernicala")])),
    ).toThrow(/twin.*b/);
  });

  it("leaves startSeason unchecked, so a stored run with such parents still replays", () => {
    expect(() =>
      startSeason(ctx, "kin-4", start("peregrina", [box("a", "peregrina")])),
    ).not.toThrow();
  });
});
