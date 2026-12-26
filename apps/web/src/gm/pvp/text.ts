/**
 * The PvP tool's own texts. They stay out of `packages/content/text`, which the players' build
 * carries whole: a word changed here must not change a byte of it (`player-build.test.ts`).
 */
import type { Position, StatName } from "@falconess/schema";
import { interpolate, type TextVars } from "../../text/interpolate";
import { lang } from "../../text/lang";
import { gameText, gameTextOr } from "../../text/ui";
import { MAX_NAME, type Problem, STAT_RANGE } from "./creation";
import TEXT from "./text.json";

export type TextKey = keyof typeof TEXT.es;

export function tx(key: TextKey, vars?: TextVars): string {
  return interpolate(TEXT[lang()][key], vars);
}

export const nameOf = (falconessId: string) => gameTextOr(`falconess.${falconessId}`, falconessId);
export const skillName = (id: string) => gameTextOr(`skill.${id}`, id);
export const statName = (s: StatName) => gameText(`stat.${s}`);
export const positionName = (p: Position) => gameText(`position.${p}`);

/** What keeps her from racing, in words. */
export function problemText(p: Problem): string {
  switch (p.kind) {
    case "name":
      return tx("problem.name", { max: MAX_NAME });
    case "unknown":
      return tx("problem.unknown", { id: p.id });
    case "stat":
      return Number.isNaN(p.value)
        ? tx("problem.stat.empty", { stat: statName(p.stat) })
        : tx("problem.stat", { stat: statName(p.stat), value: String(p.value), ...STAT_RANGE });
    case "parents":
      return tx("problem.parents");
    case "self":
    case "twin":
      return tx(`problem.${p.kind}`, { name: nameOf(p.falconessId) });
    case "letter":
      return tx("problem.letter", { position: positionName(p.position), letter: p.letter });
    case "skill":
    case "own-skill":
    case "gold-and-white":
      return tx(`problem.${p.kind}`, { skill: skillName(p.id) });
    case "skill-limit":
      return tx("problem.skill-limit", { n: p.n, max: p.max });
  }
}
