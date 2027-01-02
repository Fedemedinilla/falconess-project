import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { RaceArtManifest } from "@falconess/schema";
import { build, type Plugin } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carriesPackage, mayShip, readPackage } from "../src/race/art/testing/package";
import { withoutNetwork } from "./pixi-plugin";
import { ART_MODE, raceArt } from "./race-art-plugin";

/**
 * The pages of the game-master build (the PvP tool, `src/gm/pvp/`, owner 2026-12-26; the frame
 * meter, `src/gm/fps/`, 2026-12-31; the full-screen race, `src/gm/carrera/` and the view it shows,
 * `src/race/full/` and its Pixi track, `src/race/pixel/`, until the game uses them) add nothing to the game: with every
 * file of them broken the single page still builds, and gives the same files byte by byte. The
 * site's build brings the race too, with its art still provisional, but only in the trial that its
 * button opens (ADR-0057, «El botón de prueba»): nothing the game starts with carries any of it.
 * The game-master build does carry them, and breaks with either, so the plugin that breaks them works.
 */
const root = fileURLToPath(new URL("..", import.meta.url));

/** The folders of the pages, and an id only the code of each one writes. */
const PAGES = [
  ["/src/gm/pvp/", "pvp-importar"],
  ["/src/gm/fps/", "fps-medir"],
  ["/src/gm/carrera/", "pista-simple"],
  ["/src/race/full/", "saltar-suelto"],
  ["/src/race/pixel/", "uSheet"],
] as const;

const breakPages = (...folders: string[]): Plugin => ({
  name: "break-the-game-master-pages",
  enforce: "pre",
  load(id) {
    if (folders.some((f) => id.includes(f))) throw new Error(`the build reads ${id}`);
  },
});

async function built(mode: string, plugins: Plugin[] = []) {
  const out = await build({ root, mode, plugins, logLevel: "silent", build: { write: false } });
  return (Array.isArray(out) ? out : [out]).flatMap((r) => ("output" in r ? r.output : []));
}
type Built = Awaited<ReturnType<typeof built>>;

const asMap = (output: Built) =>
  new Map(
    output.map((f): [string, string] => [
      f.fileName,
      f.type === "chunk" ? f.code : Buffer.from(f.source).toString("base64"),
    ]),
  );
const files = async (mode: string, plugins: Plugin[] = []) => asMap(await built(mode, plugins));

