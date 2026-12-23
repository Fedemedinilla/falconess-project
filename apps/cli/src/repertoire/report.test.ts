import type { Position } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import type { Runner, White } from "./choose.js";
import type { RepertoireSums } from "./measure.js";
import {
  missingCells,
  renderReport,
  repertoireJobs,
  repertoires,
  type SavedRun,
  warnings,
} from "./report.js";

describe("the jobs of a run", () => {
  const jobs = repertoireJobs({
    ruleset: "v5",
    falconess: ["peregrina", "lanaria"],
    difficulties: ["normal", "exigente"],
    bases: ["v3a", "v3b"],
    seasons: 25,
    shard: 10,
    statScalePm: 1150,
  });

  it("race every season of every cell once", () => {
    const seen = new Set<string>();
    for (const j of jobs)
      for (let k = j.k0; k < j.k1; k++) seen.add([j.falconess, j.difficulty, j.base, k].join("/"));
    expect(seen.size).toBe(2 * 2 * 2 * 25);
    expect(jobs.reduce((q, j) => q + j.k1 - j.k0, 0)).toBe(seen.size);
  });

  it("scale her stats on Exigente only", () => {
    for (const j of jobs)
      expect(j.statScalePm).toBe(j.difficulty === "exigente" ? 1150 : undefined);
  });
});

/** Four races of `id` at `p` in one goal, worth `mean` metres each, all of them firing. */
function races(id: string, p: Position, mean: number, over: RepertoireSums = {}): RepertoireSums {
  const key = `${p}|T12:sprint|${id}`;
  return {
    [`${key}|n`]: 4,
    [`${key}|can`]: 4,
    [`${key}|m`]: 4 * mean,
    [`${key}|m2`]: 4 * mean * mean,
    [`${key}|act`]: 4,
    ...Object.fromEntries(Object.entries(over).map(([stat, v]) => [`${key}|${stat}`, v])),
  };
}

const whites: White[] = [
  { id: "lead-kick", price: 80, position: "lead", gold: "lead-kick-gold" },
  { id: "corner-carver", price: 100 },
];
const runners: Runner[] = [
  { id: "eleonora", home: "lead", distances: ["long"], kit: ["lead-kick"] },
  { id: "peregrina", home: "closer", second: "lead", distances: ["sprint"], kit: [] },
];
/** Her sums where «lead-kick» is worth `kick` metres. */
const eleonora = (kick: number): RepertoireSums => ({
  seasons: 1,
  ...races("_", "lead", 0, { pass: 3, uniq: 1 }),
  ...races("lead-kick", "lead", kick),
  ...races("lead-kick-gold", "lead", 1.25),
  ...races("corner-carver", "lead", 0.1, { can: 3, stray: 1, dnf: 1 }),
});
const run: SavedRun = {
  schema: "falconess-repertoire-report/1",
  commit: "abc1234",
  ruleset: "v5",
  bases: ["v3a"],
  difficulties: ["normal", "exigente"],
  seasons: 1,
  statScalePm: 1200,
  seconds: 60,
  runners,
  whites,
  cells: {
    // under the bar in Normal, over it once Exigente is added: 0.3 m
    "eleonora/normal": eleonora(0.1),
    "eleonora/exigente": eleonora(0.5),
    "peregrina/normal": races("lead-kick", "lead", 0.5),
    "peregrina/exigente": races("lead-kick", "lead", 0.5),
  },
};

