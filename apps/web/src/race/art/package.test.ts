import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildField } from "@falconess/race-view";
import {
  RACE_ART_LIMIT_BYTES,
  RaceArtManifest,
  RaceArtSheets,
  type RaceArtView,
  raceArtProblems,
} from "@falconess/schema";
import { CURRENT_RULESET, freezeEntry, generateField, neutralFixtureEntry } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { simContext } from "../../content/load";
import { runnerLook } from "./look";
import {
  ART,
  appSources,
  carriesPackage,
  fileProblems,
  filesOf,
  losslessSize,
  mayShip,
  PACKAGE,
  packageCopies,
  packageFilesNamed,
  readPackage,
  shown,
  WEB,
} from "./testing/package";

const manifest = RaceArtManifest.parse(readPackage("manifest.json"));
const sheets = RaceArtSheets.parse(readPackage("sheets.json"));
const files = new Map(
  filesOf(PACKAGE).map((f): [string, Uint8Array] => [f.slice(PACKAGE.length + 1), readFileSync(f)]),
);
const ctx = simContext(CURRENT_RULESET.version);

/**
 * Over the 63 colours of ADR-0057 since the package first came in. The owner has not chosen yet
 * between fewer colours and another limit. Only while the package is provisional: an approved one
 * may not have any, and a new number fails here.
 */
const PENDING = [
  "colors: peregrina has 124, over 63",
  "colors: caracara has 119, over 63",
  "colors: cernicala has 103, over 63",
];

describe("the files of the package", () => {
  it("are the ones of the manifest, under the limit", () => {
    expect(fileProblems(files)).toEqual([]);
  });

  it("are the only art of the race", () => {
    const loose = filesOf(ART).filter((f) => !f.startsWith(`${PACKAGE}/`) && !f.endsWith(".ts"));
    expect(loose.map(shown)).toEqual([]);
  });

  const change = (name: string, bytes: Uint8Array | null) => {
    const copy = new Map(files);
    if (bytes === null) copy.delete(name);
    else copy.set(name, bytes);
    return fileProblems(copy).join("\n");
  };
  it("the check sees one byte, a missing file, one without manifest and the weight", () => {
    const one = Uint8Array.from(files.get("runners.webp") ?? []);
    one[5000] = (one[5000] ?? 0) ^ 1;
    expect(change("runners.webp", one)).toBe("runners.webp: not the file of the manifest");
    expect(change("scenery.webp", null)).toBe("scenery.webp: missing");
    expect(change("manifest.json", null)).toBe("manifest.json: missing");
    expect(change("more.webp", one)).toMatch(/more.webp: not in the manifest\nthe package weighs/);
    expect(change("more.webp", new Uint8Array(RACE_ART_LIMIT_BYTES))).toMatch(/over 1200000/);
    expect(losslessSize(new TextEncoder().encode("RIFF....WEBPVP8 not lossless...."))).toBeNull();
  });
});

describe("what the package says", () => {
  it("holds together, but for what waits for the owner", () => {
    const found = raceArtProblems(manifest, sheets);
    expect(found).toEqual(manifest.state === "provisional" ? PENDING : []);
  });

  it("names Falconess, frames and makers of the game, and every maker has its colours", () => {
    const { content } = ctx;
    const strange = [
      ...Object.keys(sheets.looks).filter((id) => !content.falconess.has(id)),
      ...Object.keys(sheets.wings.frames).filter((id) => !content.frames.has(id)),
    ];
    expect(strange).toEqual([]);
    expect(Object.keys(sheets.makers).sort()).toEqual([...content.manufacturers.keys()].sort());
  });
});

/**
 * The sizes each body brings in each view: what the Demo was agreed with, `data/packages/demo.json`
 * in the factory. A size less makes the view stretch another one without telling anybody.
 */
const HERS = { low: [0, 1, 2], mid: [0, 1, 2], under: [0, 1], intro: [1, 2] };
const RIVALS = { low: [0, 1, 2, 3], mid: [1, 2, 3], under: [1, 2], intro: [4] };
/** They do not race in the Demo: they are here to tell them apart. */
const GUESTS = { low: [0, 1], mid: [1] };
const SIZES: Record<string, Partial<Record<RaceArtView, number[]>>> = {
  peregrina: HERS,
  caracara: GUESTS,
  cernicala: GUESTS,
  "rival-mohawk": RIVALS,
  "rival-round": RIVALS,
  "rival-goggle": RIVALS,
  "rival-beak": RIVALS,
};

