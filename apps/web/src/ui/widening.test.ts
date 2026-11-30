import { describe, expect, it } from "vitest";
import { widthTimeLeft } from "./widening";

/** What `widthTimeLeft` reads of a CSS transition (WAAPI). */
const transition = (property: string, currentTime: number | null, endTime = 280) => ({
  transitionProperty: property,
  currentTime,
  effect: { getComputedTiming: () => ({ endTime }) },
});

describe("widthTimeLeft: what a tablet column's widening has left (PR #21)", () => {
  it("is what the longest running width transition has left", () => {
    expect(widthTimeLeft([transition("width", 100), transition("max-width", 40)])).toBe(240);
  });

  it("is its whole length while it has not started (a loaded machine: the mount came first)", () => {
    expect(widthTimeLeft([transition("width", null)])).toBe(280);
  });

  it("is 0 with no width transition: a phone, the wide screen, reduced motion", () => {
    expect(widthTimeLeft([])).toBe(0);
    expect(widthTimeLeft([transition("opacity", 0)])).toBe(0);
  });
});
