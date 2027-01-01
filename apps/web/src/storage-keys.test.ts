import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SEEN_KEY } from "./game/storage";

/**
 * The browser keys the web app stores under (rules item 80): a renamed key loses what players
 * kept (their run, the scenes they saw, their settings), so every key string is pinned here. A
 * new key goes in on purpose, with the snapshot.
 */
const SRC = dirname(fileURLToPath(import.meta.url));
const KEY = /"falconess\.(juego|pruebas)\.[a-z-]+"|"falconess\.lang"/g;
/**
 * A key built at run time, which the snapshot cannot see: a template literal, or a quoted prefix
 * ending at its dot that something is added to (`"falconess.juego." + name`).
 */
const BUILT = /`falconess\.(juego|pruebas|lang)|["']falconess\.((juego|pruebas)\.)?["']/;

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return sources(p);
    return /\.tsx?$/.test(e.name) && !e.name.endsWith(".test.ts") ? [p] : [];
  });
}

const files = sources(SRC).map((p) => ({ path: relative(SRC, p), text: readFileSync(p, "utf8") }));

describe("the browser's storage keys", () => {
  it("are these strings, each written once", () => {
    const keys = files.flatMap((f) => [...f.text.matchAll(KEY)].map((m) => m[0].slice(1, -1)));
    keys.sort();
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toMatchInlineSnapshot(`
      [
        "falconess.juego.ajustes",
        "falconess.juego.cajas",
        "falconess.juego.cajas-nuevas",
        "falconess.juego.camara",
        "falconess.juego.chat",
        "falconess.juego.creadas",
        "falconess.juego.cuenta",
        "falconess.juego.energia",
        "falconess.juego.guia",
        "falconess.juego.herencia",
        "falconess.juego.historia",
        "falconess.juego.ilegible",
        "falconess.juego.musica",
        "falconess.juego.ritmo",
        "falconess.juego.semana",
        "falconess.juego.sonido",
        "falconess.juego.temporadas",
        "falconess.juego.velocidad",
        "falconess.lang",
        "falconess.pruebas.explicaciones",
        "falconess.pruebas.partida",
        "falconess.pruebas.sonda",
        "falconess.pruebas.tema",
        "falconess.pruebas.vista",
      ]
    `);
  });
  it("are each what a player kept, read with a copy of what cannot be read, or a setting", () => {
    // what a player kept, and the module that reads it: a value it cannot read is copied apart
    // (`keepUnreadable`, game/storage.ts) before a write replaces it (unreadable.test.ts)
    const kept: Record<string, string> = {
      "falconess.juego.cajas": "game/boxes.ts",
      "falconess.juego.cajas-nuevas": "game/boxes.ts",
      "falconess.juego.chat": "mobile/storyModel.ts",
      "falconess.juego.creadas": "gm/pvp/store.ts",
      "falconess.juego.cuenta": "game/account.ts",
      "falconess.juego.energia": "game/energy.ts",
      "falconess.juego.herencia": "mobile/flow/inspirations.ts",
      "falconess.juego.historia": "mobile/storyModel.ts",
      "falconess.juego.semana": "mobile/flow/decidedWeek.ts",
      "falconess.juego.temporadas": "game/history.ts",
      "falconess.pruebas.partida": "game/controller.ts",
    };
    // a setting or a mark the game can lose (its default comes back), the copy itself and the probe
    const other = [
      "falconess.juego.ajustes",
      "falconess.juego.camara",
      "falconess.juego.guia",
      "falconess.juego.ilegible",
      "falconess.juego.musica",
      "falconess.juego.ritmo",
      "falconess.juego.sonido",
      "falconess.juego.velocidad",
      "falconess.lang",
      "falconess.pruebas.explicaciones",
      "falconess.pruebas.sonda",
      "falconess.pruebas.tema",
      "falconess.pruebas.vista",
    ];
    const keys = files.flatMap((f) => [...f.text.matchAll(KEY)].map((m) => m[0].slice(1, -1)));
    expect([...Object.keys(kept), ...other].sort()).toEqual([...keys].sort());
    for (const [key, module] of Object.entries(kept)) {
      const reader = files.find((f) => f.path === join(...module.split("/")));
      expect(reader?.text, `${key}: ${module}`).toContain("keepUnreadable(");
    }
  });
  it("are never built at run time", () => {
    const built = files.filter((f) => BUILT.test(f.text));
    expect(built.map((f) => f.path)).toEqual([]);
  });
  it("are reached only through game/storage.ts, which sets the game-master build's apart", () => {
    // any mention in the code: a comment may name them
    const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, "");
    const direct = files.filter((f) => /\b(local|session)Storage\b/.test(code(f.text)));
    expect(direct.map((f) => f.path)).toEqual([join("game", "storage.ts")]);
  });
  it("the scan catches each way of building one, and not a text key", () => {
    // a template's `${` written apart, so the samples stay plain strings
    const $ = "$";
    for (const line of [
      `const k = \`falconess.juego.${$}{name}\`;`,
      'const k = "falconess.juego." + name;',
      "const k = 'falconess.pruebas.' + name;",
      'const k = "falconess." + area + "." + name;',
    ])
      expect(BUILT.test(line), line).toBe(true);
    for (const line of [
      'const k = "falconess.juego.ritmo";',
      `gameText(\`falconess.${$}{state.falconessId}\`);`,
      'ui("falconess.peregrina");',
    ])
      expect(BUILT.test(line), line).toBe(false);
  });
  it("keep the scenes seen apart from the controller's read step (two SEEN_KEYs today)", () => {
    const story = files.find((f) => f.path === join("mobile", "storyModel.ts"));
    const scenes = story?.text.match(/const (?:SEEN_KEY|STORY_KEY) = "([^"]+)"/)?.[1];
    expect(scenes).toBe("falconess.juego.historia");
    expect(scenes).not.toBe(SEEN_KEY);
  });
});