/** The scripts that come down with these: they and what they import; with `later`, what they may ask for too. */
function comesWith(output: Built, names: readonly string[], later = false): Set<string> {
  const all = new Set<string>();
  const add = (name: string) => {
    if (all.has(name)) return;
    all.add(name);
    const f = output.find((o) => o.fileName === name);
    if (f?.type !== "chunk") return;
    f.imports.forEach(add);
    if (later) f.dynamicImports.forEach(add);
  };
  names.forEach(add);
  return all;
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
  it("the single page never reads the pages of the game master", async () => {
    const [now, without] = await Promise.all([
      files("artifact"),
      files("artifact", [breakPages(...PAGES.map(([f]) => f))]),
    ]);
    expect(now.size).toBeGreaterThan(0);
    expect([...now.keys()].sort()).toEqual([...without.keys()].sort());
    // by name: a changed file is not printed whole
    const changed = [...now].filter(([name, code]) => without.get(name) !== code);
    expect(changed.map(([name]) => name)).toEqual([]);
    expect(carried(now)).toEqual([]);
    expect(heldArt(now)).toEqual([]);
    expect([...now.values()].some((c) => c.includes("PixiJS"))).toBe(false);
  }, 60_000);

  it("the site brings the new race and its art only in the trial its button opens", async () => {
    // it never reads the tools of the game master, and the trial is where the race comes from
    const [output] = await Promise.all([
      built("production", [breakPages("/src/gm/pvp/", "/src/gm/fps/")]),
      expect(files("production", [breakPages("/src/gm/carrera/trial.tsx")])).rejects.toThrow(
        "the build reads",
      ),
    ]);
    const now = asMap(output);
    const scripts = output.filter((f) => f.type === "chunk");
    const entry = scripts.filter((f) => f.isEntry);
    expect(entry).toHaveLength(1);
    // the page also names what it wants early: none of the trial
    const page = atob(now.get("index.html") ?? "");
    const named = [...now.keys()].filter((name) => name !== "index.html" && page.includes(name));
    const first = comesWith(output, [...entry.map((f) => f.fileName), ...named]);
    const start = new Map([...now].filter(([name]) => first.has(name)));
    expect(carried(start)).toEqual([]);
    expect([...start.values()].some((c) => c.includes("PixiJS"))).toBe(false);

    const trial = scripts.find((f) => f.facadeModuleId?.endsWith("/src/gm/carrera/trial.tsx"));
    if (!trial) throw new Error("no trial");
    expect(scripts.filter((f) => f.dynamicImports.includes(trial.fileName))).toEqual(entry);
    // all the art there is comes down with the trial
    expect(heldArt(now).length).toBeGreaterThan(0);
    const late = [...comesWith(output, [trial.fileName])];
    expect(late).toEqual(expect.arrayContaining(heldArt(now)));
    // and without the trial the game never gets to it, now or later, by another screen either
    const others = output.filter((f) => f !== trial);
    const game = comesWith(others, [...first], true);
    expect(
      heldArt(new Map([...now].filter(([name]) => game.has(name) && name !== trial.fileName))),
    ).toEqual([]);
  }, 60_000);

  it("the game-master build does carry them", async () => {
    const gm = await files("gm");
    expect(carried(gm)).toEqual(PAGES.map(([folder]) => folder));
    expect(heldArt(gm)).toEqual([]);
    // the frame meter asks for the version of its page; Pixi's own loaders cannot ask for anything
    const code = [...gm].flatMap(([name, c]) => (name.endsWith(".js") ? [c] : [])).join("\n");
    expect(code).toContain("PixiJS");
    expect(code.match(/\bfetch\s*\([^)]*/g)).toEqual(["fetch(`./version.txt`"]);
    expect(code).not.toMatch(/new\s+Worker\s*\(|XMLHttpRequest|importScripts\s*\(/);
    for (const [folder] of PAGES)
      await expect(files("gm", [breakPages(folder)])).rejects.toThrow("the build reads");
  }, 60_000);
});

/** ADR-0057 §6: the art gets into a page by one door. */
describe("the private page with the race art", () => {
  it("carries it, in one file", async () => {
    const page = await files(ART_MODE);
    expect([...page.keys()]).toEqual(["index.html"]);
    expect(carriesPackage(atob(page.get("index.html") ?? ""))).toBe(true);
  }, 60_000);

  it("is the only whole page with it, and no workflow nor script builds it", () => {
    for (const mode of ["gm", "artifact"]) {
      const load = raceArt(mode).load as (id: string) => string | null;
      expect(load("\0virtual:race-art")).toBe("export default null;");
    }
    const builds = [
      `${root}/package.json`,
      ...globSync("../../.github/workflows/*.yml", { cwd: root }).map((f) => `${root}/${f}`),
    ];
    expect(builds.length).toBeGreaterThan(3);
    const word = new RegExp(`(?:mode[ =]+|out/)${ART_MODE}\\b`);
    expect(builds.filter((f) => word.test(readFileSync(f, "utf8")))).toEqual([]);
  });
});

/** ADR-0056: the page loads nothing, so nothing of Pixi that loads is used. */
describe("Pixi", () => {
  const read = (path: string) => readFileSync(`${root}/${path}`, "utf8");

  it("is the version the patch is for, exactly", () => {
    expect(JSON.parse(read("package.json")).dependencies["pixi.js"]).toBe("8.24.0");
    const patch = read("../../patches/pixi.js@8.24.0.patch");
    for (const ext of ["js", "mjs"]) expect(patch).toContain(`GlUniformGroupSystem.${ext}`);
  });

  it("loses every way to the network in its own files", () => {
    const files = globSync("node_modules/pixi.js/lib/**/*.mjs", { cwd: root });
    const loads = /\bfetch\s*\(|new\s+Worker\s*\(|XMLHttpRequest\s*\(|importScripts\s*\(/;
    const before = files.filter((f) => loads.test(read(f)));
    expect(before.length).toBeGreaterThan(5);
    expect(before.filter((f) => loads.test(withoutNetwork(read(f))))).toEqual([]);
  });

  it("is only drawn with: no loader, no application, no clock of its own", () => {
    const users = globSync("src/**/*.{ts,tsx}", { cwd: root }).filter((f) =>
      /from "pixi\.js|import "pixi\.js/.test(read(f)),
    );
    expect(users.map((f) => f.replaceAll("\\", "/")).sort()).toEqual([
      "src/race/pixel/gpu.ts",
      "src/race/pixel/scene.ts",
      "src/race/pixel/sheet.ts",
    ]);
    for (const f of users)
      expect(read(f)).not.toMatch(
        /\b(?:Assets|Application|Loader|autoDetectRenderer|Ticker\.(?:shared|system\.(?:add|start)))\b/,
      );
  });
});
