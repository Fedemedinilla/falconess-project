import { resolveLoggedEvent, stepLog } from "@falconess/race-view";
import {
  type ContentIndex,
  DEFAULT_POSITION,
  type EventEffects,
  type Mood,
  POSITIONS,
  type Position,
  type RunInput,
  type SeasonState,
  type TrainingKind,
  type WorkshopOp,
  type WorkshopVisitOp,
} from "@falconess/schema";
import {
  actionBlock,
  facilityLevel,
  goalForTurn,
  nextTrainingDriftPm,
  offered,
  type Ruleset,
  resolveFrameBuild,
  type SimContext,
  STAT_ORDER,
  skillAvailable,
  skillCost,
  trainingGains,
  trainingMoodMultiplier,
  trainingRisk,
  vigor,
} from "@falconess/sim";

/**
 * The skills `pnpm play` offers in the workshop, those of her ruleset that her season teaches her
 * (`offered`, ADR-0042), each at what learning it costs her this season (`skillCost`: the ruleset's
 * price table, v5 F-9b, less her hints), not the JSON's `cost` (F-10.4).
 */
export function skillPriceList(ctx: SimContext, s: SeasonState): string {
  const sold = [...ctx.content.skills.values()].filter(
    (k) =>
      k.kind === "active" &&
      k.uniqueTo === undefined &&
      !s.learnedSkills.includes(k.id) &&
      skillAvailable(ctx, k.id) &&
      offered(ctx, s, k.id),
  );
  return `  habilidades (coste): ${sold.map((k) => `${k.id}(${skillCost(ctx, s, k.id)})`).join(", ")}`;
}

/**
 * The input of the workshop's order in `pnpm play`: on a ruleset with `workshopVisit` (v3,
 * ADR-0018) a visit that spends no week, when the order holds only wings and skills; else the
 * week's `workshop`, as before.
 */
export function workshopInput(ruleset: Ruleset, ops: WorkshopOp[]): RunInput {
  if (!ruleset.season.workshopVisit) return { kind: "workshop", ops };
  const visit: WorkshopVisitOp[] = [];
  for (const op of ops) {
    if (op.op !== "equip-frame" && op.op !== "learn-skill") return { kind: "workshop", ops };
    visit.push(op);
  }
  return { kind: "workshop:visit", ops: visit };
}

const TRAININGS: readonly TrainingKind[] = [
  "train:agility",
  "train:stamina",
  "train:technique",
  "train:risk-flight",
  "train:simulator",
];

/**
 * One input as the player would say it: the action's name, or for an event choice the option's
 * text when `prev` (the state it answered) is given.
 */
export function describeInput(content: ContentIndex, input: RunInput, prev?: SeasonState): string {
  switch (input.kind) {
    case "start":
      return `start ${input.falconessId} [${input.hangar.join(", ")}]`;
    case "event:choose": {
      const pending = prev?.pendingEvent;
      const opt = pending && content.getEvent(pending.eventId).options[input.option];
      return opt ? `elige: ${content.t(opt.textKey)}` : `event:choose ${input.option}`;
    }
    case "workshop":
    case "workshop:visit":
      return `${input.kind} ${input.ops.map((o) => o.op).join("+")}`;
    case "outing":
      return `${content.t("action.outing")}${input.manufacturer ? ` (${input.manufacturer})` : ""}`;
    default:
      return content.t(`action.${input.kind}`);
  }
}

export function statsLine(s: SeasonState): string {
  return STAT_ORDER.map(
    (k) => `${k.slice(0, 3).toUpperCase()} ${String(s.stats[k]).padStart(4)}`,
  ).join("  ");
}

/** Cells of the vigor bar: one per 10 points of `fatigueMax` 100. */
const VIGOR_CELLS = 10;

/**
 * Vigor as a bar that drains with training and fills with rest (ADR-0006 D2): `vigor` from the sim,
 * one cell per tenth of the maximum, rounded down, so the bar empties exactly at 0.
 * `██████░░░░ 60/100`.
 */
