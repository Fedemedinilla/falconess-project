import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));

/**
 * The start's pick, sheet and back (owner 2026-12-05: «demasiado tosca, se traba») move the big
 * splashes: a transition of a width, a margin, a clip or a filter paints them again on every
 * frame, which a phone cannot keep up with (a trace at CPU ×4 gave 2.3 s of raster in 12
 * transitions, 0.13 s with the deck). Only the compositor's properties move here; the plates'
 * blur is the exception, on plates of their own (`will-change: transform, filter`).
 */
const COMPOSITED = new Set(["opacity", "transform", "translate", "visibility"]);

/** Each rule's selector and the properties its transitions name. */
function transitions(css: string): { selector: string; property: string }[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out: { selector: string; property: string }[] = [];
  for (const rule of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (rule[1] ?? "").trim().replace(/\s+/g, " ");
    for (const decl of (rule[2] ?? "").matchAll(/transition(-property)?\s*:\s*([^;]+);/g)) {
      // the values, split on the commas outside parentheses
      let depth = 0;
      let part = "";
      const parts: string[] = [];
      for (const ch of decl[2] ?? "") {
        if (ch === "(") depth++;
        if (ch === ")") depth--;
        if (ch === "," && depth === 0) {
          parts.push(part);
          part = "";
        } else part += ch;
      }
      parts.push(part);
      for (const p of parts) out.push({ selector, property: p.trim().split(/\s+/)[0] ?? "" });
    }
  }
  return out;
}

describe("the start's pick screen moves only what the compositor moves", () => {
  it("keeps a slice's name on a layer of its own, over her art's layer (Safari)", () => {
    const css = readFileSync(join(HERE, "Pick.module.css"), "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    const art = /\.artBox\s*\{[^}]*will-change:\s*translate/.test(css);
    const name = /\.sliceN\s*\{[^}]*will-change:\s*transform/.test(css);
    expect({ art, name }).toEqual({ art: true, name: true });
  });

  it("reads the transitions of a rule", () => {
    expect(
      transitions(
        ".a { transition: opacity 1s ease, translate var(--d) cubic-bezier(0, 0, 1, 1); }",
      ),
    ).toEqual([
      { selector: ".a", property: "opacity" },
      { selector: ".a", property: "translate" },
    ]);
  });

  it("animates no width, margin, clip, position or filter (the plates' blur aside)", () => {
    const css = readFileSync(join(HERE, "Pick.module.css"), "utf8");
    const found = transitions(css);
    expect(found.length).toBeGreaterThan(10);
    const painted = found.filter(
      (t) =>
        !COMPOSITED.has(t.property) && !(t.property === "filter" && /\.plate/.test(t.selector)),
    );
    expect(painted).toEqual([]);
  });
});
