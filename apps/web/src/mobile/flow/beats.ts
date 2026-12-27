/**
 * The queue of what the phone's game waits for (plan §1.5): every beat still to play, in order.
 * Only the first is ever shown or acted on (`deriveFlow`), so nothing plays out of order. Each key
 * is scoped to the run: a committed step's and a decided week's carry the fingerprint, a scene's
 * and a card's the seed, an event's its turn. Pure and text-free (flow/imports.test.ts).
 */
import type { StatName, StoryScene } from "@falconess/schema";
import { type SimContext, STAT_ORDER } from "@falconess/sim";
import type { Step } from "../../game/controller";
import { type InspirationScene, inspirationCard } from "../inspirationScene";
import { type WeekFx, type WeekFxPart, weekFx } from "../weekFx";
import { dueScenes, menuOrder } from "./scenes";
import { addedRace, fxPart } from "./steps";
import type { Beat, FlowFacts, InstantBeat, SceneMode, WeekRecord } from "./types";
import type { UiState } from "./ui";
import { raceWings, trainBeat } from "./week";

const effects = new WeakMap<Step, Map<WeekFxPart, readonly WeekFx[]>>();

/** The step's effects of one part, the same array on every call (a beat that holds it keeps its identity). */
export function stepFx(ctx: SimContext, step: Step, part: WeekFxPart): readonly WeekFx[] {
  let byPart = effects.get(step);
  if (!byPart) {
    byPart = new Map();
    effects.set(step, byPart);
  }
  let fx = byPart.get(part);
  if (!fx) {
    fx = Object.freeze(weekFx(step, ctx.ruleset, part, ctx.content));
    byPart.set(part, fx);
  }
  return fx;
}

/** The beats that resolve before paint and render nothing (§1.7 rule 4). */
export function isInstant(beat: Beat): beat is InstantBeat {
  return beat.kind === "ack" || beat.kind === "enter" || beat.kind === "pass";
}

/**
 * Whether a new «Ritmo» or reduced motion applies with this beat in front (the run's view latches
 * them, 5.5). It applies at once wherever it cannot change what plays: idle, a training's result
 * (on a race week the phone's setting turned on there already skips the emblem), the week's
 * effects, an inheritance card, the event and the decided card (where «Correr» reads it, as the
 * old game did). It waits over what it shaped and is still playing: the emblem (reduced motion
 * would cut it), a scene (its digest), the race's replay, finish and result (Directo drops them,
 * and leaving Directo at a result would put its replay back), and an instant beat.
 */
export function followsMotion(beat: Beat): boolean {
  switch (beat.kind) {
    case "idle":
    case "train-result":
    case "fx":
    case "inspiration":
    case "event":
    case "event-end":
    case "position":
      return true;
    case "emblem":
    case "scene":
    case "replay":
    case "finish":
    case "race-result":
    case "ack":
    case "enter":
    case "pass":
      return false;
  }
}

/**
 * Whether the race of the last step plays (again): until its result was seen (`raceSeen`). Once the
 * season ended, only while this browser's record says «Correr» ran it (`raced`): an End saved
 * before the season's last week was read (an older build never read it, F3) keeps no such record,
 * and never replays its last race (lead decision, 5.6); its effects still come, once.
 */
function racing(record: WeekRecord | undefined, ended: boolean): boolean {
  return ended ? record?.phase === "raced" : record?.phase !== "raceSeen";
}

function cardBeat(card: InspirationScene): Beat {
  return { kind: "inspiration", key: `insp:${card.key}`, card };
}

/** ADR-0051: the ending of the option this step chose, if its event has one. */
function endingBeat(ctx: SimContext, step: Step, key: string): Beat | undefined {
  const pending = step.before.pendingEvent;
  if (step.input.kind !== "event:choose" || !pending) return undefined;
  const option = ctx.content.events.get(pending.eventId)?.options[step.input.option];
  if (option?.resultKey === undefined) return undefined;
  return { kind: "event-end", key, step, option };
}

/**
 * What an answered event gave her that no effect after it shows: her stats and her vigor, as the
 * week moved them (a stat at its cap gives less than the option said; an inspiration of the next
 * week is not the event's).
 */
export function eventGain(step: Step): {
  readonly stats: readonly { readonly stat: StatName; readonly delta: number }[];
  readonly vigor: number;
} {
  // the answer extends the entry of the week it closes, the last one before it
  const week = step.before.log.length - 1;
  const was = step.before.log[week]?.deltas;
  const now = step.after.log[week]?.deltas;
  const stats = STAT_ORDER.map((stat) => ({
    stat,
    delta: (now?.[stat] ?? 0) - (was?.[stat] ?? 0),
  })).filter((s) => s.delta !== 0);
  return { stats, vigor: step.before.fatigue - step.after.fatigue };
}

