import type { BlackBox } from "@falconess/schema";
import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SeasonEntry } from "../game/history";
import { boxText } from "./boxText";

/** A component module: the tests' project has no `jsx`, so it is loaded without its types. */
async function screen<T>(name: "BoxCard" | "Export" | "Inspiration"): Promise<T> {
  return await import(`./${name}.tsx`);
}

/**
 * A box or a season kept by another version, or pasted from somebody else, may name a
 * Falconess or a skill this version does not have. The schema only asks for a slug, so the screens
 * show the id instead of throwing in the render (which takes the whole page down).
 */
const box = (falconessId = "peregrina"): BlackBox => ({
  id: "b1",
  rulesetVersion: "v5",
  falconessId,
  grade: "A",
  factors: {
    stat: { stat: "agility", stars: 2 },
    aptitude: { kind: "position", key: "closer", letter: "A", stars: 2 },
    skills: ["skill-que-no-existe"],
    skillStars: [1],
    unique: { skill: "unica-que-no-existe", stars: 1 },
    frameAffinity: "koryu",
  },
  seed: "s",
  inputsHash: "h",
  charges: 2,
});

describe("an id this version does not know (a box or a season of another one)", () => {
  it("a box's sheet shows its unknown skills by id", async () => {
    const { factorRows } = await screen<{
      factorRows: (box: BlackBox) => readonly { readonly label: string }[];
    }>("BoxCard");
    expect(factorRows(box()).map((r) => r.label)).toEqual(
      expect.arrayContaining(["unica-que-no-existe", "skill-que-no-existe"]),
    );
  });

  it("a box's line does not throw", () => {
    expect(boxText(box())).toContain("unica-que-no-existe");
  });

  it("«Temporadas anteriores» lists a season of an unknown Falconess", async () => {
    const { entryItem } = await screen<{
      entryItem: (entry: SeasonEntry) => { readonly title: string };
    }>("Export");
    const entry: SeasonEntry = {
      seed: "9",
      falconessId: "nadie",
      difficulty: "normal",
      turn: 3,
      status: "active",
      updatedAt: "2026-12-01T00:00:00.000Z",
      save: "{}",
    };
    expect(entryItem(entry).title).toContain("nadie");
  });

  it("the inheritance card names an unknown parent or grandparent by its id", async () => {
    const { InspirationOverlay } = await screen<{
      InspirationOverlay: ComponentType<Record<string, unknown>>;
    }>("Inspiration");
    const parent = {
      ...box("caracara"),
      ancestors: [{ falconessId: "nadie", factors: box().factors }],
    };
    const records = [0, 1].map((i) => ({
      parent: i,
      stars: 3,
      inspired: true,
      stat: "agility" as const,
      gain: 5,
    }));
    const html = renderToStaticMarkup(
      createElement(InspirationOverlay, {
        scene: { key: "s:24", kind: "inspiration", turn: 24, records },
        falconessId: "peregrina",
        parents: [parent],
        onDone: () => undefined,
      }),
    );
    expect(html).toContain("nadie");
  });
});
