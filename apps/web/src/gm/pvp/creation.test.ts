import type { BlackBox } from "@falconess/schema";
import { STAT_NAMES } from "@falconess/schema";
import { freezeEntry, simulateRace } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { simContext } from "../../content/load";
import { gmBox } from "../boxes";
import { testParents } from "../testBoxes";
import { creationCode, readCreationCode } from "./code";
import {
  type Creation,
  type CreationDraft,
  drawnLetters,
  entryInput,
  finish,
  frameChoices,
  inheritanceOf,
  letterChoices,
  newDraft,
  ownSkills,
  problemsOf,
  seasonOf,
  skillChoices,
  skillLimit,
  toggleSkill,
} from "./creation";
import { CREATIONS_KEY, dropCreation, keepCreation, nextName, readCreations } from "./store";
import TEXT from "./text.json";

const ctx = simContext("v5");

const box = (falconessId: string, over: Partial<Parameters<typeof gmBox>[1]> = {}): BlackBox =>
  gmBox(ctx, {
    falconessId,
    grade: "A",
    stat: "agility",
    stars: 3,
    skills: [],
    unique: false,
    grandparents: 0,
    charges: 2,
    tag: "t",
    ...over,
  });

/** Peregrina with a Cernícala and a Caracara box, one that can race. */
function draft(over: Partial<CreationDraft> = {}): CreationDraft {
  return {
    ...newDraft(ctx, "peregrina", "Falconess 01", "s1"),
    parents: [box("cernicala"), box("caracara", { stat: "stamina", stars: 2 })],
    ...over,
  };
}

function made(over: Partial<CreationDraft> = {}): Creation {
  const r = finish(ctx, draft(over));
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.made;
}

const stats = (over: Partial<Record<(typeof STAT_NAMES)[number], number>>) => ({
  ...draft().stats,
  ...over,
});

describe("a Falconess made by hand", () => {
  it("every one of the ten races on each of her wings, as the engine freezes her", () => {
    expect(ctx.content.falconess.size).toBe(10);
    for (const id of ctx.content.falconess.keys())
      for (const frameId of frameChoices(ctx.content, id)) {
        const d = newDraft(ctx, id, "X", "s");
        const [a, b] = testParents(ctx, id);
        const r = finish(ctx, { ...d, frameId, parents: [a ?? null, b ?? null] });
        expect(r, `${id} ${frameId}`).toMatchObject({ ok: true });
        if (!r.ok) continue;
        const e = freezeEntry(
          ctx.ruleset,
          ctx.content,
          entryInput(ctx, r.made, "r"),
          ctx.content.getCourse("ridge"),
          0,
        );
        expect(e.position).toBe(d.position);
      }
  });

  it("races the same on any wings of the same gesture, as the page says (v5)", () => {
    const course = ctx.content.getCourse("canyon");
    const results = (frameId: string) => {
      const input = entryInput(ctx, made({ frameId }), "r0");
      const entries = Array.from({ length: 8 }, (_, lane) =>
        freezeEntry(ctx.ruleset, ctx.content, { ...input, runnerId: `r${lane}` }, course, lane),
      );
      return simulateRace(ctx.ruleset, entries, course, "s", { detail: "results" }).results;
    };
    const first = new Map<string, unknown>();
    for (const f of frameChoices(ctx.content, "peregrina")) {
      const { style } = ctx.content.getFrame(f);
      if (first.has(style)) expect(results(f), f).toEqual(first.get(style));
      else first.set(style, results(f));
    }
    expect(first.size).toBe(4);
  });

  it("says a stat the engine does not take, with the value as typed, and does not clamp it", () => {
    for (const value of [0, -5, 1201, 600.5, Number.NaN])
      expect(problemsOf(ctx, draft({ stats: stats({ agility: value }) }))).toEqual([
        { kind: "stat", stat: "agility", value },
      ]);
    for (const value of [1, 1200])
      expect(problemsOf(ctx, draft({ stats: stats({ agility: value }) }))).toEqual([]);
  });

  it("needs two boxes of two other Falconess", () => {
    expect(problemsOf(ctx, draft({ parents: [box("caracara"), null] }))).toEqual([
      { kind: "parents" },
    ]);
    expect(problemsOf(ctx, draft({ parents: [box("peregrina"), box("caracara")] }))).toEqual([
      { kind: "self", falconessId: "peregrina" },
    ]);
    expect(problemsOf(ctx, draft({ parents: [box("caracara"), box("caracara")] }))).toEqual([
      { kind: "twin", falconessId: "caracara" },
    ]);
  });
});

