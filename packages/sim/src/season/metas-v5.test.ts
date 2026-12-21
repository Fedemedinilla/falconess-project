import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";

/**
 * F-10.6 (owner 2026-12-19, «las tres, como en la tabla»): each Falconess's own Exigente final
 * (T48) carries the field that leaves E1 inside 55-85 % without the Némesis (ADR-0014: her goals
 * are her lever). Measured on 20e35a7, 1000 seasons per base: Peregrina 81,4 / 77,2, Cernícala
 * 80,0 / 80,6, Caracara 74,6 / 69,7. The Normal goals (B4) are not touched.
 * F-10 paso 3b.2 (ADR-0032 §5): her T48 is on the v5's own canyon, where Caracara needs 1300 ‰
 * (and her Normal goals run ×1,025).
 */
const V5 = loadSeasonContent("v5");
const V4 = loadSeasonContent("v4");
const WANT: Record<string, number> = { peregrina: 1200, cernicala: 1200, caracara: 1300 };

describe("v5 Exigente finals (F-10.6)", () => {
  for (const [id, fieldPm] of Object.entries(WANT))
    it(`${id}'s T48 runs a field at ${fieldPm} ‰, with no mirror rival`, () => {
      const final = V5.getFalconess(id).exigenteGoals?.find((g) => g.turn === 48);
      expect(final?.cup).toBe("final");
      expect(final?.fieldPm).toBe(fieldPm);
      expect(final?.mirrorRival).toBeUndefined();
    });

  it("leaves v4's Exigente finals as they were", () => {
    const v4 = Object.keys(WANT).map((id) =>
      V4.getFalconess(id).exigenteGoals?.find((g) => g.turn === 48),
    );
    expect(v4.map((g) => g?.fieldPm)).not.toEqual(Object.values(WANT));
    expect(v4.every((g) => g?.mirrorRival !== undefined)).toBe(true);
  });
});
