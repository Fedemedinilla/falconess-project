import { describe, expect, it } from "vitest";
import {
  RACE_ART_LIMIT_BYTES,
  RaceArtManifest,
  RaceArtSheets,
  raceArtColors,
  raceArtProblems,
} from "./race-art.js";

/** A whole package, as small as the contract allows: one Falconess and one common body. */
function good() {
  const hash = "a".repeat(64);
  const seal = { state: "provisional", seal: hash };
  const palette = "000000a04a40e08a66";
  // a drawing of 10 × 12 with its four anchors and one jet
  const f = [0, 0, 10, 12, 50, 120, 50, 60, 30, 120, 70, 120, 20, 60];
  const poses = {
    ...{ cL: [f, f], cR: [f, f], aL: [f], aR: [f], pR: [f], tL: [f] },
    ...{ ign: [f], dash: [f], settle: [f], take: [null, f], low: [f], stoop: [f], pull: [f] },
  };
  const own = { dashLow: [f], dashWide: [f], finish: [f] };
  const { cL, cR, aL, aR, take, low, stoop, pull } = poses;
  const views = (body: string, landing: string) => ({
    [`${body}/low/0`]: { ...poses, [landing]: [f], ...(body === "peregrina" ? own : {}) },
    [`${body}/mid/0`]: { ...poses, [landing]: [f] },
    [`${body}/front/1`]: { cL, cR, aL, aR, take, low, stoop, pull },
    [`${body}/under/0`]: { take, low, stoop, pull },
  });
  const body = { wing: "shiden", run: "dagger", tall: 1, feet: [0.5, -0.5] };
  const angle = { azimuth: 0, elevation: 0 };
  const eleven = Array.from({ length: 11 }, () => "1f6a1c");
  const sheets = {
    format: 1,
    size: 56,
    tiers: [1, 0.5],
    views: { front: angle, low: angle, mid: angle, under: angle },
    points: { scale: 10, order: ["ground", "spine", "ballL", "ballR", "jet0"] },
    looks: {
      peregrina: {
        ...{ body: "peregrina", wing: "shiden", run: "dagger" },
        ...{ dive: "rayo", fire: "ambar", provisional: false },
      },
    },
    rivals: { shiden: { body: "rival-mohawk", run: "dagger" } },
    makers: { koryu: { fire: "ambar" }, altair: { fire: "ambar" } },
    wings: {
      frames: { shiden: "shiden" },
      styles: { dive: "shiden", hover: "shiden", glide: "shiden", ground: "shiden" },
    },
    drawnWings: { shiden: { clearance: 2, flame: [8.6, 1], jets: 1 } },
    bodies: {
      peregrina: { ...body, landing: "lunge" },
      "rival-mohawk": { ...body, landing: "skid" },
    },
    runs: { dagger: { stride: 1 } },
    gait: {
      ...{ metresPerUnit: 2.3, footLateral: 0.13, contacts: 2, airs: 1 },
      strideMetres: { base: 4, perMetrePerSecond: 0.15 },
    },
    dives: {
      rayo: {
        landing: "lunge",
        trail: {
          ...{ lines: 1, gap: 0, width: 5, tones: [1, 0.5], profile: [[0, 1]] },
          ...{ period: 17, bend: 2.7, steps: [[0, -1]], converge: 3 },
        },
        impact: { burst: "star", size: 11, points: 15, rays: 9, ring: [2, 6, 21, 0.9], chips: 1 },
        dust: { lobes: 8, size: 2.2, spread: 14, height: 3 },
        ground: { mark: "crater", lines: 1, width: 4.6, light: [9, 16] },
        surge: { length: 40, width: 3.3, bend: 1.5, flame: 2.6, kick: 1.4, full: 85, lag: 30 },
        timing: {
          ...{ freeze: 6, punch: 7, hold: 0.2, fade: 0.2, end: "shatter", burst: 0.3 },
          dim: [0.7, 0.5],
        },
        spikes: [[0, 1]],
        beams: [[0, 1, 2]],
        lobes: [[[1, 1]], [[1, 1]]],
      },
    },
    fires: {
      ambar: { tones: ["b85010", "ff9a28", "ffd458", "fff8d8"], trail: [["b85010", 1.5]] },
    },
    scenery: { "tree|0": { width: 60, steps: [[0, 0, 0, 8, 8]] } },
    faces: { peregrina: [8, 0, 8, 8], "rival-mohawk": [16, 0, 8, 8] },
    ground: { trk: eleven, mea: eleven, soil: eleven, sand: eleven, riv: eleven, road: eleven },
    palettes: Object.fromEntries(
      [
        "peregrina",
        "rival-mohawk/koryu",
        "rival-mohawk/altair",
        "face/peregrina",
        "face/rival-mohawk/koryu",
        "face/rival-mohawk/altair",
        "tree|0",
      ].map((k) => [k, palette]),
    ),
    frames: { ...views("peregrina", "lunge"), ...views("rival-mohawk", "skid") },
  };
  const sheet = { sha256: hash, bytes: 100, width: 64, height: 32, pixels: hash };
  const manifest = {
    format: 1,
    id: "paquete-demo-56",
    size: 56,
    tiers: [1, 0.5],
    state: "provisional",
    limitBytes: RACE_ART_LIMIT_BYTES,
    files: {
      "runners.webp": sheet,
      "scenery.webp": sheet,
      "sheets.json": { sha256: hash, bytes: 100 },
    },
    pieces: { peregrina: seal, "rival-mohawk": seal, scenery: seal },
    provenance: {
      ...{ method: "3D", tool: "factory", version: "1", date: "2026-12-31" },
      ...{ license: "own work", generativeAi: false, sourceKey: hash },
    },
  };
  return { sheets, manifest };
}

