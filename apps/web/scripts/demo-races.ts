/**
 * The recorder of the Demo's two races (`docs/design/carrera-grafica.md` §9):
 * `pnpm exec tsx apps/web/scripts/demo-races.ts` runs them with today's engine and content and says
 * whether they still are the recorded ones; `--write` records them again. They are fixed on
 * purpose: a change of balance leaves them as they are, so the Demo is always judged on the same
 * race. Recording again changes that race, and it is the owner's call.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadSeasonContent } from "@falconess/content";
import { demoRace } from "@falconess/race-view";
import {
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  RULESET_V5,
  type SimContext,
  simulateRace,
} from "@falconess/sim";

const SEEDS = [7100, 19028] as const;
const ctx: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const engine = { freezeEntry, generateField, neutralFixtureEntry, simulateRace };
const write = process.argv.includes("--write");

for (const n of SEEDS) {
  const { name, log, player } = demoRace(engine, ctx, "peregrina", "sprint", n);
  const file = fileURLToPath(new URL(`../src/race/demo/${name}.json`, import.meta.url));
  const text = `${JSON.stringify({ name, player, log })}\n`;
  if (write) writeFileSync(file, text);
  const same = readFileSync(file, "utf8") === text;
  console.log(`${name}: ${write ? "recorded" : same ? "the recorded one" : "another race today"}`);
}
