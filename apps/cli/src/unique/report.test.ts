import { describe, expect, it } from "vitest";
import type { UniqueSums } from "./measure.js";
import { cellKey, homes, renderReport, type SavedRun } from "./report.js";

/** `n` pairs of skill `id` at position `p`, each worth `m` metres, all of them firing. */
function pairs(id: string, p: string, n: number, m: number): UniqueSums {
  return {
    [`n|${id}|p:${p}`]: n,
    [`m|${id}|p:${p}`]: n * m,
    [`m2|${id}|p:${p}`]: n * m * m,
    [`act|${id}|p:${p}`]: n,
    [`acts|${id}|p:${p}`]: n,
    [`left|${id}|p:${p}`]: n * 600,
  };
}

describe("the unique report", () => {
  const run: SavedRun = {
    schema: "falconess-unique-report/1",
    commit: "abc1234",
    bases: ["b"],
    levels: [600],
    tracks: ["sprint"],
    races: 8,
    variants: [
      { id: "stoop-strike", kind: "unique", owner: "peregrina" },
      { id: "stoop-strike-inherited", kind: "inherited", of: "stoop-strike", owner: "peregrina" },
    ],
    seconds: 60,
    cells: {
      [cellKey("b", "sprint", 600)]: {
        ...pairs("stoop-strike", "closer", 4, 2),
        ...pairs("stoop-strike-inherited", "closer", 4, 1.2),
      },
    },
  };
  const md = renderReport(run, "prueba");

  it("finds the owner's home in her letters", () => {
    expect(homes("peregrina")).toEqual(["closer"]);
    expect(homes(undefined)).toEqual([]);
  });

  it("puts the inherited version next to its unique, as a share of its metres", () => {
    expect(md).toContain("# Lo que vale cada habilidad activa en la carrera v3 · prueba");
    const line = md.split("\n").find((l) => l.startsWith("| Golpe en picada | peregrina"));
    expect(line).toBeDefined();
    // 1,2 m of 2 m, overall and at home (Remate)
    expect(line).toContain("| +2,00 ± 0,00 | +1,20 ± 0,00 | 60 % |");
    expect(line?.match(/60 %/g)).toHaveLength(2);
  });

  it("puts each unique at her owner's home over her goals, one sum per goal race", () => {
    expect(md).not.toContain("## Cada única en la casa de su dueña");
    const withGoals = renderReport(run, "prueba", { peregrina: ["sprint", "sprint"] });
    const line = withGoals.split("\n").find((l) => l.startsWith("| peregrina |"));
    expect(line).toBe("| peregrina | Remate | sprint ×2 | +2,00 ± 0,00 | 100 % | +1,20 | — | — |");
  });

  it("says the pairs were clean", () => {
    expect(md).toContain("Pares medidos: 8; fuera por un abandono de la sujeta: 0.");
    expect(md).toContain("la carrera igual cambió: 0");
  });
});
