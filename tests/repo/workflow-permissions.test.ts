import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * `pnpm install` runs code of every dependency (and of the ones that build the page), so a job that
 * installs must not hold a token that can publish the demo or sign as this repository: a package
 * taken over upstream would inherit it (audit of 2026-12-22, OWASP A03 supply chain).
 */
const DIR = join(process.cwd(), ".github/workflows");

type Job = { name: string; text: string; permissions: Record<string, string> };

/** The `permissions:` map at `indent` in a block of YAML, or null when the block has none. */
function permissionsAt(text: string, indent: string): Record<string, string> | null {
  const m = new RegExp(`^${indent}permissions:[^\\S\\n]*\\n((?:${indent}  .*\\n?)+)`, "m").exec(
    text,
  );
  if (m?.[1] === undefined) return null;
  return Object.fromEntries(
    m[1]
      .trimEnd()
      .split("\n")
      .map((l) => l.replace(/#.*$/, "").trim())
      .filter(Boolean)
      .map((l) => l.split(/:\s*/) as [string, string]),
  );
}

/** Each job of a workflow with the permissions it really gets: its own, or the workflow's. */
function jobsOf(file: string): Job[] {
  const text = readFileSync(join(DIR, file), "utf8");
  const [head = "", body = ""] = text.split(/^jobs:\n/m);
  const top = permissionsAt(head, "") ?? { unset: "write" };
  return body
    .split(/^(?= {2}[\w-]+:\s*$)/m)
    .filter((j) => /^ {2}[\w-]+:/.test(j))
    .map((j) => ({
      name: `${file} ${/^ {2}([\w-]+):/.exec(j)?.[1]}`,
      text: j,
      permissions: permissionsAt(j, "    ") ?? top,
    }));
}

const JOBS = readdirSync(DIR)
  .filter((f) => f.endsWith(".yml"))
  .flatMap(jobsOf);
const INSTALLS = JOBS.filter((j) => /\bpnpm install\b/.test(j.text));

describe("workflow permissions", () => {
  it("reads the jobs of the three workflows", () => {
    expect(JOBS.map((j) => j.name)).toEqual(
      expect.arrayContaining(["demo.yml build", "demo.yml deploy", "balance.yml barandas"]),
    );
    expect(INSTALLS.length).toBeGreaterThan(4);
  });

  it("no job that installs dependencies can publish the page or ask for an identity token", () => {
    const bad = INSTALLS.filter(
      (j) => j.permissions.pages === "write" || j.permissions["id-token"] === "write",
    );
    expect(bad.map((j) => j.name)).toEqual([]);
  });

  it("only the job that publishes the demo can publish it", () => {
    const deploy = JOBS.find((j) => j.name === "demo.yml deploy");
    expect(deploy?.permissions).toEqual({ pages: "write", "id-token": "write" });
  });

  it("a job that installs hands its token only to the steps that use it", () => {
    // `env:` of the job (4 spaces) reaches every step, `pnpm install` too
    const bad = INSTALLS.filter((j) => /^ {4}env:\n(?: {6}.*\n)*? {6}\w*TOKEN:/m.test(j.text));
    expect(bad.map((j) => j.name)).toEqual([]);
  });

  it("a job that installs with a token that writes does not leave it in .git/config", () => {
    const writes = INSTALLS.filter((j) => Object.values(j.permissions).includes("write"));
    const bad = writes.filter((j) => !/persist-credentials: false/.test(j.text));
    expect(bad.map((j) => j.name)).toEqual([]);
  });
});
