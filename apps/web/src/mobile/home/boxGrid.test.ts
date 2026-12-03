import type { BlackBox, Grade } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { activeFilters, boxStars, filterBoxes, NO_FILTER, sortBoxes } from "./boxGrid";

const box = (
  id: string,
  falconessId: string,
  grade: Grade,
  stat: [BlackBox["factors"]["stat"]["stat"], 1 | 2 | 3],
  aptStars: 1 | 2 | 3,
  unique?: 1 | 2 | 3,
): BlackBox => ({
  id,
  rulesetVersion: "v3",
  falconessId,
  grade,
  factors: {
    stat: { stat: stat[0], stars: stat[1] },
    aptitude: { kind: "position", key: "closer", letter: "A", stars: aptStars },
    skills: [],
    frameAffinity: "falke",
    ...(unique ? { unique: { skill: "golpe-en-picada", stars: unique } } : {}),
  },
  seed: id,
  inputsHash: id,
});

// newest first, as the browser keeps them
const BOXES = [
  box("a", "peregrina", "B", ["agility", 3], 1),
  box("b", "cernicala", "S", ["stamina", 1], 2, 1),
  box("c", "peregrina", "A", ["agility", 2], 3, 3),
  box("d", "eleonora", "C", ["courage", 3], 3),
];
const ids = (bs: readonly BlackBox[]) => bs.map((b) => b.id);

describe("the boxes' grid: stars, order and filters", () => {
  it("counts the stars of the stat, the letter and the unique", () => {
    expect(BOXES.map(boxStars)).toEqual([4, 4, 8, 6]);
  });

  it("orders by grade, by stars or as kept, either way; ties keep the newest first", () => {
    expect(ids(sortBoxes(BOXES, "grade", "desc"))).toEqual(["b", "c", "a", "d"]);
    expect(ids(sortBoxes(BOXES, "grade", "asc"))).toEqual(["d", "a", "c", "b"]);
    expect(ids(sortBoxes(BOXES, "stars", "desc"))).toEqual(["c", "d", "a", "b"]);
    expect(ids(sortBoxes(BOXES, "recent", "desc"))).toEqual(["a", "b", "c", "d"]);
    expect(ids(sortBoxes(BOXES, "recent", "asc"))).toEqual(["d", "c", "b", "a"]);
    expect(ids(BOXES)).toEqual(["a", "b", "c", "d"]); // it never sorts in place
  });

  it("filters by Falconess, stat, a minimum grade and a three-star factor, all together", () => {
    expect(ids(filterBoxes(BOXES, NO_FILTER))).toEqual(["a", "b", "c", "d"]);
    expect(ids(filterBoxes(BOXES, { ...NO_FILTER, falconessId: "peregrina" }))).toEqual(["a", "c"]);
    expect(ids(filterBoxes(BOXES, { ...NO_FILTER, stat: "agility" }))).toEqual(["a", "c"]);
    expect(ids(filterBoxes(BOXES, { ...NO_FILTER, minGrade: "A" }))).toEqual(["b", "c"]);
    expect(ids(filterBoxes(BOXES, { ...NO_FILTER, threeStars: true }))).toEqual(["a", "c", "d"]);
    expect(ids(filterBoxes(BOXES, { ...NO_FILTER, stat: "agility", minGrade: "A" }))).toEqual([
      "c",
    ]);
  });

  it("counts the filters in use", () => {
    expect(activeFilters(NO_FILTER)).toBe(0);
    expect(
      activeFilters({ falconessId: "x", stat: "agility", minGrade: "S", threeStars: true }),
    ).toBe(4);
  });
});
