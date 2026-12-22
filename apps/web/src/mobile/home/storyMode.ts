import type { Falconess, StoryScene, StoryTrigger } from "@falconess/schema";

/**
 * Where a scene falls in her season, to order a chapter (etapa 3, paso 8b): the start first, a
 * week's scene at its week, a goal's before and after around its race week, the end last.
 */
function weekOf(t: StoryTrigger, f: Falconess): number {
  switch (t.kind) {
    case "start":
      return 0;
    case "turn":
      return t.turn;
    case "goal-before":
      return (f.seasonGoals[t.goal]?.turn ?? 48) - 0.25;
    case "goal-after":
      return (f.seasonGoals[t.goal]?.turn ?? 48) + 0.25;
    case "end":
      return 49;
  }
}

/**
 * Her chapter of «Modo Historia» (owner 2026-12-21): every scene of her season, the ones the season
 * plays and the ones kept for her story mode (`inSeason: false`), seen or not, in the season's
 * order; scenes of the same moment keep their file order.
 */
export function chapterScenes(scenes: readonly StoryScene[], f: Falconess): StoryScene[] {
  return scenes
    .map((sc, i) => ({ sc, i, w: weekOf(sc.trigger, f) }))
    .filter((e) => e.sc.falconess === f.id)
    .sort((a, b) => a.w - b.w || a.i - b.i)
    .map((e) => e.sc);
}
