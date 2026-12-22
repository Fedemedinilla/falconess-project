import { loadContent } from "@falconess/content";
import type { ContentIndex, EntryInput, PassiveSkill } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V3, RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { freezeEntry } from "./entry.js";

/**
 * A Falconess's passive runs only in the rulesets its skill lists (ADR-0037, owner 2026-12-22): a
 * passive with `rulesets: ["v5"]` leaves v3 and v4 entries as they were, so their saved seasons
 * replay the same. A passive with no `rulesets` (the three signature ones) runs in every ruleset.
 */
const content = loadContent();
const course = content.getCourse("ridge");
const S600 = { agility: 600, stamina: 600, technique: 600, courage: 600, intelligence: 600 };

/** The content with Alcotana given `scrap-armor`, limited to `rulesets` when given. */
function withPassive(rulesets?: PassiveSkill["rulesets"]): ContentIndex {
  const base = content.getPassive("scrap-armor");
  const passive: PassiveSkill = rulesets === undefined ? base : { ...base, rulesets };
  const c: ContentIndex = Object.create(content);
  c.getFalconess = (id) => {
    const f = content.getFalconess(id);
    return id === "alcotana" ? { ...f, passive: passive.id } : f;
  };
  c.getPassive = (id) => (id === passive.id ? passive : content.getPassive(id));
  return c;
}

const input: EntryInput = {
  runnerId: "alcotana",
  kind: "player",
  falconessId: "alcotana",
  baseStats: S600,
  mood: 0,
  positionAptitude: { lead: "B", pack: "B", stalk: "B", closer: "B" },
  frameId: "kite",
  parts: [],
  quirks: [],
  learnedSkills: [],
  durability: null,
};

describe("a passive runs only in its rulesets (ADR-0037)", () => {
  it("limited to v5: v3 and v4 freeze her as if she had none; v5 runs it", () => {
    const c = withPassive(["v5"]);
    for (const rs of [RULESET_V3, RULESET_V4]) {
      const e = freezeEntry(rs, c, input, course, 0);
      expect(e.passive, rs.version).toBeNull();
      expect(e, rs.version).toEqual(freezeEntry(rs, content, input, course, 0));
    }
    expect(freezeEntry(RULESET_V5, c, input, course, 0).passive).toBe("scrap-armor");
  });

  it("with no rulesets it runs everywhere, as the signature passives do", () => {
    const c = withPassive();
    for (const rs of [RULESET_V3, RULESET_V4, RULESET_V5])
      expect(freezeEntry(rs, c, input, course, 0).passive, rs.version).toBe("scrap-armor");
  });

  it("Alcotana's and Eleonora's own passives (paso 2, owner 2026-12-22) run only in v5", () => {
    const own = { alcotana: "hobby-break", eleonora: "migrant-breath" } as const;
    for (const [id, passive] of Object.entries(own)) {
      const me = { ...input, runnerId: id, falconessId: id };
      for (const rs of [RULESET_V3, RULESET_V4])
        expect(freezeEntry(rs, content, me, course, 0).passive, `${id} ${rs.version}`).toBeNull();
      expect(freezeEntry(RULESET_V5, content, me, course, 0).passive, id).toBe(passive);
    }
    // Aliento de migrante: +15 Stamina after mood and letter (card 2026-12-22)
    const eleonora = { ...input, runnerId: "eleonora", falconessId: "eleonora" };
    const v5 = freezeEntry(RULESET_V5, content, eleonora, course, 0).stats.stamina;
    const bare: ContentIndex = Object.create(content);
    bare.getFalconess = (id) => {
      const { passive: _, ...f } = content.getFalconess(id);
      return f;
    };
    const none = freezeEntry(RULESET_V5, bare, eleonora, course, 0).stats.stamina;
    expect(v5 - none).toBe(15);
  });
});
