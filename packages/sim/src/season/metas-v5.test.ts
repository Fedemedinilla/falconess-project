import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";

/**
 * F-10.6 (owner 2026-12-19, «las tres, como en la tabla»): each Falconess's own Exigente final
 * (T48) carries the field that leaves E1 inside 55-85 % without the Némesis (ADR-0014: her goals
 * are her lever). Measured on 20e35a7, 1000 seasons per base: Peregrina 81,4 / 77,2, Cernícala
 * 80,0 / 80,6, Caracara 74,6 / 69,7. The Normal goals (B4) are not touched.
 * F-10 paso 3b.2 (ADR-0032 §5): her T48 is on the v5's own canyon, where Caracara needs 1300 ‰
 * (and her Normal goals run ×1,025).
 * Etapa 3, paso 2 (owner 2026-12-21, ADR-0028 §13): Alcotana and Eleonora enter B4 and E1, so both
 * lists of the two carry their own fields. Measured on 2a3e6c4, 1000 seasons per base for B4 and
 * 500 for E1: Alcotana 80,8 / 82,5 and 80,0 / 77,6; Eleonora 79,9 / 79,1 and 81,2 / 77,8.
 * With her own growth in the v5 (ADR-0041), 1000 per base: Eleonora 81,6 / 81,0 and 78,6 / 76,8.
 * Margin for B4 and E1 (owner 2026-12-22, ADR-0028 §14), 1000 per base: Caracara's Normal goals run
 * another ×1,015 (83,1 / 83,6) and Peregrina's T48 goes to 1220 ‰ (80,6 / 75,7).
 * With the repertoires (owner 2026-12-23, ADR-0042) both of them went over the 82 % of the plan, so
 * Peregrina's T48 goes to 1230 ‰ (81,8 / 76,9) and Cernícala's to 1210 ‰ (80,9 / 81,7).
 * With courage and intelligence pushing (ADR-0044 §7) every Exigente goal before T48 runs a field
 * 14 % stronger, or E1 goes over 85 %: BEFORE_FINAL, with which it gives 75,1 to 83,9.
 */
const V5 = loadSeasonContent("v5");
const V4 = loadSeasonContent("v4");
const WANT: Record<string, number> = {
  peregrina: 1230,
  cernicala: 1210,
  caracara: 1300,
  alcotana: 1310,
  eleonora: 1330,
};
/** The one field of all of her Exigente goals before T48. */
const BEFORE_FINAL: Record<string, number> = {
  peregrina: 969,
  cernicala: 1254,
  caracara: 1197,
  lanaria: 969,
  primilla: 1140,
  chimanga: 1140,
  alcotana: 969,
  azora: 1140,
  eleonora: 1140,
  mixta: 1140,
};
/** The Normal goals calibrated for B4 on the v5, in order of week. */
const NORMAL: Record<string, readonly number[]> = {
  caracara: [1092, 1038, 1038, 1038],
  alcotana: [800, 790, 950, 930, 1100],
  eleonora: [1030, 1080, 1090, 1090],
};

describe("v5 Exigente finals (F-10.6)", () => {
  for (const [id, fieldPm] of Object.entries(WANT))
    it(`${id}'s T48 runs a field at ${fieldPm} ‰, with no mirror rival`, () => {
      const final = V5.getFalconess(id).exigenteGoals?.find((g) => g.turn === 48);
      expect(final?.cup).toBe("final");
      expect(final?.fieldPm).toBe(fieldPm);
      expect(final?.mirrorRival).toBeUndefined();
    });

  it("every goal before T48 runs the field of ADR-0044 §7", () => {
    expect(Object.keys(BEFORE_FINAL).sort()).toEqual([...V5.falconess.keys()].sort());
    for (const [id, fieldPm] of Object.entries(BEFORE_FINAL)) {
      const before = V5.getFalconess(id).exigenteGoals?.filter((g) => g.turn !== 48) ?? [];
      expect(before.length, id).toBeGreaterThan(3);
      expect(new Set(before.map((g) => g.fieldPm)), id).toEqual(new Set([fieldPm]));
    }
  });

  for (const [id, fields] of Object.entries(NORMAL))
    it(`${id}'s Normal goals run fields at ${fields.join(", ")} ‰`, () => {
      expect(V5.getFalconess(id).seasonGoals.map((g) => g.fieldPm)).toEqual(fields);
    });

  it("leaves v4's Exigente finals as they were", () => {
    const v4 = Object.keys(WANT).map((id) =>
      V4.getFalconess(id).exigenteGoals?.find((g) => g.turn === 48),
    );
    expect(v4.map((g) => g?.fieldPm)).not.toEqual(Object.values(WANT));
    expect(v4.every((g) => g?.mirrorRival !== undefined)).toBe(true);
  });
});