describe("a run with every Falconess in both difficulties", () => {
  const md = renderReport(run, "prueba");

  it("adds the two difficulties up and chooses", () => {
    expect(missingCells(run)).toEqual([]);
    expect(repertoires(run)?.eleonora).toMatchObject({
      knows: ["lead-kick"],
      kit: ["lead-kick"],
      whites: ["lead-kick"],
    });
    expect(md).toContain("## Los repertorios");
    expect(md).toContain("| Eleonora | Escapada final | Escapada final | Escapada final |");
  });

  it("says for each white what it gives and why it is in or out", () => {
    const lines = md.split("\n");
    const [kick] = lines.filter((l) => l.includes("(`lead-kick`)"));
    expect(kick).toContain("| +0,30 ± 0,15 | 100 % | +1,25 ± 0,00 | entra: kit aprobado |");
    const [curve] = lines.filter((l) => l.includes("(`corner-carver`)"));
    expect(curve).toContain("| afuera: rinde menos de 0,25 m |");
  });

  it("tells the pairs it raced from the races where the skill could not fire", () => {
    // 4 races × 3 skills × 2 difficulties of Eleonora and 1 left out in each, 4 × 1 × 2 of Peregrina
    expect(md).toContain("- Carreras de meta × habilidad: 34. Se corrieron 30 pares");
    expect(md).toContain("no terminó una de las dos carreras: 2.");
    expect(md).toContain("la carrera igual cambió: 2.");
  });

  it("warns under the table about a run smaller than the approved one, and about a short list", () => {
    const small =
      "Con menos temporadas o bases que la corrida aprobada (60 por base, en v3a y v3b)";
    expect(md).toContain(small);
    expect(md.indexOf(small)).toBeGreaterThan(md.indexOf("## Los repertorios"));
    expect(md).toContain("- Con menos de 5 blancas: Eleonora (1), Peregrina (1).");
    expect(md).toContain("- Sin una blanca para saber al empezar: Peregrina.");

    const whole: SavedRun = { ...run, seasons: 60, bases: ["v3c", "v3d"] };
    expect(renderReport(whole, "prueba")).not.toContain(small);
    expect(renderReport({ ...whole, seasons: 59 }, "prueba")).toContain(small);
    expect(renderReport({ ...whole, bases: ["v3c"] }, "prueba")).toContain(small);
  });
});

describe("a run that leaves someone out", () => {
  const { "peregrina/normal": _n, "peregrina/exigente": _e, ...one } = run.cells;
  const cells = { ...one };

  it("gives no list: the average of the generics comes out of all of them", () => {
    const partial: SavedRun = { ...run, cells };
    expect(missingCells(partial)).toEqual(["peregrina/normal", "peregrina/exigente"]);
    expect(repertoires(partial)).toBeUndefined();
    const md = renderReport(partial, "prueba");
    expect(md).toContain("**Sin listas.** La regla necesita a las 2 Falconess");
    expect(md).toContain("Falta medir: Peregrina.");
    expect(md).not.toContain("## Los repertorios");
    expect(md).not.toContain("entra:");
    expect(md).not.toContain("afuera:");
    // what was measured is still there
    expect(md).toContain("+0,30 ± 0,15");
  });

  it("nor with one difficulty", () => {
    const { "eleonora/exigente": _x, ...rest } = run.cells;
    const partial: SavedRun = { ...run, difficulties: ["normal"], cells: rest };
    expect(repertoires(partial)).toBeUndefined();
    expect(renderReport(partial, "prueba")).toContain("Falta medir: Eleonora en exigente.");
  });
});

describe("the warnings of a run", () => {
  it("are none for the ten Falconess with whole lists", () => {
    const five = ["a", "b", "c", "d", "e"].map(
      (id): White => ({ id, price: 80, position: "lead" }),
    );
    const cell = Object.assign({}, ...five.map((w) => races(w.id, "lead", 0.5)));
    const whole: SavedRun = {
      ...run,
      seasons: 60,
      bases: ["v3a", "v3b"],
      runners: [{ id: "eleonora", home: "lead", distances: [], kit: [] }],
      whites: five,
      cells: { "eleonora/normal": cell, "eleonora/exigente": cell },
    };
    expect(warnings(whole)).toEqual([]);
    // four of hers, and no kit to complete them with
    expect(warnings({ ...whole, whites: five.slice(1) })).toEqual([
      "Con menos de 5 blancas: Eleonora (4).",
    ]);
  });
});
