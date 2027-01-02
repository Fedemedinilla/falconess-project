import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { flightModel, orderAt } from "@falconess/race-view";
import { RaceLog } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { DEMO_RACES } from ".";

/** The recordings as they were approved: another digest is another race, and the owner's call. */
const DIGEST = {
  7100: "b2ad856a36ddc0b6153bb663841b1dab192a2db736be8210db32b95789c0a5c0",
  19028: "60784fb36326b23fd061d6ade36181f0eed292981fdad232384926bf899ade27",
};

const placeAt = (seed: 7100 | 19028, row: number) => {
  const { log, player } = DEMO_RACES[seed]();
  const model = flightModel(log);
  if (model === null) throw new Error("the demo is a race of flights");
  return orderAt(model, Math.min(row, model.rows)).indexOf(player) + 1;
};
const resultOf = (seed: 7100 | 19028) => {
  const { log, player } = DEMO_RACES[seed]();
  const hers = log.results.find((r) => r.lane === player);
  const winner = log.results.find((r) => r.place === 1);
  if (hers?.finishMilli == null || winner?.finishMilli == null) throw new Error("no result");
  return {
    place: hers.place,
    seconds: (hers.finishMilli - winner.finishMilli) / 1000 / log.tickHz,
  };
};

describe("the Demo's two races", () => {
  it.each([7100, 19028] as const)("%i is the recorded one, whole and of the v5", (seed) => {
    const file = new URL(`./demo-sprint-${seed}.json`, import.meta.url);
    expect(createHash("sha256").update(readFileSync(file)).digest("hex")).toBe(DIGEST[seed]);
    const { name, log, player } = DEMO_RACES[seed]();
    expect(name).toBe(`demo-sprint-${seed}`);
    expect(log.seed).toBe(name);
    expect(RaceLog.parse(log)).toEqual(log);
    expect(log.rulesetVersion).toBe("v5");
    expect(log.courseId).toBe("sprint");
    expect(log.entries).toHaveLength(8);
    expect(log.entries[player]?.falconessId).toBe("peregrina");
  });

  it("she wins the first one from the back of the pack", () => {
    for (const row of [0, 200, 400]) expect(placeAt(7100, row)).toBeGreaterThanOrEqual(7);
    expect(resultOf(7100).place).toBe(1);
  });

  it("she loses the second one by a hundredth, after leading it", () => {
    expect(placeAt(19028, 1000)).toBe(1);
    const { place, seconds } = resultOf(19028);
    expect(place).toBe(2);
    expect(seconds).toBeCloseTo(0.01, 2);
    expect(seconds).toBeGreaterThan(0);
  });
});
