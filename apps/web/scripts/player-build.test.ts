import { fileURLToPath } from "node:url";
import { RaceArtManifest } from "@falconess/schema";
import { build, type Plugin } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carriesPackage, mayShip, readPackage } from "../src/race/art/testing/package";

/**
 * The pages of the game-master build (the PvP tool, `src/gm/pvp/`, owner 2026-12-26; the frame
 * meter, `src/gm/fps/`, 2026-12-31; the full-screen race, `src/gm/carrera/` and the view it shows,
 * `src/race/full/`, until the game uses it) add nothing to the players' builds: with every file of them
 * broken they still build, and give the same files byte by byte. The game-master build does carry
 * them, and breaks with either, so the plugin that breaks them works.
 * None of the three carries the race art while it is provisional (ADR-0057 §6).
 */
const root = fileURLToPath(new URL("..", import.meta.url));

/** The folders of the pages, and an id only the code of each one writes. */
const PAGES = [
  ["/src/gm/pvp/", "pvp-importar"],
  ["/src/gm/fps/", "fps-medir"],
  ["/src/gm/carrera/", "pista-simple"],
  ["/src/race/full/", "saltar-suelto"],
] as const;

const breakPages = (...folders: string[]): Plugin => ({
  name: "break-the-game-master-pages",
  enforce: "pre",
  load(id) {
    if (folders.some((f) => id.includes(f))) throw new Error(`the build reads ${id}`);
  },
});

async function files(mode: string, plugins: Plugin[] = []): Promise<Map<string, string>> {
  const out = await build({ root, mode, plugins, logLevel: "silent", build: { write: false } });
  const map = new Map<string, string>();
  for (const r of Array.isArray(out) ? out : [out])
    if ("output" in r)
      for (const f of r.output)
        map.set(f.fileName, f.type === "chunk" ? f.code : Buffer.from(f.source).toString("base64"));
  return map;
}

/** The pages these files carry (`files` gives a page in base64). */
const carried = (m: Map<string, string>) =>
  PAGES.filter(([, id]) =>
    [...m].some(([name, c]) => (name.endsWith(".html") ? atob(c) : c).includes(id)),
  ).map(([folder]) => folder);

const artAllowed = mayShip(RaceArtManifest.parse(readPackage("manifest.json")).state);
/** The built files with race art that may not be published yet; `files` gives a page in base64. */
const heldArt = (m: Map<string, string>) =>
  [...m]
    .map(([name, code]) => [name, name.endsWith(".html") ? atob(code) : code] as const)
    .filter(([, code]) => !artAllowed && carriesPackage(code))
    .map(([name]) => name);

// Vitest says "test", and React would build its development version
const env = process.env.NODE_ENV;
beforeAll(() => {
  process.env.NODE_ENV = "production";
});
afterAll(() => {
  process.env.NODE_ENV = env;
});

describe("the players' build", () => {
  it.each(["production", "artifact"])(
    "%s: never reads the pages of the game master",
    async (mode) => {
      const [now, without] = await Promise.all([
        files(mode),
        files(mode, [breakPages(...PAGES.map(([f]) => f))]),
      ]);
      expect(now.size).toBeGreaterThan(0);
      expect([...now.keys()].sort()).toEqual([...without.keys()].sort());
      // by name: a changed file is not printed whole
      const changed = [...now].filter(([name, code]) => without.get(name) !== code);
      expect(changed.map(([name]) => name)).toEqual([]);
      expect(carried(now)).toEqual([]);
      expect(heldArt(now)).toEqual([]);
    },
    60_000,
  );

  it("the game-master build does carry them", async () => {
    const gm = await files("gm");
    expect(carried(gm)).toEqual(PAGES.map(([folder]) => folder));
    expect(heldArt(gm)).toEqual([]);
    for (const [folder] of PAGES)
      await expect(files("gm", [breakPages(folder)])).rejects.toThrow("the build reads");
  }, 60_000);
});
