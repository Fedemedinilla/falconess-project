import { loadContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { allScenes } from "../../content/story";
import { chapterScenes } from "./storyMode";

const content = loadContent();

describe("«Modo Historia»: a chapter is her season's scenes (etapa 3, paso 8b)", () => {
  it("brings every scene of Peregrina's season, the story-mode ones too, in the season's order", () => {
    const f = content.getFalconess("peregrina");
    const ids = chapterScenes(allScenes(), f).map((s) => s.id);
    const hers = allScenes().filter((s) => s.falconess === "peregrina");
    expect(ids).toHaveLength(hers.length);
    expect(ids[0]).toBe("peregrina-prologue");
    expect(ids.at(-1)).toBe("peregrina-end-failed");
    // a goal's before comes ahead of its after, and of the next goal's
    expect(ids.indexOf("peregrina-debut")).toBeLessThan(ids.indexOf("peregrina-debut-win"));
    expect(ids.indexOf("peregrina-debut-win")).toBeLessThan(ids.indexOf("peregrina-warmup"));
    expect(ids).toContain("peregrina-long-won");
  });

  it("is empty for one with no scenes yet", () => {
    expect(chapterScenes(allScenes(), content.getFalconess("eleonora"))).toEqual([]);
  });
});
