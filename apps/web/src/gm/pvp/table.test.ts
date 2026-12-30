import { describe, expect, it, vi } from "vitest";
import { simContext } from "../../content/load";
import { testParents } from "../testBoxes";
import { creationCode, raceCode, readRaceCode } from "./code";
import { type Creation, finish, newDraft, seasonOf, skillChoices } from "./creation";
import {
  raceRunner,
  raceSetup,
  runRace,
  SEATS,
  seatNames,
  seatOn,
  type TableSetup,
  totals,
  wilson,
} from "./table";

const ctx = simContext("v5");

function made(name: string, agility = 600): Creation {
  const d = newDraft(ctx, "peregrina", name, "s1");
  const [a, b] = testParents(ctx, "peregrina");
  if (a === undefined || b === undefined) throw new Error("two test boxes");
  const r = finish(ctx, { ...d, parents: [a, b], stats: { ...d.stats, agility } });
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.made;
}

const table = (seats: readonly Creation[]): TableSetup => ({
  seats,
  courseId: "sprint",
  seed: "t",
});
const run = (t: TableSetup, n: number) => {
  const race = raceRunner(ctx, t);
  return totals(Array.from({ length: n }, (_, i) => race(i)));
};

describe("the race table", () => {
  it("over eight races every seat has started from every lane", () => {
    for (let seat = 0; seat < SEATS; seat++) {
      const lanes = Array.from({ length: SEATS }, (_, n) =>
        Array.from({ length: SEATS }, (_, lane) => lane).find((lane) => seatOn(n, lane) === seat),
      );
      expect(new Set(lanes).size).toBe(SEATS);
    }
  });

  it("shares out one win and every place in each race", () => {
    const rows = run(table(Array.from({ length: SEATS }, () => made("A"))), 24);
    expect(rows.reduce((a, r) => a + r.wins, 0)).toBeCloseTo(24, 9);
    expect(rows.reduce((a, r) => a + r.place, 0)).toBeCloseTo(36, 9);
    // the metres are against the mean of the race, so they cancel out
    expect(rows.reduce((a, r) => a + (r.metres ?? 0), 0)).toBeCloseTo(0, 6);
  });

  it("gives the better one her own row, whatever her seat", () => {
    for (const at of [0, 5]) {
      const seats = Array.from({ length: SEATS }, (_, i) => made(`F${i}`, i === at ? 1000 : 500));
      const rows = run(table(seats), 24);
      const best = [...rows].sort((a, b) => b.wins - a.wins)[0];
      expect(best?.seat).toBe(at);
      expect(best?.metres ?? 0).toBeGreaterThan(5);
    }
  });

  it("the race to watch is the one the table counted, runner by runner", () => {
    const seats = Array.from({ length: SEATS }, (_, i) => made(`F${i}`, 500 + i * 20));
    const t = table(seats);
    const race = raceRunner(ctx, t);
    for (const n of [0, 3, 11]) {
      const log = runRace(ctx, raceSetup(t, n));
      expect(log.frames).toBeDefined();
      const counted = race(n);
      for (const r of log.results) expect(counted[seatOn(n, r.lane)]?.place).toBe(r.place);
    }
  });

  it("in every race, whoever is ahead has more metres", () => {
    const seats = Array.from({ length: SEATS }, (_, i) => made(`F${i}`, 400 + i * 80));
    const race = raceRunner(ctx, table(seats));
    for (let n = 0; n < 16; n++) {
      const metres = [...race(n)].sort((a, b) => a.place - b.place).map((r) => r.metres ?? 0);
      expect(metres).toEqual([...metres].sort((a, b) => b - a));
    }
  });

  it("a race carried as a code is the same race on another machine, byte by byte", async () => {
    const seats = Array.from({ length: SEATS }, (_, i) => made(`Fá ${i}`, 450 + i * 60));
    const setup = raceSetup(table(seats), 5);
    const here = JSON.stringify(runRace(ctx, setup));
    const code = raceCode(ctx, setup);
    // nothing of this page is left there: every module and its content are loaded again
    vi.resetModules();
    const [there, load] = [await import("./code"), await import("../../content/load")];
    const other = load.simContext("v5");
    expect(other.content).not.toBe(ctx.content);
    const read = there.readRaceCode(other, code);
    if (!read.ok) throw new Error(read.why);
    expect(JSON.stringify(read.log)).toBe(here);
    expect(read.setup).toEqual(setup);
    expect(here).toContain('"frames"');
  });

  it("a race and its code carry the wide repertoire of each one (ADR-0055)", () => {
    const wide = Array.from({ length: SEATS }, () => {
      const her = made("X");
      const whites = skillChoices(ctx, seasonOf(ctx, her))
        .filter((c) => c.white === undefined)
        .map((c) => c.id);
      return { ...her, skills: whites };
    });
    const setup = raceSetup(table(wide), 0);
    const read = readRaceCode(ctx, raceCode(ctx, setup));
    if (!read.ok) throw new Error(read.why);
    expect(read.setup).toEqual(setup);
    const before = setup.field.map(({ wideRepertoire: _, ...old }) => old);
    expect(runRace(ctx, setup)).not.toEqual(runRace(ctx, { ...setup, field: before }));
    expect(read.log).toEqual(runRace(ctx, setup));
  });

  it("says why a race code is not run", () => {
    const setup = raceSetup(table(Array.from({ length: SEATS }, () => made("A"))), 0);
    const code = raceCode(ctx, setup);
    expect(readRaceCode(ctx, creationCode(made("A")))).toEqual({ ok: false, why: "not-a-code" });
    expect(readRaceCode(ctx, code.slice(0, -4))).toEqual({ ok: false, why: "damaged" });
    // the same code where the course is another length: never passed off as the same race
    const longer = (id: string) => {
      const c = ctx.content.getCourse(id);
      return {
        ...c,
        segments: c.segments.map((g, i) => (i === 0 ? { ...g, length: g.length + 50 } : g)),
      };
    };
    const changed = { ...ctx, content: { ...ctx.content, getCourse: longer } };
    expect(readRaceCode(changed, code)).toEqual({ ok: false, why: "other-race" });
  });

  it("has the balance batch's Wilson interval", () => {
    const w = wilson(25, 200);
    expect(w.lo).toBeCloseTo(0.0861, 3);
    expect(w.hi).toBeCloseTo(0.178, 3);
    expect(wilson(0, 200).lo).toBe(0);
  });

  it("tells apart two of the same name", () => {
    expect(seatNames([{ name: "A" }, { name: "B" }, { name: "A" }])).toEqual([
      "A (1)",
      "B",
      "A (2)",
    ]);
  });
});