describe("what her boxes give", () => {
  it("is the season's own: 14 a star at the start, and the same again on a week that inspires", () => {
    const g = inheritanceOf(ctx, made());
    expect(g.start).toMatchObject({ agility: 42, stamina: 28, technique: 0 });
    expect(g.weeks.map((w) => w.turn)).toEqual([24, 40]);
    for (const w of g.weeks) {
      expect([0, 42]).toContain(w.gain.agility);
      expect([0, 28]).toContain(w.gain.stamina);
      expect(w.gain.courage).toBe(0);
    }
    for (const s of STAT_NAMES)
      expect(g.final[s]).toBe(420 + g.start[s] + g.weeks.reduce((n, w) => n + w.gain[s], 0));
    expect(Object.values(g.lost)).toEqual([0, 0, 0, 0, 0]);
  });

  it("one made before the leaner stats keeps hers: 20 a star (ADR-0049)", () => {
    const { leanStats, ...old } = made();
    expect(leanStats).toBe(true);
    expect(inheritanceOf(ctx, old).start).toMatchObject({ agility: 60, stamina: 40 });
    expect(readCreationCode(ctx, creationCode(old))).toEqual({ ok: true, made: old });
  });

  it("inspires about as often as the ruleset says for three stars (900 ‰)", () => {
    let hits = 0;
    for (let i = 0; i < 100; i++)
      for (const w of inheritanceOf(ctx, made({ seed: `n${i}` })).weeks)
        if (w.gain.agility > 0) hits += 1;
    expect(hits).toBeGreaterThan(160);
    expect(hits).toBeLessThan(197);
  });

  it("over the cap it says how many points are lost", () => {
    const g = inheritanceOf(ctx, made({ stats: stats({ agility: 1200 }) }));
    expect(g.final.agility).toBe(1200);
    expect(g.lost.agility).toBe(g.start.agility + g.weeks.reduce((n, w) => n + w.gain.agility, 0));
    expect(g.lost.agility).toBeGreaterThanOrEqual(42);
  });

  it("a letter goes up one step per box that names it, and no more", () => {
    // both boxes' best letter: Cernícala's stalk, Caracara's pack
    const letters = letterChoices(ctx, "peregrina", [box("cernicala"), box("caracara")]);
    expect(letters).toEqual({
      lead: ["B"],
      pack: ["D", "E"],
      stalk: ["B", "C"],
      closer: ["A"],
    });
    const d = draft();
    expect(problemsOf(ctx, { ...d, letters: { ...d.letters, stalk: "A" } })).toEqual([
      { kind: "letter", position: "stalk", letter: "A" },
    ]);
    for (let i = 0; i < 20; i++) {
      const drawn = drawnLetters(ctx, draft({ seed: `n${i}` }));
      expect(problemsOf(ctx, draft({ letters: drawn }))).toEqual([]);
    }
  });
});

describe("her skills", () => {
  const boxes: CreationDraft["parents"] = [
    box("cernicala", { skills: [{ id: "stalk-kick", stars: 2 }], unique: true }),
    box("caracara"),
  ];
  const season = seasonOf(ctx, made({ parents: boxes }));

  it("on one made before the rivals taught: her repertoire's, and what the boxes bring", () => {
    const { wideRepertoire, ...old } = draft({ parents: boxes });
    expect(wideRepertoire).toBe(true);
    const choices = skillChoices(
      ctx,
      seasonOf(ctx, { ...old, parents: made({ parents: boxes }).parents }),
    );
    const ids = choices.map((c) => c.id);
    expect(
      choices
        .filter((c) => c.own)
        .map((c) => c.id)
        .sort(),
    ).toEqual(["sprint-kick", "stoop-strike"]);
    expect(
      choices
        .filter((c) => c.inherited)
        .map((c) => c.id)
        .sort(),
    ).toEqual(["stalk-kick", "wind-hover-v5"]);
    expect(ids).toContain("clean-start-gold");
    // Caracara's unique did not come in her box, and the v5 retired this one
    expect(ids).not.toContain("scavenger-stride-v5");
    expect(ids).not.toContain("clean-start");
    const plain = { ...old, parents: draft().parents, skills: [...old.skills, "stalk-kick"] };
    expect(problemsOf(ctx, plain)).toEqual([{ kind: "skill", id: "stalk-kick" }]);
  });

  it("on a new one, every other generic of the v5 too: a rival can teach it (ADR-0055)", () => {
    const choices = skillChoices(ctx, season);
    const taught = choices.filter((c) => c.rival).map((c) => c.id);
    expect(taught).toContain("pack-breath");
    expect(taught).toContain("pack-breath-gold");
    // what a box brought says so, and no rival teaches another's unique or a retired skill
    expect(choices.find((c) => c.id === "stalk-kick")).toMatchObject({
      inherited: true,
      rival: false,
    });
    expect(choices.map((c) => c.id)).not.toContain("scavenger-stride-v5");
    expect(choices.map((c) => c.id)).not.toContain("clean-start");
    expect(problemsOf(ctx, draft({ skills: [...draft().skills, "pack-breath"] }))).toEqual([]);
  });

  it("many of them make her stronger in the race, unless she was made before (ADR-0055)", () => {
    const whites = skillChoices(ctx, season)
      .filter((c) => c.white === undefined)
      .map((c) => c.id);
    const her = made({ parents: boxes, skills: whites });
    const { wideRepertoire: _, ...old } = her;
    const speed = (c: Creation) =>
      freezeEntry(
        ctx.ruleset,
        ctx.content,
        entryInput(ctx, c, "r"),
        ctx.content.getCourse("sprint"),
        0,
      ).skills.reduce((a, k) => a + k.effect.speedMms, 0);
    expect(speed(her)).toBeGreaterThan(speed(old) * 1.5);
  });

  it("a gold takes its white's place, and her own cannot be left out", () => {
    const own = ownSkills(season);
    const white = toggleSkill(ctx, own, "clean-start-v5");
    const gold = toggleSkill(ctx, white, "clean-start-gold");
    expect(gold).toEqual([...own, "clean-start-gold"]);
    expect(toggleSkill(ctx, gold, "clean-start-v5")).toEqual(white);
    expect(problemsOf(ctx, draft({ skills: [...white, "clean-start-gold"] }))).toEqual([
      { kind: "gold-and-white", id: "clean-start-gold" },
    ]);
    expect(problemsOf(ctx, draft({ skills: ["stoop-strike"] }))).toEqual([
      { kind: "own-skill", id: "sprint-kick" },
    ]);
  });

  it("have no limit in the v5 (ADR-0052)", () => {
    expect(skillLimit(ctx, season)).toBe(Number.POSITIVE_INFINITY);
    const whites = skillChoices(ctx, season)
      .filter((c) => c.white === undefined)
      .map((c) => c.id);
    expect(whites.length).toBeGreaterThan(6);
    expect(problemsOf(ctx, draft({ parents: boxes, skills: whites }))).toEqual([]);
  });
});

