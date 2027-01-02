import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * packages/sim must stay a pure function of its inputs. This test scans its sources and fails on
 * anything that would make a run depend on the machine, the clock, or a floating-point builtin
 * whose result may differ between engines. It is the executable form of CLAUDE.md "Arquitectura".
 */
const SIM_SRC = join(process.cwd(), "packages/sim/src");
const RNG_SRC = join(process.cwd(), "packages/rng/src");
const SCHEMA_SRC = join(process.cwd(), "packages/schema/src");
/** The presentation clock (ADR-0056, decision 4): the same instant gives the same picture. */
const CLOCK_SRC = join(process.cwd(), "packages/race-view/src/presentation-clock.ts");
/** The course, the places and the camera of the pixel view: they draw, so they may turn angles. */
const PIXEL_VIEW_SRC = [
  "race-camera.ts",
  "race-shots.ts",
  "track-mesh.ts",
  "race-draws.ts",
  "race-impacts.ts",
  "race-bolt.ts",
].map((f) => join(process.cwd(), "packages/race-view/src", f));

const FORBIDDEN: ReadonlyArray<{ re: RegExp; why: string }> = [
  { re: /\bMath\.random\b/, why: "randomness must come from rng.next*(stream)" },
  { re: /\bDate\b/, why: "no clock in the simulation" },
  {
    re: /\b(performance|setTimeout|setInterval|setImmediate|queueMicrotask|requestAnimationFrame|cancelAnimationFrame|requestIdleCallback)\b/,
    why: "no clock in the simulation",
  },
  {
    // the exact ones only: a list of the forbidden ones forgets some (log2, hypot, fround)
    re: /\bMath\.(?!(?:abs|ceil|clz32|floor|imul|max|min|round|sign|trunc)\b)\w/,
    why: "only the exact Math functions; use tables and integer products",
  },
  { re: /\bMath\b(?!\.)/, why: "Math only as Math.<name>, or this test cannot read it" },
  { re: /\*\*/, why: "no exponent operator; use integer products" },
  {
    re: /\b(?:from|import)\s+["'](?!\.{1,2}\/|@falconess\/(?:rng|schema)["']|zod["'])/,
    why: "sim imports only itself, @falconess/rng and @falconess/schema (and schema, zod)",
  },
  { re: /\bimport\s*\(/, why: "no dynamic imports in sim" },
  { re: /\bIntl\b|\.localeCompare\b|\.toLocale\w+/, why: "no order or text by machine language" },
  { re: /\bcrypto\b/, why: "randomness must come from rng.next*(stream)" },
  { re: /\b(globalThis|eval|WeakRef|FinalizationRegistry)\b/, why: "no way around this list" },
  { re: /^(export\s+)?(let|var)\s/, why: "no module state: a race would depend on the last one" },
  { re: /\bprocess\.\w+/, why: "no process access in sim" },
  { re: /\bwindow\b|\bdocument\b|\blocalStorage\b/, why: "no DOM in sim" },
  { re: /\bas unknown as\b/, why: "CLAUDE.md forbids `as unknown as`" },
  { re: /:\s*any\b|<any>|as any\b/, why: "CLAUDE.md forbids any" },
];

/** Read on the whole text: TypeScript takes these from comments, which the rules above skip. */
const DIRECTIVE = /@ts-(ignore|expect-error|nocheck)\b/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|mts)$/.test(name) && !/\.test\.ts$|\.bench\.ts$/.test(name)) out.push(p);
  }
  return out;
}