export function vigorBar(ctx: SimContext, fatigue: number): string {
  const max = ctx.ruleset.season.fatigueMax;
  const v = vigor(ctx.ruleset, fatigue);
  const full = Math.floor((v * VIGOR_CELLS) / max);
  return `${"█".repeat(full)}${"░".repeat(VIGOR_CELLS - full)} ${v}/${max}`;
}

/** A per-mille multiplier as "×1.10". */
export function pmTimes(pm: number): string {
  return `×${(pm / 1000).toFixed(2)}`;
}

/** Mood by name with what it does to training: "Bien (entrenar ×1.10)". */
export function moodLabel(ctx: SimContext, mood: Mood): string {
  return `${ctx.content.t(`mood.${mood}`)} (entrenar ${pmTimes(trainingMoodMultiplier(ctx.ruleset, mood))})`;
}

export function headerLine(ctx: SimContext, s: SeasonState): string {
  const c = ctx.content;
  const f = c.getFalconess(s.falconessId);
  const goal = goalForTurn(ctx, s);
  const goalTxt = goal
    ? `  CARRERA: ${c.t(c.getCourse(goal.courseId).textKey)} (min. ${goal.minPlace}º)`
    : "";
  return `T${String(s.turn).padStart(2, "0")}/48  ${c.t(f.textKey)}  ánimo ${moodLabel(ctx, s.mood)}  vigor ${vigorBar(ctx, s.fatigue)}  SP ${s.skillPoints}  chatarra ${s.wallet.scrap}${goalTxt}`;
}

export function frameLine(ctx: SimContext, s: SeasonState): string {
  const c = ctx.content;
  const b = resolveFrameBuild(
    c,
    s.equippedFrame,
    s.installedParts,
    s.frameQuirks[s.equippedFrame] ?? [],
  );
  const dur = s.frameDurability[s.equippedFrame] ?? 0;
  const quirks = (s.frameQuirks[s.equippedFrame] ?? [])
    .map((q) => c.t(c.getQuirk(q).textKey))
    .join(", ");
  const parts = s.installedParts.map((p) => c.t(c.getPart(p).textKey)).join(", ");
  return `alas: ${c.t(c.getFrame(s.equippedFrame).textKey)} [${c.t(c.getManufacturer(b.manufacturer).textKey)} · ${c.t(`style.${b.style}`)}]  P/W ${(b.powerToWeight / 1000).toFixed(2)}  E ${b.energy}  D ${b.dissipation}  dur ${dur}/${b.durabilityMax}${parts ? `  piezas: ${parts}` : ""}${quirks ? `  peculiaridades: ${quirks}` : ""}`;
}

/**
 * The wings she races with this week: the last frame a workshop input equips, else the equipped
 * one. An injured week rests whatever the input, so its workshop changes nothing. Their style
 * gives the default race position (ADR-0008).
 */
export function raceWings(ctx: SimContext, s: SeasonState, input: RunInput): string {
  if (input.kind !== "workshop") return s.equippedFrame;
  if (actionBlock(ctx.ruleset, s, input.kind) === "injured") return s.equippedFrame;
  let frameId = s.equippedFrame;
  for (const op of input.ops) if (op.op === "equip-frame") frameId = op.frameId;
  return frameId;
}

/**
 * The race-week question of `pnpm play` (ADR-0008): the goal race, then the four positions with
 * her letter and what each does; the default (Enter) is the position of the wings she races with.
 * Empty when the week has no goal race.
 */
