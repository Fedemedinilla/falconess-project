import type { BlackBox, Grade, StatName } from "@falconess/schema";

/**
 * The boxes' grid (owner 2026-12-03, Umamusume's legacy list): how they are ordered and filtered.
 * Pure: the screen keeps the choice, this only reads the boxes.
 */

const GRADES: readonly Grade[] = ["G", "F", "E", "D", "C", "B", "A", "S", "SS"];
const rank = (g: Grade) => GRADES.indexOf(g);

/** «Nota», «Estrellas» or as kept («Recientes»: the browser keeps the newest first). */
export type BoxSort = "grade" | "stars" | "recent";
export type SortDir = "desc" | "asc";

export type BoxFilter = {
  readonly falconessId: string | undefined;
  readonly stat: StatName | undefined;
  /** Only boxes of this grade or better. */
  readonly minGrade: Grade | undefined;
  /** Only boxes with a three-star factor (stat, letter or unique). */
  readonly threeStars: boolean;
};
export const NO_FILTER: BoxFilter = {
  falconessId: undefined,
  stat: undefined,
  minGrade: undefined,
  threeStars: false,
};

/** The stars of the three factors on the grid: the stat, the letter and the unique. */
export function boxStars(b: BlackBox): number {
  const f = b.factors;
  return f.stat.stars + f.aptitude.stars + (f.unique?.stars ?? 0);
}

/** `boxes` ordered by `sort`; ties keep the order they were kept in (newest first). */
export function sortBoxes(boxes: readonly BlackBox[], sort: BoxSort, dir: SortDir): BlackBox[] {
  const at = new Map(boxes.map((b, i) => [b.id, i]));
  const kept = (b: BlackBox) => at.get(b.id) ?? 0;
  const key = (b: BlackBox) =>
    sort === "grade" ? rank(b.grade) : sort === "stars" ? boxStars(b) : -kept(b);
  const sign = dir === "desc" ? -1 : 1;
  return [...boxes].sort((a, b) => sign * (key(a) - key(b)) || kept(a) - kept(b));
}

export function filterBoxes(boxes: readonly BlackBox[], f: BoxFilter): BlackBox[] {
  return boxes.filter((b) => {
    const x = b.factors;
    if (f.falconessId !== undefined && b.falconessId !== f.falconessId) return false;
    if (f.stat !== undefined && x.stat.stat !== f.stat) return false;
    if (f.minGrade !== undefined && rank(b.grade) < rank(f.minGrade)) return false;
    if (f.threeStars && ![x.stat.stars, x.aptitude.stars, x.unique?.stars].includes(3))
      return false;
    return true;
  });
}

/** How many filters are on, for «Filtros (n)». */
export function activeFilters(f: BoxFilter): number {
  return (
    Number(f.falconessId !== undefined) +
    Number(f.stat !== undefined) +
    Number(f.minGrade !== undefined) +
    Number(f.threeStars)
  );
}