describe("the tool's texts", () => {
  it("are the same keys and placeholders in both languages", () => {
    const holes = (t: Record<string, string>) =>
      Object.entries(t).map(([k, v]) => [k, (v.match(/\{\w+\}/g) ?? []).sort()]);
    expect(holes(TEXT.en)).toEqual(holes(TEXT.es));
  });
});

describe("her code", () => {
  const her = made({ name: "Ñandú 🪽 01", stats: stats({ stamina: 912 }) });
  const code = creationCode(her);

  it("carries her whole, also through a chat that breaks its lines", () => {
    expect(readCreationCode(ctx, code)).toEqual({ ok: true, made: her });
    const broken = `  ${code.replace(/(.{60})/g, "$1\n")} `;
    expect(readCreationCode(ctx, broken)).toEqual({ ok: true, made: her });
    expect(entryInput(ctx, her, "r")).toEqual(
      entryInput(ctx, JSON.parse(JSON.stringify(her)), "r"),
    );
  });

  it("another text, a cut one, a changed one and one that breaks the rules are each refused", () => {
    expect(readCreationCode(ctx, "hola")).toEqual({ ok: false, why: "not-a-code" });
    expect(readCreationCode(ctx, code.slice(0, -9))).toEqual({ ok: false, why: "damaged" });
    const at = code.length - 40;
    const changed = `${code.slice(0, at)}${code[at] === "A" ? "B" : "A"}${code.slice(at + 1)}`;
    expect(readCreationCode(ctx, changed)).toEqual({ ok: false, why: "damaged" });
    const cheat = creationCode({ ...her, letters: { ...her.letters, pack: "S" } });
    expect(readCreationCode(ctx, cheat)).toEqual({
      ok: false,
      why: "rules",
      problems: [{ kind: "letter", position: "pack", letter: "S" }],
    });
    const old = creationCode({ ...her, rulesetVersion: "v4" });
    expect(readCreationCode(ctx, old)).toEqual({ ok: false, why: "version" });
  });
});

describe("the ones this browser keeps", () => {
  const memory = () => {
    const m = new Map<string, string>();
    return {
      m,
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  it("come back the newest first, one over her old self, and leave when dropped", () => {
    const store = memory();
    keepCreation({ id: "a", made: made() }, store);
    keepCreation({ id: "b", made: made({ name: "Falconess 02" }) }, store);
    keepCreation({ id: "a", made: made({ name: "Falconess 04" }) }, store);
    expect(readCreations(store).map((k) => k.made.name)).toEqual(["Falconess 02", "Falconess 04"]);
    expect(nextName(readCreations(store), "Falconess")).toBe("Falconess 01");
    dropCreation("b", store);
    expect(readCreations(store).map((k) => k.id)).toEqual(["a"]);
  });

  it("one that cannot be read is left out and its text kept apart", () => {
    const store = memory();
    const raw = JSON.stringify([{ id: "a", made: made() }, { id: "b" }]);
    store.setItem(CREATIONS_KEY, raw);
    expect(readCreations(store).map((k) => k.id)).toEqual(["a"]);
    expect(store.m.get("falconess.juego.ilegible")).toContain(CREATIONS_KEY);
  });
});
