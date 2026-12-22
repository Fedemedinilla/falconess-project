import { loadContent } from "@falconess/content";
import { NEW_ACCOUNT } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { LAUNCH_ROSTER } from "../roster";
import { collectionCards, distanceGroups, levelBar, maxLevel } from "./collection";

const content = loadContent();
const levels = { ssrExtraCopies: [1, 3, 5] };
const roster = [...content.falconess.values()].filter((f) => LAUNCH_ROSTER.has(f.id));

describe("Colección (R4)", () => {
  it("groups the five by the distances where they have an A, as the mock does", () => {
    const by = Object.fromEntries(roster.map((f) => [f.id, distanceGroups(f)]));
    expect(by).toEqual({
      peregrina: ["short"],
      alcotana: ["short"],
      cernicala: ["medium"],
      caracara: ["long"],
      eleonora: ["long"],
    });
  });

  it("counts only what the account owns: a new one has her starter alone (paso 6)", () => {
    const cards = collectionCards(
      roster,
      { ...NEW_ACCOUNT, starter: "peregrina", owned: { peregrina: 1 } },
      levels,
    );
    const of = (id: string) => cards.find((c) => c.id === id);
    expect(of("peregrina")).toMatchObject({ copies: 1, level: 1 });
    expect(of("alcotana")).toMatchObject({ copies: 0, level: 0 });
    expect(cards.filter((c) => c.copies > 0)).toHaveLength(1);
  });

  it("counts every copy the account has", () => {
    const account = { ...NEW_ACCOUNT, owned: { peregrina: 4, eleonora: 2 } };
    const cards = collectionCards(roster, account, levels);
    expect(cards.find((c) => c.id === "peregrina")).toMatchObject({ copies: 4, level: 3 });
    expect(cards.find((c) => c.id === "eleonora")).toMatchObject({ copies: 2, level: 2 });
  });

  it("fills the level bar at 1, 2, 4 and 6 copies, the next segment by halves", () => {
    expect(maxLevel(levels)).toBe(4);
    expect(levelBar(levels, 0).map((s) => s.fill)).toEqual([0, 0, 0, 0]);
    expect(levelBar(levels, 1).map((s) => s.fill)).toEqual([1, 0, 0, 0]);
    expect(levelBar(levels, 3)).toEqual([
      { at: 1, fill: 1 },
      { at: 2, fill: 1 },
      { at: 4, fill: 0.5 },
      { at: 6, fill: 0 },
    ]);
    expect(levelBar(levels, 9).map((s) => s.fill)).toEqual([1, 1, 1, 1]);
  });
});