/** A string or a trailing comment, whichever starts first: a `//` inside quotes is not a comment. */
const STRING_OR_COMMENT = /(["'`])(?:\\.|(?!\1).)*\1|\/\/.*$/g;

/** The rules broken by one source text, each with its line. */
function scan(text: string, rules = FORBIDDEN): { line: number; why: string; code: string }[] {
  const found: { line: number; why: string; code: string }[] = [];
  text.split("\n").forEach((line, i) => {
    if (DIRECTIVE.test(line))
      found.push({ line: i + 1, why: "CLAUDE.md forbids ts-ignore", code: line.trim() });
  });
  // Blank out block comments but keep newlines so line numbers stay right.
  const source = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  source.split("\n").forEach((line, i) => {
    const code = line.replace(STRING_OR_COMMENT, (m) => (m.startsWith("//") ? "" : m));
    for (const { re, why } of rules)
      if (re.test(code)) found.push({ line: i + 1, why, code: line.trim() });
  });
  return found;
}

/** The files a source text imports by a relative path, without their extension. */
function relativeImports(text: string): string[] {
  return [...text.matchAll(/\b(?:from|import)\s+["'](\.[^"']*)\.js["']/g)].map((m) => m[1] ?? "");
}

/** A file and every file of its package it reaches by relative imports. */
function reached(file: string, seen: Set<string> = new Set()): string[] {
  if (seen.has(file)) return [];
  seen.add(file);
  for (const path of relativeImports(readFileSync(file, "utf8")))
    reached(join(dirname(file), `${path}.ts`), seen);
  return [...seen];
}

function violations(files: readonly string[], rules = FORBIDDEN): string[] {
  return files.flatMap((file) =>
    scan(readFileSync(file, "utf8"), rules).map(
      (v) => `${file}:${v.line}: ${v.why}\n    ${v.code}`,
    ),
  );
}

describe("purity guard", () => {
  it("packages/sim has no nondeterministic or framework code", () => {
    expect(violations(walk(SIM_SRC))).toEqual([]);
  });

  it("packages/rng has no nondeterministic code", () => {
    expect(violations(walk(RNG_SRC))).toEqual([]);
  });

  it("packages/schema, which the engine reads its data with, has no nondeterministic code", () => {
    expect(violations(walk(SCHEMA_SRC))).toEqual([]);
  });

  it("the presentation clock and what it imports read no clock, page or chance", () => {
    const files = reached(CLOCK_SRC);
    expect(files.map((f) => f.slice(f.lastIndexOf("/") + 1))).toContain("flight-view.ts");
    expect(violations(files)).toEqual([]);
  });

  it("the course, the camera and the runners of the pixel view read no clock, page or chance", () => {
    const files = [...new Set(PIXEL_VIEW_SRC.flatMap((f) => reached(f)))];
    const names = files.map((f) => f.slice(f.lastIndexOf("/") + 1));
    expect(names).toContain("track-path.ts");
    expect(names).toContain("race-stage.ts");
    expect(names).toContain("race-gait.ts");
    // sines and roots, whose last bit may differ between engines, cannot reach a result from here
    const drawing = FORBIDDEN.filter(({ why }) => !/exact Math|exponent/.test(why));
    expect(drawing.length).toBe(FORBIDDEN.length - 2);
    expect(violations(files, drawing)).toEqual([]);
  });

  it("packages/sim declares no third-party dependencies", () => {
    const pkg = JSON.parse(
      readFileSync(join(process.cwd(), "packages/sim/package.json"), "utf8"),
    ) as {
      dependencies?: Record<string, string>;
    };
    const deps = Object.keys(pkg.dependencies ?? {});
    expect(deps.filter((d) => !d.startsWith("@falconess/"))).toEqual([]);
  });
});

/**
 * What the guard has to see. The audit of 2026-12-22 found that a blacklist lets these through:
 * every line below broke a rule of CLAUDE.md «Arquitectura» and the test stayed green.
 */
describe("purity guard sees", () => {
  const CASES: ReadonlyArray<[string, string]> = [
    ["a Math function outside the exact ones", "const a = Math.log2(x);"],
    ["Math.hypot, whose last bit depends on the engine", "const a = Math.hypot(x, y);"],
    ["Math by index", 'const a = Math["pow"](x, 2);'],
    ["Math taken apart", "const { pow } = Math;"],
    ["an order that depends on the machine's language", "ids.sort((a, b) => a.localeCompare(b));"],
    ["a text that depends on the machine's language", "const a = n.toLocaleString();"],
    ["Intl", "const f = new Intl.NumberFormat();"],
    ["a random source outside the rng", "crypto.getRandomValues(buf);"],
    ["a timer", "setTimeout(run, 0);"],
    ["the page's animation frame", "requestAnimationFrame(draw);"],
    ["an animation frame taken back", "cancelAnimationFrame(id);"],
    ["the page's idle time", "requestIdleCallback(run);"],
    ["a timer of Node", "setImmediate(run);"],
    ["a package imported for its effects", 'import "zod-other";'],
    ["any clock of the page", "const a = performance.timeOrigin;"],
    ["a Node module by its old name", 'import fs from "fs";'],
    ["code after a URL in a string", 'const u = "https://x"; const a = Math.random();'],
    ["the machine's clock", "const t = Date.now();"],
    ["globalThis", "const g = globalThis;"],
    ["state kept between races", "let lastRace = 0;"],
    ["an exported counter", "export let races = 0;"],
    ["a dynamic import by name", "const m = await import(name);"],
    ["a package outside the engine", 'import { z } from "zod-other";'],
    ["a ts-ignore in a comment", "// @ts-ignore\nconst x = 1;"],
    ["a ts-expect-error in a block comment", "/* @ts-expect-error */ const x = 1;"],
    ["a ts-nocheck", "// @ts-nocheck"],
  ];
  for (const [what, code] of CASES)
    it(what, () => {
      expect(scan(code), code).not.toEqual([]);
    });

  it("a file imported by name, passed on, or only for its effects", () => {
    const text = 'import { a } from "./a.js";\nexport * from "./b.js";\nimport "../c.js";';
    expect(relativeImports(text)).toEqual(["./a", "./b", "../c"]);
  });

  it("lets the exact Math functions, the rng and comments through", () => {
    for (const ok of [
      "const a = Math.floor(x) + Math.min(a, b) + Math.max(a, b) + Math.abs(c);",
      'import { Rng } from "@falconess/rng";',
      'import { z } from "zod";',
      'import { at } from "./state.js";',
      'import "./state.js";',
      "// Math.log2 would drift between engines",
      "  let local = 0;",
    ])
      expect(scan(ok), ok).toEqual([]);
  });
});
