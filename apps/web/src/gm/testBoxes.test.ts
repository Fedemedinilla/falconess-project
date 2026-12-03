import { BlackBox } from "@falconess/schema";
import { RULESET_V3 } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { getContent } from "../content/load";
import { testBoxes, testParents } from "./testBoxes";

const ctx = { ruleset: RULESET_V3, content: getContent() };

describe("the test boxes (owner 2026-12-03)", () => {
  it("are six valid v3 boxes of Agility ★★★, two of each main Falconess, with distinct ids", () => {
    const boxes = testBoxes(ctx);
    expect(boxes).toHaveLength(6);
    for (const b of boxes) {
      expect(BlackBox.safeParse(b).success).toBe(true);
      expect(b.factors.stat).toEqual({ stat: "agility", stars: 3 });
      expect(b.rulesetVersion).toBe(RULESET_V3.version);
    }
    expect(boxes.map((b) => b.falconessId).sort()).toEqual([
      "caracara",
      "caracara",
      "cernicala",
      "cernicala",
      "peregrina",
      "peregrina",
    ]);
    expect(new Set(boxes.map((b) => b.id)).size).toBe(6);
  });

  it("give every Falconess two parents of two other, different Falconess", () => {
    for (const f of ctx.content.falconess.keys()) {
      const parents = testParents(ctx, f);
      expect(parents, f).toHaveLength(2);
      expect(
        parents.some((p) => p.falconessId === f),
        f,
      ).toBe(false);
      expect(parents[0]?.falconessId, f).not.toBe(parents[1]?.falconessId);
    }
  });
});

describe("e2e/test-boxes.json", () => {
  it("is the test boxes, as the e2e seed them into the browser (seedTestBoxes)", async () => {
    const { readFileSync } = await import("node:fs");
    const file = new URL("../../e2e/test-boxes.json", import.meta.url);
    expect(
      JSON.parse(readFileSync(file, "utf8")),
      "rewrite it: pnpm vitest run apps/web/src/gm/testBoxes.test.ts with WRITE_TEST_BOXES=1",
    ).toEqual(testBoxes(ctx));
  });
});

if (process.env.WRITE_TEST_BOXES === "1")
  it("writes e2e/test-boxes.json (WRITE_TEST_BOXES=1)", async () => {
    const { writeFileSync } = await import("node:fs");
    const file = new URL("../../e2e/test-boxes.json", import.meta.url);
    writeFileSync(file, `${JSON.stringify(testBoxes(ctx), null, 2)}\n`);
  });