/**
 * Every beat the game waits for now, in the order they play (§1.4), the idle one last (on a
 * decided race week, its position card). A beat this mount finished is left out, and a key shows
 * once (a scene due both after the race and at the season's end plays once). What a reload finds
 * unfinished plays again (D5, O1, §1.8): the decided week from its stage, the race «Correr» ran
 * until its result was seen, a training's result while its week is unread.
 */
export function beatsOf(ctx: SimContext, f: FlowFacts, ui: UiState): readonly Beat[] {
  const { run, fp, step, stepSeen } = f.run;
  const out: Beat[] = [];
  const keys = new Set<string>();
  const push = (b: Beat | undefined): void => {
    if (!b || ui.done.has(b.key) || keys.has(b.key)) return;
    keys.add(b.key);
    out.push(b);
  };
  const scene = (sc: StoryScene, where: SceneMode): Beat => {
    const key = `scene:${run.seed}:${sc.id}`;
    return f.seenEver.has(sc.id)
      ? { kind: "pass", key, scene: sc }
      : { kind: "scene", key, scene: sc, where };
  };
  const due = (where: SceneMode) => dueScenes(ctx, f.scenes, run.state, where, f.seenInRun);

  // C. A decided race week (D5): the action's part, then the race mode up to «Correr».
  const w = f.record?.phase === "decided" ? f.record : undefined;
  if (w && f.preview) {
    const k = (b: string) => `${w.fp}/w:${b}`;
    if (w.stage === "action") {
      const tb = trainBeat(ctx, f.preview, "preview", k("result"));
      push(tb);
      const afx = stepFx(ctx, f.preview, "action");
      if (afx.length > 0)
        push({ kind: "fx", key: k("fx"), part: "action", fx: afx, landed: tb !== undefined });
      // a week restored from storage, nothing of it played in this mount, opens on a full cover
      const fresh = !ui.mine.has(w.fp) && !ui.done.has(k("result")) && !ui.done.has(k("fx"));
      push(
        f.pace === "direct" || f.reduced
          ? { kind: "enter", key: k("enter"), fp: w.fp }
          : {
              kind: "emblem",
              key: k("emblem"),
              fp: w.fp,
              fadeIn: !fresh,
              covered: fresh || ui.done.has(k("emblem:in")),
            },
      );
    }
    for (const sc of due("prerace")) push(scene(sc, "prerace"));
    // nothing after «Correr» exists yet: the card is always the last beat (it has no way back);
    // it preselects the position of the wings the action leaves her with (F5)
    out.push({
      kind: "position",
      key: k("position"),
      week: w,
      wings: raceWings(ctx, run.state, w.input),
    });
    return out;
  }

  // B, C after «Correr», D: the last step while unread (the controller's lastStep, lastStepSeen).
  const ended = run.state.status === "ended";
  const unread = step && !stepSeen && run.state === step.after ? step : undefined;
  if (unread) {
    const k = (b: string) => `${fp}/${b}`;
    const race = addedRace(unread);
    // a goal race's action already moved the vigor before «Correr»; an optional race spends it itself
    let landed = race !== undefined && race.optional === undefined;
    push(endingBeat(ctx, unread, k("event-end")));
    if (!race) {
      const tb = trainBeat(ctx, unread, "step", k("result"));
      landed = tb !== undefined;
      push(tb);
    } else if (racing(f.record, ended)) {
      if (f.pace !== "direct") {
        // the replay, then its finish held a moment (D7): «Saltar» ends both
        push({ kind: "replay", key: k("race:replay"), turn: race.turn });
        push({ kind: "finish", key: k("race:finish"), turn: race.turn });
      }
      for (const sc of due("race")) push(scene(sc, "race"));
      push({ kind: "race-result", key: k("race:result"), turn: race.turn });
    }
    // the week's effects, over the season's end too: the step that ended it is read (F3, O5)
    const part = fxPart(unread);
    const fx = stepFx(ctx, unread, part);
    push(
      fx.length > 0
        ? { kind: "fx", key: k("fx"), part, fx, landed }
        : { kind: "ack", key: k("ack") },
    );
  }
  // Once the step is read: the event, or the scenes and the inheritance card in D2's order (the
  // card comes from the latest step, read or not, until this browser showed it: F19, C9, C10).
  const event = ended ? undefined : run.state.pendingEvent;
  if (event) push({ kind: "event", key: `event:${event.eventId}/${event.turn}` });
  else {
    const where: SceneMode = ended ? "end" : "menu";
    const card = ended
      ? undefined
      : inspirationCard(run.seed, run.state, run.inputs.length, step, f.cardsShown);
    for (const it of menuOrder(due(where), card))
      push(it.kind === "card" ? cardBeat(it.card) : scene(it.scene, where));
  }
  out.push({ kind: "idle", key: `idle:${fp}` });
  return out;
}
