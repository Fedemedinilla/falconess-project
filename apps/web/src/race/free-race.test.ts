import { buildField, contentLabels, isFlightLog, signatureFrameOf } from "@falconess/race-view";
import { DEFAULT_POSITION, POSITIONS, withCalendar } from "@falconess/schema";
import {
  CURRENT_RULESET,
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  PLAYER_RUNNER_ID,
  simulateRace,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { catalogueCourses, getContent, seasonCalendar, simContext } from "../content/load";
import {
  cliArgs,
  defaultForm,
  type FreeRaceForm,
  fieldSpecOf,
  formWings,
  frameChoices,
  freeCourses,
  intField,
  normalizeForm,
  runFreeRace,
  skillChoices,
} from "./free-race";

const ctx = simContext();
const base = defaultForm(ctx.content);

describe("the free race form", () => {
  it("gives a full race at rest: the player against rivals, frames and events logged", () => {
    const log = runFreeRace(ctx, base);
    expect(log.detail).toBe("full");
    expect(log.frames).toBeDefined();
    expect(log.events).toBeDefined();
    expect(log.courseId).toBe(base.courseId);
    expect(log.entries.filter((e) => e.runnerId === PLAYER_RUNNER_ID)).toHaveLength(1);
    expect(log.entries).toHaveLength(ctx.content.getCourse(base.courseId).entries);
  });

  it("builds the field exactly like pnpm sim:race does", () => {
    const form = normalizeForm(ctx, {
      ...base,
      seed: "fr-7",
      skills: ["stoop-strike"],
      parts: ["koryu-firmware"],
      statsMode: "uniform",
      stats: 420,
      turn: 20,
    });
    const course = ctx.content.getCourse(form.courseId);
    const engine = { generateField, freezeEntry, neutralFixtureEntry };
    const entries = buildField(engine, ctx, course, form.seed, fieldSpecOf(form));
    const cli = simulateRace(ctx.ruleset, entries, course, form.seed, { detail: "full" });
    expect(runFreeRace(ctx, form)).toEqual(cli);
    expect(cliArgs(form)).toBe(
      "pnpm sim:race -- --seed fr-7 --course ridge --falconess peregrina --parts koryu-firmware --skills stoop-strike --stats 420 --turn 20",
    );
  });

  it("runs her in the position the card chose, else in her wings' one (ADR-0008)", () => {
    const wings = formWings(ctx.content, base);
    expect(wings).toBe(
      DEFAULT_POSITION[
        ctx.content.getFrame(signatureFrameOf(ctx.content, "peregrina") ?? "").style
      ],
    );
    const player = (form: FreeRaceForm) =>
      runFreeRace(ctx, form).entries.find((e) => e.runnerId === PLAYER_RUNNER_ID);
    expect(player(base)?.position).toBe(wings);
    const other = POSITIONS.find((p) => p !== wings) ?? "lead";
    const chosen = normalizeForm(ctx, { ...base, position: other });
    expect(fieldSpecOf(chosen)).toMatchObject({ kind: "player", position: other });
    expect(player(chosen)?.position).toBe(other);
    // the rivals keep the position of their wings
    for (const e of runFreeRace(ctx, chosen).entries.filter((x) => x.runnerId !== PLAYER_RUNNER_ID))
      expect(e.position).toBe(DEFAULT_POSITION[e.style]);
    expect(cliArgs(chosen)).toBe(
      `pnpm sim:race -- --seed 1 --course ridge --falconess peregrina --turn 1 --position ${other}`,
    );
    expect(cliArgs(base)).not.toContain("--position");
    // another frame brings its own default
    expect(formWings(ctx.content, { ...base, frameId: "mule" })).toBe(
      DEFAULT_POSITION[ctx.content.getFrame("mule").style],
    );
  });

  it("runs eight neutral fixtures, two per style", () => {
    const form = { ...base, field: "neutral" as const, neutralStats: 500 };
    const log = runFreeRace(ctx, form);
    expect(log.entries.map((e) => e.style)).toEqual([
      "dive",
      "hover",
      "glide",
      "ground",
      "dive",
      "hover",
      "glide",
      "ground",
    ]);
    expect(cliArgs(form)).toBe("pnpm sim:race -- --seed 1 --course ridge --neutral --stats 500");
  });

  it("drops choices that do not fit the Falconess and clamps the numbers", () => {
    const caracara = normalizeForm(ctx, {
      ...base,
      falconessId: "caracara",
      frameId: "peregrina-signature",
      skills: ["stoop-strike", "scavenger-stride", "scavenger-stride"],
      parts: ["nitro", "koryu-firmware"],
      stats: 99_999,
      turn: -4,
      seed: "  ",
    });
    expect(caracara.frameId).toBe("");
    expect(caracara.skills).toEqual(["scavenger-stride"]);
    expect(caracara.parts).toEqual(["koryu-firmware"]);
    expect(caracara.stats).toBe(1200);
    expect(caracara.turn).toBe(0);
    expect(caracara.seed).toBe("1");
  });

  it("offers her signature frame first and only the skills she can carry", () => {
    const frames = frameChoices(ctx.content, "peregrina");
    expect(frames[0]).toBe("peregrina-signature");
    expect(frames).not.toContain("caracara-signature");
    const skills = skillChoices(ctx.content, "peregrina");
    expect(skills).toContain("stoop-strike");
    expect(skills).not.toContain("scavenger-stride");
  });

  it("reads integers from the form fields", () => {
    expect(intField("42", 1, 100, 7)).toBe(42);
    expect(intField(" 400 ", 1, 100, 7)).toBe(100);
    expect(intField("", 1, 100, 7)).toBe(7);
    expect(intField("4.5", 1, 100, 7)).toBe(7);
    expect(intField("-3", 1, 100, 7)).toBe(7);
  });

  it("names every runner of a free race from content", () => {
    const labels = contentLabels(ctx.content);
    const log = runFreeRace(ctx, base);
    const player = log.entries.find((e) => e.runnerId === PLAYER_RUNNER_ID);
    if (!player) throw new Error("no player");
    expect(labels.runnerName(player)).toBe("Peregrina");
    expect(labels.livery(player.manufacturer)?.primary).toMatch(/^#[0-9a-f]{6}$/i);
  });
});

describe("the free race on a ruleset's own tracks (ADR-0032)", () => {
  it("offers the ruleset's version of a track, not the shared one", () => {
    const base = simContext("v5");
    const cal = seasonCalendar("v5");
    if (cal === undefined) throw new Error("v5 has a calendar");
    const steps = base.content.getCourse("steps");
    const mine = { ...steps, version: steps.version + 1, segments: steps.segments.slice(0, 2) };
    const own = {
      ...base,
      content: withCalendar(getContent(), { ...cal, courses: [mine] }, catalogueCourses()),
    };
    expect(freeCourses(own).get("steps")).toBe(mine);
    expect(freeCourses(own).get("crossing")).toBe(base.content.getCourse("crossing"));
  });
});

describe("the free race on ruleset v3 (the flight, ADR-0011)", () => {
  const v3 = simContext(CURRENT_RULESET.version);

  it("offers every catalogue track besides the content's, and races one", () => {
    const ids = [...freeCourses(v3).keys()];
    for (const c of catalogueCourses()) expect(ids).toContain(c.id);
    expect(ids).toContain("ridge");
    // v1 does not fly: only the content's courses
    expect([...freeCourses(ctx).keys()].sort()).toEqual([...ctx.content.courses.keys()].sort());
    const form = normalizeForm(v3, { ...defaultForm(v3.content), courseId: "breakaway" });
    expect(form.courseId).toBe("breakaway");
    const log = runFreeRace(v3, form);
    expect(log.rulesetVersion).toBe(CURRENT_RULESET.version);
    expect(log.courseId).toBe("breakaway");
    expect(isFlightLog(log)).toBe(true);
  });
});