export function positionMenu(ctx: SimContext, s: SeasonState, frameId: string): string[] {
  const c = ctx.content;
  const goal = goalForTurn(ctx, s);
  if (!goal) return [];
  const wings = DEFAULT_POSITION[c.getFrame(frameId).style];
  return [
    `  🏁 Carrera objetivo: ${c.t(c.getCourse(goal.courseId).textKey)}. ¿En qué posición corre? (Enter: ${c.t(`position.${wings}`)}, la de sus alas)`,
    ...POSITIONS.map(
      (p, i) =>
        `    ${i + 1}. ${c.t(`position.${p}`)} ${s.positionAptitude[p]}${p === wings ? " (alas)" : ""} · ${c.t(`position.${p}.brief`)}`,
    ),
  ];
}

/**
 * The answer to `positionMenu`: Enter, or the number of the wings' own position, is no choice
 * ("wings": the input stays without `position`, as on the web's card); 1-4 picks another one;
 * anything else is undefined (ask again).
 */
export function positionAnswer(
  ctx: SimContext,
  frameId: string,
  answer: string,
): Position | "wings" | undefined {
  if (answer === "") return "wings";
  if (!/^[1-4]$/.test(answer)) return undefined;
  const position = POSITIONS[Number(answer) - 1];
  if (position === undefined) return undefined;
  return position === DEFAULT_POSITION[ctx.content.getFrame(frameId).style] ? "wings" : position;
}

/** A per-mille chance as a percent with at most one decimal ("1.6 %", "12 %"). */
export function pmPercent(pm: number): string {
  return `${(pm / 10).toFixed(1).replace(/\.0$/, "")} %`;
}

/**
 * The five trainings with what a success gives, the vigor it costs and its risk, all from the
 * sim's helpers (`trainingGains`, `trainingRisk`, `nextTrainingDriftPm`; ADR-0006 D9).
 */
export function trainingMenu(ctx: SimContext, s: SeasonState): string[] {
  const c = ctx.content;
  const S = ctx.ruleset.season;
  // at the lowest mood (−2) the drift has nowhere to take her: no chance to show
  const drift = s.mood > -2 ? nextTrainingDriftPm(ctx.ruleset, s) : 0;
  return TRAININGS.map((k, i) => {
    const gains = trainingGains(ctx, s, k)
      .map(({ stat, gain }) => `+${gain} ${c.t(`stat.${stat}`)}`)
      .join(" ");
    const crews = (s.crewPresence[k] ?? []).map((m) => c.t(c.getManufacturer(m).crew.textKey));
    const lvl = facilityLevel(ctx, s.facilityUses[k]);
    const sp = k === "train:simulator" ? ` +${S.simulatorSkillPoints} SP` : "";
    const cost = -S.fatigueCost[k];
    const { failPm, injuryPm } = trainingRisk(ctx.ruleset, s.fatigue, k);
    const risk = [
      `vigor ${cost > 0 ? "+" : ""}${cost}`,
      `fallo ${pmPercent(failPm)}`,
      ...(injuryPm > 0 ? [`lesión ${pmPercent(injuryPm)}`] : []),
      ...(drift > 0 ? [`ánimo -1 ${pmPercent(drift)}`] : []),
    ].join(", ");
    const crewTxt = crews.length ? `  ← ${crews.join(", ")}` : "";
    return `${i + 1}. ${c.t(`action.${k}`)} nv${lvl}  ${gains}${sp}  (${risk})${crewTxt}`;
  });
}

const signed = (n: number): string => `${n > 0 ? "+" : ""}${n}`;

/**
 * The week in a few lines (ADR-0006 D7): what the action did with its stat changes; a luck event
 * that happened on its own (🎲: its texts, then its stats, mood and vigor as the content gives them,
 * like the web's «Lo que pasó»); then mood and vigor, each with where it
 * ended and why it moved (the cause notes of the log); and the goal race, if any. After an event
 * choice, the option's outcome (its branch text and stats; the event's text was the question).
 */
