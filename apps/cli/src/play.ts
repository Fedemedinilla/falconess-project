/**
 * `pnpm play -- --seed 42 --falconess peregrina [--hangar a,b,c,d] [--ruleset v2]`
 * Interactive text season for PT0. It owns no game state: every choice becomes a RunInput and the
 * state comes back from advanceSeason. The ruleset defaults to `CURRENT_RULESET` (ADR-0006). On
 * exit it prints the run in the web's save format (ruleset version, seed and inputs) so it can be
 * replayed or loaded in the tester page.
 */

import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import type { RunInput, SeasonState, WorkshopOp } from "@falconess/schema";
import {
  actionBlock,
  advanceSeason,
  blackBoxFor,
  canBond,
  goalForTurn,
  hangarManufacturers,
  newSeason,
  rerollCost,
  restOptions,
  type SimContext,
  WorkshopError,
  withRepertoire,
} from "@falconess/sim";
import { argRuleset, argString, parseArgs, seasonContext } from "./args.js";
import { makersOf, newNumbers } from "./balance/new-numbers.js";
import { goalRaceView } from "./goal-race-view.js";
import {
  finalSummary,
  frameLine,
  headerLine,
  pmPercent,
  positionAnswer,
  positionMenu,
  raceWings,
  skillPriceList,
  statsLine,
  trainingMenu,
  turnSummary,
  workshopInput,
} from "./render.js";

const args = parseArgs(process.argv.slice(2));
const ctx: SimContext = seasonContext(argRuleset(args));
const c = ctx.content;
const seed = argString(args, "seed", String(Math.floor(Math.random() * 1_000_000)));
const falconessId = argString(args, "falconess", "peregrina");
const hangar = argString(args, "hangar", "shiden,mule,nimbus,falke").split(",");
const rl = createInterface({ input: stdin, output: stdout });
let closed = false;
rl.on("close", () => {
  if (!closed) {
    closed = true;
    console.log("\n(entrada cerrada)");
    process.exit(0);
  }
});

async function ask(prompt: string): Promise<string> {
  return (await rl.question(prompt)).trim();
}

async function workshopMenu(s: SeasonState): Promise<WorkshopOp[] | undefined> {
  const ops: WorkshopOp[] = [];
  console.log(
    "  Taller: e <bastidor> equipar · p <pieza> instalar · r reparar · q <bastidor> re-sortear (" +
      rerollCost(ctx, s as never) +
      " chatarra) · s <habilidad> aprender · fin",
  );
  console.log(`  hangar: ${s.hangar.join(", ")}`);
  console.log(`  piezas: ${[...c.parts.keys()].join(", ")}`);
  console.log(skillPriceList(ctx, s));
  for (;;) {
    const line = await ask("  taller> ");
    const [cmd, arg] = line.split(/\s+/);
    if (cmd === "fin" || cmd === "") return ops.length ? ops : undefined;
    if (cmd === "e" && arg) ops.push({ op: "equip-frame", frameId: arg });
    else if (cmd === "p" && arg) ops.push({ op: "install-part", partId: arg });
    else if (cmd === "r") ops.push({ op: "repair" });
    else if (cmd === "q" && arg) ops.push({ op: "reroll-quirks", frameId: arg });
    else if (cmd === "s" && arg) ops.push({ op: "learn-skill", skillId: arg });
    else console.log("  no entendí");
  }
}

async function chooseInput(s: SeasonState): Promise<RunInput> {
  if (s.pendingEvent) {
    const e = c.getEvent(s.pendingEvent.eventId);
    console.log(`\n  ★ ${c.t(e.textKey)}`);
    e.options.forEach((o, i) => {
      console.log(`    ${i + 1}. ${c.t(o.textKey)}`);
    });
    for (;;) {
      const n = Number.parseInt(await ask("  opción> "), 10);
      if (n >= 1 && n <= e.options.length) return { kind: "event:choose", option: n - 1 };
    }
  }
  console.log(`\n${headerLine(ctx, s)}`);
  console.log(statsLine(s));
  console.log(frameLine(ctx, s));
  if (s.injuryTurns > 0)
    console.log(
      `  (lesionada: ${s.injuryTurns} turno(s) de recuperación; cualquier acción descansa)`,
    );
  if (actionBlock(ctx.ruleset, s, "train:agility") === "forced-rest")
    console.log("  (vigor bajo: entrenar se convierte en descanso)");
  for (const line of trainingMenu(ctx, s)) console.log(line);
  const S = ctx.ruleset.season;
  const rest = restOptions(ctx.ruleset)
    .map((o) => (o.chancePm < 1000 ? `+${o.recovery} ${pmPercent(o.chancePm)}` : `+${o.recovery}`))
    .join(" / ");
  console.log(
    `6. Taller (${S.workshopVisit ? "no gasta la semana" : `vigor ${-S.fatigueCost.workshop}`})   7. Descansar (vigor ${rest}; ánimo +1 ${pmPercent(S.restMoodUpChance)})   8. Salida (vigor +${-S.fatigueCost.outing}, ánimo +1)   (x salir)`,
  );
  for (;;) {
    const a = await ask("acción> ");
    if (a === "x") throw new Error("quit");
    if (a === "1") return { kind: "train:agility" };
    if (a === "2") return { kind: "train:stamina" };
    if (a === "3") return { kind: "train:technique" };
    if (a === "4") return { kind: "train:risk-flight" };
    if (a === "5") return { kind: "train:simulator" };
    if (a === "7") return { kind: "rest" };
    if (a === "8") return outingCrew(s);
    if (a === "6") {
      const ops = await workshopMenu(s);
      if (ops) return workshopInput(ctx.ruleset, ops);
    }
  }
}