describe("the two races of the Demo", () => {
  it("every body brings its sizes in every view, and she her bursts and finish from above", () => {
    const want = Object.entries(SIZES).flatMap(([body, views]) =>
      Object.entries(views).flatMap(([view, tiers]) => tiers.map((t) => `${body}/${view}/${t}`)),
    );
    expect(Object.keys(sheets.frames).sort()).toEqual(want.sort());
    for (const t of HERS.mid)
      expect(Object.keys(sheets.frames[`peregrina/mid/${t}`] ?? {})).toEqual(
        expect.arrayContaining(["dashLow", "dashWide", "finish"]),
      );
  });

  // the recipe of packages/race-view/src/presentation-clock.test.ts
  it.each([
    [7100, 12],
    [19028, 12],
  ])("demo-sprint-%i: its eight runners have drawings", (n, turn) => {
    const { content } = ctx;
    const her = content.getFalconess("peregrina");
    const unique = [...content.skills.values()].find(
      (s) => s.uniqueTo === her.id && s.inheritOf === undefined,
    );
    const entries = buildField(
      { generateField, freezeEntry, neutralFixtureEntry },
      ctx,
      content.getCourse("sprint"),
      `demo-sprint-${n}`,
      {
        kind: "player",
        falconessId: her.id,
        frameId: "shiden",
        parts: [],
        skills: [unique?.id ?? "", ...(her.repertoire?.whites ?? []).slice(0, 3)],
        stats: Math.round((75 + 9 * turn) * 1.1),
        turn,
        position: her.preferredPosition,
      },
    );
    expect(entries).toHaveLength(8);
    for (const e of entries) {
      const frame = content.frames.get(e.frameId);
      if (!frame) throw new Error(e.frameId);
      const look = runnerLook(sheets, { falconessId: e.falconessId, frame });
      const views = Object.keys(sheets.frames)
        .filter((k) => k.startsWith(`${look.body}/`))
        .map((k) => k.split("/")[1]);
      expect([...new Set(views)].sort(), e.runnerId).toEqual(["intro", "low", "mid", "under"]);
      expect(look.standIns, e.runnerId).not.toContain("body");
      if (e.falconessId === "peregrina") expect(look.standIns).toEqual([]);
    }
  });
});

describe("provisional art stays out of the pages", () => {
  const pack = filesOf(PACKAGE);

  it("no module of the app imports it, and no copy is published", () => {
    const sources = appSources();
    expect(sources.length).toBeGreaterThan(100);
    const carriers = sources.filter(
      (f) => packageFilesNamed(f, readFileSync(f, "utf8"), pack).length > 0,
    );
    const others = filesOf(join(WEB, "src")).filter((f) => !f.startsWith(`${PACKAGE}/`));
    const copies = packageCopies([...filesOf(join(WEB, "public")), ...others]);
    const found = [...carriers, ...copies].map(shown);
    if (!mayShip(manifest.state)) expect(found).toEqual([]);
  });

  it("a copy counts whatever its name, and helpers in other folders are sources too", () => {
    const dir = mkdtempSync(join(tmpdir(), "race-art-"));
    try {
      copyFileSync(join(PACKAGE, "runners.webp"), join(dir, "corredoras.webp"));
      writeFileSync(join(dir, "runners.webp"), "another drawing");
      expect(packageCopies(filesOf(dir))).toEqual([join(dir, "corredoras.webp")]);
    } finally {
      rmSync(dir, { recursive: true });
    }
    expect(appSources().some((f) => f.includes("/mobile/flow/testing/"))).toBe(true);
    expect(appSources().some((f) => f.includes("/race/art/testing/"))).toBe(false);
  });

  it.each(["frames", "scenery", "palettes"] as const)(
    "a built file with only %s carries the package",
    (section) => {
      expect(carriesPackage(`const x=${JSON.stringify(sheets[section])};`)).toBe(true);
      expect(carriesPackage("const x={frames:{},scenery:{wreck:1}};")).toBe(false);
    },
  );

  const at = join(WEB, "src/race/art/view.ts");
  it.each([
    ['import runners from "./demo/runners.webp";', 1],
    ['import runners from "./demo/runners.webp?url";', 1],
    ["import sheets from './demo/sheets.json' with { type: 'json' };", 1],
    ['export { default } from "../art/demo/manifest.json";', 1],
    ['const s = await import("./demo/scenery.webp");', 1],
    ['const s = new URL("./demo/scenery.webp", import.meta.url);', 1],
    ['import.meta.glob("./demo/*.webp", { eager: true });', 2],
    ['import.meta.glob("/src/race/**/*.{webp,json}");', 4],
    [".sky { background: url(./demo/scenery.webp); }", 1],
    ['import { runnerLook } from "./look";', 0],
    ['import peregrina from "../../mobile/art/peregrina.webp";', 0],
  ])("the check reads %s", (source, n) => {
    expect(packageFilesNamed(at, source, pack)).toHaveLength(n);
  });
});