export function turnSummary(ctx: SimContext, s: SeasonState, prev: SeasonState): string[] {
  const c = ctx.content;
  const lines: string[] = [];
  const text = (n: string) => (c.text.has(n) ? c.t(n) : n);
  // the same reading of the step as the web's «Lo que pasó» (@falconess/race-view)
  const { notes, deltas, event } = stepLog(prev, s);
  const isCause = (n: string) => n.startsWith("log.mood.") || n.startsWith("log.vigor.");
  const resolved = event && resolveLoggedEvent(c, event);
  const ev = {
    keys: resolved?.noteKeys ?? [],
    stats: new Map(resolved?.stats.map(({ stat, delta }) => [stat, delta])),
  };
  const statList = (m: ReadonlyMap<string, number>) =>
    [...m].filter(([, v]) => v !== 0).map(([k, v]) => `${c.t(`stat.${k}`)} ${signed(v)}`);
  // an event's mood and vigor, summed over its blocks; its fatigue +15 is vigor −15 (ADR-0006 D2)
  const fxSum = (pick: (fx: EventEffects) => number) =>
    (resolved?.effects ?? []).reduce((sum, fx) => sum + pick(fx), 0);
  const evMood = fxSum((fx) => fx.mood);
  const evVigor = -fxSum((fx) => fx.fatigue);
  const own = new Map<string, number>(deltas);
  if (event?.auto) for (const [k, v] of ev.stats) own.set(k, (own.get(k) ?? 0) - v);
  const action = notes.filter((n) => !isCause(n) && !(event?.auto && ev.keys.includes(n)));
  const shown = event?.auto ? action : action.filter((n) => n !== ev.keys[0]);
  const main = [...shown.map(text), ...statList(own)];
  if (main.length > 0) lines.push(`  → ${main.join(" · ")}`);
  if (event?.auto)
    lines.push(
      `  🎲 ${[
        notes
          .filter((n) => ev.keys.includes(n))
          .map(text)
          .join(" "),
        ...statList(ev.stats),
        ...(evMood !== 0 ? [`${c.t("ui.turn.mood")} ${signed(evMood)}`] : []),
        ...(evVigor !== 0 ? [`${c.t("ui.turn.vigor")} ${signed(evVigor)}`] : []),
      ].join(" · ")}`,
    );
  const why = (prefix: string) => {
    const causes = notes.filter((n) => n.startsWith(prefix)).map(text);
    return causes.length ? `: ${causes.join(" ")}` : "";
  };
  if (s.mood !== prev.mood)
    lines.push(
      `  ánimo ${signed(s.mood - prev.mood)} → ${moodLabel(ctx, s.mood)}${why("log.mood.")}`,
    );
  // a luck event's vigor can cancel the action's: the line still shows, at 0
  if (s.fatigue !== prev.fatigue || (event?.auto && evVigor !== 0))
    lines.push(
      `  vigor ${signed(prev.fatigue - s.fatigue)} → ${vigorBar(ctx, s.fatigue)}${why("log.vigor.")}`,
    );
  const race = s.raceResults.at(-1);
  if (race && race.turn === prev.turn && s.raceResults.length > prev.raceResults.length) {
    lines.push(
      `  🏁 ${c.t(c.getCourse(race.courseId).textKey)}: ${race.place}º de ${race.fieldSize} en ${c.t(`position.${race.position}`)}  (${(race.timeTicks / 15).toFixed(1)} s, motor ${race.engine})`,
    );
  }
  return lines;
}

export function finalSummary(ctx: SimContext, s: SeasonState): string[] {
  const c = ctx.content;
  return [
    "",
    `=== ${s.endReason === "completed" ? c.t("log.season.end") : c.t("log.goal.failed")}  grade ${s.grade}  plumas ${s.wallet.feathers} ===`,
    statsLine(s),
    `habilidades: ${s.learnedSkills.map((k) => c.t(c.getSkill(k).textKey)).join(", ")}`,
    `carreras: ${s.raceResults.map((r) => `T${r.turn} ${r.courseId} ${r.place}º`).join(" | ")}`,
    `vínculos: ${Object.entries(s.bond)
      .map(([m, b]) => `${m} ${b}`)
      .join(", ")}`,
  ];
}
