import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The lowest version of each package without a known advisory, as `pnpm audit` reported it. The
 * audit needs the registry, so it runs once a week (audit.yml) and not on every PR; this keeps the
 * lockfile from going back.
 */
const PATCHED: Readonly<Record<string, { readonly from: string; readonly advisory: string }>> = {
  vite: { from: "8.3.7", advisory: "GHSA-p4f5-76q4-ffq7" },
};

const parts = (v: string) => v.split(".").map(Number);

function atLeast(version: string, min: string): boolean {
  const a = parts(version);
  const b = parts(min);
  for (let i = 0; i < 3; i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return true;
}

/** Every version of `name` the lockfile resolves. */
function locked(name: string): string[] {
  const lock = readFileSync(join(process.cwd(), "pnpm-lock.yaml"), "utf8");
  const found = [...lock.matchAll(/^ {2}"?((?:@[^/\s]+\/)?[^@\s"]+)@(\d+\.\d+\.\d+)[^:]*:/gm)];
  return [...new Set(found.flatMap((m) => (m[1] === name && m[2] ? [m[2]] : [])))];
}

describe("the lockfile has no version with a known advisory", () => {
  for (const [name, { from, advisory }] of Object.entries(PATCHED))
    it(`${name} is ${from} or later (${advisory})`, () => {
      const versions = locked(name);
      expect(versions.length).toBeGreaterThan(0);
      expect(versions.filter((v) => !atLeast(v, from))).toEqual([]);
    });
});