/** ADR-0016: with sintonía the outing goes with a crew of the hangar, picked here (Enter: the frame's). */
async function outingCrew(s: SeasonState): Promise<RunInput> {
  const sync = ctx.ruleset.season.crewSync;
  if (!sync) return { kind: "outing" };
  // ADR-0047: only with a companion, where she has them
  const crews = hangarManufacturers(ctx, s).filter((m) => canBond(s, m));
  crews.forEach((m, i) => {
    const bond = s.bond[m] ?? 0;
    const mark = bond >= sync.minBond ? " · sintonía" : ` · sintonía en ${sync.minBond}`;
    console.log(
      `  ${i + 1}. ${ctx.content.t(ctx.content.getManufacturer(m).crew.textKey)} · vínculo ${bond}${mark}`,
    );
  });
  for (;;) {
    const a = await ask("  cuadrilla> ");
    if (a === "") return { kind: "outing" };
    const m = crews[Number.parseInt(a, 10) - 1];
    if (m) return { kind: "outing", manufacturer: m };
  }
}

/**
 * A goal race week asks for her race position after the action (ADR-0008): Enter keeps the one of
 * the wings she races with, 1-4 picks one. Picking the wings' own one is no choice either (no
 * `position` in the input), as on the web's card.
 */
async function choosePosition(s: SeasonState, input: RunInput): Promise<RunInput> {
  if (
    s.pendingEvent ||
    input.kind === "start" ||
    input.kind === "event:choose" ||
    input.kind === "workshop:visit"
  )
    return input;
  if (!goalForTurn(ctx, s)) return input;
  const frameId = raceWings(ctx, s, input);
  for (const line of positionMenu(ctx, s, frameId)) console.log(line);
  for (;;) {
    const position = positionAnswer(ctx, frameId, await ask("posición> "));
    if (position === "wings") return input;
    if (position) return { ...input, position };
    console.log("  1-4 o Enter");
  }
}

/** ADR-0049: her two companions, as in the web's step; Enter leaves the pair to `newNumbers`. */
async function chooseCompanions(
  makers: readonly string[],
): Promise<readonly [string, string] | undefined> {
  if (ctx.ruleset.season.companions === undefined || makers.length < 2) return undefined;
  console.log("Dos compañeras para la temporada: el vínculo crece solo con ellas.");
  makers.forEach((m, i) => {
    console.log(`  ${i + 1}. ${c.t(c.getManufacturer(m).crew.textKey)}`);
  });
  for (;;) {
    const a = await ask("compañeras (por ejemplo 1 3; Enter: las de referencia)> ");
    if (a === "") return undefined;
    const picked = new Set(a.split(/[\s,]+/).map((n) => makers[Number.parseInt(n, 10) - 1]));
    // in the hangar's order, as the start asks for them
    const [first, second, ...more] = makers.filter((m) => picked.has(m));
    if (first && second && more.length === 0 && picked.size === 2) return [first, second];
    console.log("  dos números distintos");
  }
}

async function main(): Promise<void> {
  const marked = withRepertoire(ctx, { kind: "start", falconessId, hangar, parents: [] });
  const start = newNumbers(ctx, marked, await chooseCompanions(makersOf(ctx, marked)));
  let state = newSeason(ctx, seed, start);
  const inputs: RunInput[] = [start];
  console.log(
    `Falconess · temporada en texto · seed ${seed} · ruleset ${ctx.ruleset.version} · ${c.t(c.getFalconess(falconessId).textKey)}`,
  );
  try {
    while (state.status === "active") {
      const input = await choosePosition(state, await chooseInput(state));
      try {
        const next = advanceSeason(ctx, state, input);
        inputs.push(input);
        for (const line of turnSummary(ctx, next, state)) console.log(line);
        if (next.raceResults.length > state.raceResults.length)
          for (const line of goalRaceView(ctx, state, input)) console.log(line);
        state = next;
      } catch (e) {
        if (e instanceof WorkshopError) console.log(`  taller: ${e.message}`);
        else throw e;
      }
    }
    for (const line of finalSummary(ctx, state)) console.log(line);
    console.log(JSON.stringify({ blackBox: blackBoxFor(ctx, state, inputs) }, null, 2));
  } catch (e) {
    if (!(e instanceof Error && e.message === "quit")) throw e;
  } finally {
    const save = { schemaVersion: 1, rulesetVersion: ctx.ruleset.version, seed, inputs };
    console.log(`\nreplay: ${JSON.stringify(save)}`);
    closed = true;
    rl.close();
  }
}

await main();