/** The good package with `value` at `path` (undefined = taken out). */
function broken(file: "sheets" | "manifest", path: (string | number)[], value: unknown) {
  const pack = good();
  let at: Record<string | number, unknown> = pack[file];
  for (const key of path.slice(0, -1)) at = at[key] as Record<string | number, unknown>;
  const last = path.at(-1) ?? "";
  if (value === undefined) delete at[last];
  else at[last] = value;
  return pack;
}

describe("the race art package", () => {
  it("accepts a good one", () => {
    const { sheets, manifest } = good();
    expect(raceArtProblems(RaceArtManifest.parse(manifest), RaceArtSheets.parse(sheets))).toEqual(
      [],
    );
  });

  it.each<[string, "sheets" | "manifest", (string | number)[], unknown]>([
    ["an unknown field", "sheets", ["notes"], "x"],
    ["another format", "sheets", ["format"], 2],
    ["another size", "sheets", ["size"], 60],
    ["a missing look field", "sheets", ["looks", "peregrina", "fire"], undefined],
    ["a style without a wing", "sheets", ["wings", "styles", "glide"], undefined],
    ["an unknown pose", "sheets", ["frames", "peregrina/low/0", "jump"], [null]],
    ["a cut colour", "sheets", ["palettes", "peregrina"], "000000a04a4"],
    ["a palette over 256", "sheets", ["palettes", "peregrina"], "000000".repeat(257)],
    ["words in a dive", "sheets", ["dives", "rayo", "impact", "burst"], "a big star"],
    ["a cut hash", "manifest", ["files", "runners.webp", "sha256"], "abc"],
    ["a file more", "manifest", ["files", "extra.webp"], { sha256: "a", bytes: 1 }],
    ["a limit over the ADR's", "manifest", ["limitBytes"], RACE_ART_LIMIT_BYTES + 1],
    ["no license", "manifest", ["provenance", "license"], ""],
    ["points in another order", "sheets", ["points", "order", 2], "ballR"],
    ["a point that is no jet", "sheets", ["points", "order", 4], "nose"],
    ["another state", "manifest", ["state"], "maybe"],
  ])("refuses %s", (_, file, path, value) => {
    const pack = broken(file, path, value);
    const schema = file === "sheets" ? RaceArtSheets : RaceArtManifest;
    expect(schema.safeParse(pack[file]).success).toBe(false);
  });

  const colors = (n: number) =>
    Array.from({ length: n + 1 }, (_, i) => i.toString(16).padStart(6, "0")).join("");
  const frame = ["frames", "peregrina/low/0"];

  it.each<[string, "sheets" | "manifest", (string | number)[], unknown, RegExp]>([
    ["sizes that differ", "manifest", ["size"], 64, /size/],
    ["tiers that differ", "manifest", ["tiers"], [1], /tiers/],
    ["tiers that grow", "sheets", ["tiers"], [0.5, 1], /not from largest/],
    ["a jet without a name", "sheets", ["drawnWings", "shiden", "jets"], 2, /names 1 jets/],
    [
      "a look on a wing nobody draws",
      "sheets",
      ["looks", "peregrina", "wing"],
      "kite",
      /peregrina wing: "kite" does not/,
    ],
    [
      "a look that is not her body's",
      "sheets",
      ["bodies", "peregrina", "run"],
      "lope",
      /is drawn with shiden and lope/,
    ],
    ["a run that is not there", "sheets", ["runs"], {}, /peregrina run: "dagger" does not/],
    [
      "a dive that lands in another way",
      "sheets",
      ["dives", "rayo", "landing"],
      "point",
      /lands in "point"/,
    ],
    [
      "a look's fire that is not there",
      "sheets",
      ["looks", "peregrina", "fire"],
      "ice",
      /peregrina fire: "ice" does not/,
    ],
    [
      "a common body that is not there",
      "sheets",
      ["rivals", "shiden", "body"],
      "eagle",
      /rival shiden body: "eagle"/,
    ],
    ["a wing without a common body", "sheets", ["rivals"], {}, /common body for the wing of dive/],
    [
      "a look without colours",
      "sheets",
      ["palettes", "peregrina"],
      undefined,
      /palette: "peregrina" does not/,
    ],
    [
      "a face without colours",
      "sheets",
      ["palettes", "face/peregrina"],
      undefined,
      /"face.peregrina" does not/,
    ],
    ["a piece without colours", "sheets", ["palettes", "tree|0"], undefined, /"tree\|0" does not/],
    [
      "a body without a face",
      "sheets",
      ["faces", "peregrina"],
      undefined,
      /face: "peregrina" does not/,
    ],
    [
      "a face without a body",
      "sheets",
      ["faces", "eagle"],
      [0, 0, 8, 8],
      /body of a face: "eagle"/,
    ],
    [
      "scenery off the sheet",
      "sheets",
      ["scenery", "tree|0", "steps", 0, 1],
      60,
      /scenery tree\|0 0: outside/,
    ],
    [
      "a view with fewer drawings",
      "sheets",
      [...frame, "cL"],
      [[0, 0, 10, 12, 50, 120, 50, 60, 30, 120, 70, 120, 20, 60]],
      /drawings, . elsewhere/,
    ],
    [
      "a foot missing",
      "sheets",
      ["bodies", "peregrina", "feet"],
      [0.5],
      /feet are not the contacts/,
    ],
    ["a contact missing everywhere", "sheets", ["gait", "contacts"], 3, /cL is not 3 long/],
    ["an air missing everywhere", "sheets", ["gait", "airs"], 2, /aL is not 2 long/],
    ["an anchor far away", "sheets", [...frame, "low", 0, 4], 99999, /an anchor far/],
    ["an anchor far below", "sheets", [...frame, "low", 0, 5], 470, /an anchor far/],
    ["a tier by another name", "sheets", ["frames", "peregrina/low/length"], {}, /not a body/],
    ["an empty front", "sheets", ["frames", "peregrina/front/1"], {}, /front.1: no "cL"/],
    ["an empty under", "sheets", ["frames", "rival-mohawk/under/0"], {}, /under.0: no "take"/],
    ["a look without her finish", "sheets", [...frame, "finish"], undefined, /no "finish"/],
    [
      "a piece nobody has",
      "manifest",
      ["pieces", "eagle"],
      { state: "provisional", seal: "a".repeat(64) },
      /"eagle" is not in the sheets/,
    ],
    ["a look on nobody", "sheets", ["looks", "peregrina", "body"], "eagle", /"eagle" does not/],
    ["a fire that is not there", "sheets", ["makers", "koryu", "fire"], "ice", /"ice" does not/],
    ["a dive that is not there", "sheets", ["looks", "peregrina", "dive"], "zig", /"zig" does not/],
    [
      "a wing nobody draws",
      "sheets",
      ["wings", "frames", "kite"],
      "kite",
      /^wing of kite: "kite" does not/m,
    ],
    ["129 colours", "sheets", ["palettes", "peregrina"], colors(129), /has 129, over 128/],
    [
      "a maker without colours",
      "sheets",
      ["palettes", "rival-mohawk/altair"],
      undefined,
      /palette/,
    ],
    ["a maker with fewer indices", "sheets", ["palettes", "rival-mohawk/altair"], colors(1), /len/],
    [
      "a missing anchor",
      "sheets",
      [...frame, "low"],
      [[0, 0, 9, 9, 1, 1]],
      /1 anchors, expected 5/,
    ],
    ["a drawing off the right", "sheets", [...frame, "low", 0, 0], 55, /outside runners.webp/],
    ["a drawing off the bottom", "sheets", [...frame, "low", 0, 1], 21, /outside runners.webp/],
    ["a face off the sheet", "sheets", ["faces", "peregrina"], [60, 0, 8, 8], /outside scenery/],
    ["a missing drawing", "sheets", [...frame, "low"], [null], /missing drawing/],
    ["a missing pose", "sheets", [...frame, "stoop"], undefined, /no "stoop"/],
    ["a missing landing", "sheets", [...frame, "lunge"], undefined, /no "lunge"/],
    ["a missing view", "sheets", ["frames", "peregrina/mid/0"], undefined, /in view mid/],
    ["a size that is not a tier", "sheets", ["frames", "peregrina/low/7"], {}, /not a body/],
    ["a run cut short", "sheets", [...frame, "aL"], [null, null], /elsewhere|missing/],
    ["a piece without state", "manifest", ["pieces", "peregrina"], undefined, /piece/],
    ["approved by itself", "manifest", ["state"], "approved", /its pieces say otherwise/],
  ])("tells of %s", (_, file, path, value, message) => {
    const pack = broken(file, path, value);
    const found = raceArtProblems(
      RaceArtManifest.parse(pack.manifest),
      RaceArtSheets.parse(pack.sheets),
    );
    expect(found.join("\n")).toMatch(message);
  });

  it("tells of a look still provisional on an approved piece", () => {
    const { sheets, manifest } = good();
    sheets.looks.peregrina.provisional = true;
    manifest.pieces.peregrina = { ...manifest.pieces.peregrina, state: "approved" };
    const found = raceArtProblems(RaceArtManifest.parse(manifest), RaceArtSheets.parse(sheets));
    expect(found).toEqual(["look peregrina: provisional with an approved piece"]);
  });

  it("counts colours without the transparent index and the unused ones, each once", () => {
    expect(raceArtColors("000000a04a40ff00ffa04a40e08a66")).toBe(2);
    expect(raceArtColors(colors(128))).toBe(128);
  });
});
