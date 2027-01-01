import { afterEach, describe, expect, it } from "vitest";
import { setLang } from "./lang";
import { kmh, metres, mps, SHOWN_SCALE, toShown, wholeMetres } from "./shown";

/** What the shown scale does to a value, written without the helper. */
const x = (v: number) => v * SHOWN_SCALE;

describe("shown metres and speeds (ADR-0058)", () => {
  afterEach(() => setLang("es"));

  it("shows engine metres as they are, until the PR that changes the scale", () => {
    expect(SHOWN_SCALE).toBe(1);
  });
  it("words millimetres as metres, rounded half up after the scale", () => {
    expect(metres(0)).toBe("0");
    expect(metres(1_200_000)).toBe("1200");
    expect(metres(10_800_500)).toBe("10.801");
    expect(metres(1234, 2)).toBe("1,23");
    expect(metres(-12_350, 1)).toBe("−12,4");
  });
  it("gives whole metres for a count that runs every frame", () => {
    expect(wholeMetres(1_200_000)).toBe(x(1200));
    expect(wholeMetres(24_400)).toBe(Math.round(x(24.4)));
    expect(wholeMetres(499)).toBe(Math.round(x(0.499)));
  });
  it("words mm/s as m/s and as km/h, in the same scale", () => {
    expect(mps(20_000)).toBe("20,0");
    expect(mps(3_456, 2)).toBe("3,46");
    expect(kmh(20_000)).toBe(x(72));
    expect(kmh(1000 / 3.6)).toBe(x(1));
  });
  it("scales what is already in metres or m/s without rounding it", () => {
    expect(toShown(0.5)).toBe(x(0.5));
    expect(toShown(400)).toBe(x(400));
  });
  it("writes the numbers of the page's language", () => {
    setLang("en");
    expect(metres(1_234_500, 1)).toBe("1,234.5");
    expect(mps(3_456, 2)).toBe("3.46");
  });
});
