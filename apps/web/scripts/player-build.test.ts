import { fileURLToPath } from "node:url";
import { RaceArtManifest } from "@falconess/schema";
import { build, type Plugin } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carriesPackage, mayShip, readPackage } from "../src/race/art/testing/package";

/**
 * The PvP tool of the game-master build (`src/gm/pvp/`, owner 2026-12-26) adds nothing to the
 * players' builds: with every file of it broken they still build, and give the same files byte by
 * byte. The game-master build does carry it, and breaks with it, so the plugin that breaks it works.
 * None of the three carries the race art while it is provisional (ADR-0057 §6).
 */
const root = fileURLToPath(new URL("..", import.meta.url));

const breakTool: Plugin = {
  name: "break-the-pvp-tool",
  enforce: "pre",
  load(id) {
    if (id.includes("/src/gm/pvp/")) throw new Error(`the build reads ${id}`);
  },
};

async function files(mode: string, plugins: Plugin[] = []): Promise<Map<string, string>> {
  const out = await build({ root, mode, plugins, logLevel: "silent", build: { write: false } });
  const map = new Map<string, string>();
  for (const r of Array.isArray(out) ? out : [out])
    if ("output" in r)
      for (const f of r.output)
        map.set(f.fileName, f.type === "chunk" ? f.code : Buffer.from(f.source).toString("base64"));
  return map;
}

/** An id only the tool's code writes. */
const has = (m: Map<string, string>) => [...m.values()].some((c) => c.includes("pvp-importar"));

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
    "%s: never reads the PvP tool",
    async (mode) => {
      const [now, without] = await Promise.all([files(mode), files(mode, [breakTool])]);
      expect(now.size).toBeGreaterThan(0);
      expect([...now.keys()].sort()).toEqual([...without.keys()].sort());
      // by name: a changed file is not printed whole
      const changed = [...now].filter(([name, code]) => without.get(name) !== code);
      expect(changed.map(([name]) => name)).toEqual([]);
      expect(has(now)).toBe(false);
      expect(heldArt(now)).toEqual([]);
    },
    60_000,
  );

  it("the game-master build does carry it", async () => {
    const gm = await files("gm");
    expect(has(gm)).toBe(true);
    expect(heldArt(gm)).toEqual([]);
    await expect(files("gm", [breakTool])).rejects.toThrow("the build reads");
  }, 60_000);
});
