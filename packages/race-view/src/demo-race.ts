import type { RaceLog } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import type { RaceEnginePort } from "./engine-port.js";
import { buildField } from "./field.js";

export type DemoRace = {
  /** Its seed, which is also its name: `demo-sprint-7100`. */
  readonly name: string;
  readonly log: RaceLog;
  /** The player's lane. */
  readonly player: number;
};

/**
 * A race with the recipe of the two Demo races (docs/design/carrera-grafica.md §9): the player with
 * even stats for her week, her unique and the first whites of her repertoire. The tests of the
 * presentation clock and the frame meter of the game-master build (`apps/web/src/gm/fps/`) run the
 * same ones, so the recipe is only here.
 */
export function demoRace(
  engine: Pick<
    RaceEnginePort,
    "generateField" | "freezeEntry" | "neutralFixtureEntry" | "simulateRace"
  >,
  ctx: SimContext,
  falconessId: string,
  courseId: string,
  n: number,
): DemoRace {
  const { ruleset, content } = ctx;
  const name = `demo-${courseId}-${n}`;
  const turn = [12, 24, 36, 48][n % 4] ?? 12;
  const her = content.getFalconess(falconessId);
  const unique = [...content.skills.values()].find(
    (s) => s.uniqueTo === falconessId && s.inheritOf === undefined,
  );
  const whites = her.repertoire?.whites ?? [];
  if (unique === undefined || whites.length === 0) throw new Error(falconessId);
  const course = content.getCourse(courseId);
  const entries = buildField(engine, ctx, course, name, {
    kind: "player",
    falconessId,
    frameId: "shiden",
    parts: [],
    skills: [...new Set([unique.id, ...whites.slice(0, 2 + Math.floor(turn / 8))])],
    stats: Math.round((75 + 9 * turn) * 1.1),
    turn,
    position: her.preferredPosition,
  });
  return {
    name,
    log: engine.simulateRace(ruleset, entries, course, name, { detail: "full" }),
    player: entries.findIndex((e) => e.falconessId !== null),
  };
}
