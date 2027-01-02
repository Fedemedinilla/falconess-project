import { afterEach, describe, expect, it } from "vitest";
import { setLang } from "./lang";
import { kmh, metres, mps, shownMm, toShown, wholeMetres } from "./shown";

describe("shown metres and speeds (ADR-0058)", () => {
  afterEach(() => setLang("es"));

  it("says three metres for each one of the engine: a Sprint is 3600 m, a cruise 216 km/h", () => {
    expect(metres(1_200_000)).toBe("3600");
    expect(kmh(20_000)).toBe(216);
  });
  it("multiplies first and rounds last", () => {
    expect(metres(24_400)).toBe("73");
    expect(wholeMetres(24_400)).toBe(73);
  });
  it("words millimetres as metres, rounded half up after the scale", () => {
    expect(metres(0)).toBe("0");
    expect(metres(3_600_000)).toBe("10.800");
    expect(metres(10_800_500)).toBe("32.402");
    expect(metres(1234, 2)).toBe("3,70");
    expect(metres(-12_350, 1)).toBe("−37,1");
  });
  it("gives whole metres for a count that runs every frame", () => {
    expect(wholeMetres(1_200_000)).toBe(3600);
    expect(wholeMetres(499)).toBe(1);
    expect(wholeMetres(166)).toBe(0);
  });
  it("words mm/s as m/s and as km/h, in the same scale", () => {
    expect(mps(20_000)).toBe("60,0");
    expect(mps(3_456, 2)).toBe("10,37");
    expect(kmh(1000 / 3.6)).toBe(3);
  });
  it("scales what is already in metres or m/s without rounding it", () => {
    expect(toShown(0.5)).toBe(1.5);
    expect(toShown(400)).toBe(1200);
  });
  it("turns a round shown distance back into engine mm", () => {
    expect(shownMm(3600)).toBe(1_200_000);
    expect(metres(shownMm(500))).toBe("500");
    expect(metres(7 * shownMm(50))).toBe("350");
  });
  it("writes the numbers of the page's language", () => {
    setLang("en");
    expect(metres(1_234_500, 1)).toBe("3,703.5");
    expect(mps(3_456, 2)).toBe("10.37");
  });
});
