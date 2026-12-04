import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { HOME_BG, THEMES, themeFor, themeVars } from "./theme";

/** WCAG relative luminance of a #rrggbb color. */
function lum(hex: string): number {
  const ch = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = ch.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
};

describe("the home's theme follows the Falconess's team (owner 2026-12-03, design E)", () => {
  const content = loadSeasonContent("v3");

  it("every team of the content has a theme; an unknown one falls back to Kōryū's", () => {
    for (const id of content.manufacturers.keys()) expect(THEMES[id], id).toBeDefined();
    expect(themeFor("no-such-team")).toBe(THEMES.koryu);
    expect(themeFor(undefined)).toBe(THEMES.koryu);
  });

  it("Boneyard goes green, the owner's pick, not its copper", () => {
    expect(themeFor("boneyard").accent).toBe("#8fa04a");
  });

  it("text on a filled button reads (4.5:1) and the accent stands out on the dark ground (3:1)", () => {
    for (const [id, t] of Object.entries(THEMES)) {
      expect(contrast(t.fill, t.fillFg), `${id} fill`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.accent, t.bg), `${id} accent`).toBeGreaterThanOrEqual(3);
      expect(contrast(t.accent, HOME_BG), `${id} tab`).toBeGreaterThanOrEqual(3);
      expect(contrast(t.sub, t.bg), `${id} sub`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gives its colors as CSS custom properties", () => {
    const v = themeVars(themeFor("altair"));
    expect(v["--h-acc"]).toBe("#2ec4f1");
    expect(v["--h-acc-rgb"]).toBe("46 196 241");
    expect(Object.keys(v).every((k) => k.startsWith("--h-"))).toBe(true);
  });
});
