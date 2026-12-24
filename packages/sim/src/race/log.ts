import { floorDiv } from "@falconess/rng";
import type {
  BoostMode,
  FlightLedger,
  RaceEntry,
  RaceEvent,
  RaceFrames,
  RaceResult,
  RunnerDerived,
  SegmentType,
  SprintPlanCause,
  SprintPlanReason,
} from "@falconess/schema";
import { RACE_FRAME_FLAGS, SEGMENT_TYPES } from "@falconess/schema";
import type { Ruleset } from "../rulesets/index.js";
import type { FlightConstants } from "../rulesets/v3/constants.js";
import { effortCosts, flightOf, wingOf } from "./flight.js";
import type { CourseGeometry } from "./geometry.js";
import {
  ACTIVATION_SLOTS,
  F_BROKEN,
  F_DNF,
  F_EXHAUSTED,
  F_FINISHED,
  FLIGHTS_MAX,
  ib,
  ibps,
  ibs,
  ik,
  ikk,
  is,
  type RaceArena,
} from "./state.js";
import { engineUnits, SEG_JUMP, STYLE_DIVE, STYLE_GROUND } from "./units.js";

/**
 * The race log (docs/race-engine.md 20): events in emission order, race-wide frame sampling, the
 * per-runner skill lists of the ledger, and the materialisation of `derived` and `results`. With
 * detail "results" no event object and no frame row is ever built; `derived` and `results` are
 * identical in both modes (property P7). `boostMode` events pass a hysteresis (ADR-0003 D54) that
 * touches only the event list, never physics.
 */

type Column = number[];
type WingStyle = FlightLedger["style"];
type RunnerColumns = {
  posMm: Column;
  vMms: Column;
  hp: Column;
  energy: Column;
  heat: Column;
  durability: Column;
  boost: Column;
  flags: Column;
};

export class RaceRecorder {
  readonly full: boolean;
  readonly frameTick: number[] = [];
  readonly columns: RunnerColumns[] = [];
  /** Skill ids per lane, in activation order (ledger `skillsActivated`). */
  readonly activated: string[][] = [];
  /** Skill ids per lane, in miss order (ledger `skillsMissed`). */
  readonly missed: string[][] = [];
  private readonly entries: readonly RaceEntry[];
  /** Every event in emission order, `boostMode` candidates included (see `events()`). */
  private readonly list: RaceEvent[] = [];
  /**
   * `boostMode` hysteresis (ADR-0003 D54): a (mode, level) is logged only if it holds at least
   * `modeMinTicks` ticks, at the tick it began. Each change is pushed as a candidate in its natural
   * place; when the next change (or the runner's last tick) closes it, it is kept if it held long
   * enough and differs from the last kept pair of its lane, else dropped.
   */
  private readonly modeMinTicks: number;
  /** Per lane: index in `list` of the running candidate (−1 = none) and the tick it began. */
  private readonly modeEvent: Int32Array;
  private readonly modeSince: Int32Array;
  /** Per lane: the last kept pair; every runner starts in (off, 0) without an event (9.4). */
  private readonly shownMode: BoostMode[] = [];
  private readonly shownLevel: Int32Array;
  /** Indices in `list` of the dropped candidates. */
  private readonly dropped = new Set<number>();
  /** Index in `list` of the last `skill` event of (lane × 64 + j). */
  private readonly skillEvent = new Map<number, number>();

  constructor(full: boolean, entries: readonly RaceEntry[], modeMinTicks: number) {
    this.full = full;
    this.entries = entries;
    this.modeMinTicks = modeMinTicks;
    this.modeEvent = new Int32Array(entries.length).fill(-1);
    this.modeSince = new Int32Array(entries.length);
    this.shownLevel = new Int32Array(entries.length);
    for (let i = 0; i < entries.length; i++) {
      this.shownMode.push("off");
      this.activated.push([]);
      this.missed.push([]);
      if (full)
        this.columns.push({
          posMm: [],
          vMms: [],
          hp: [],
          energy: [],
          heat: [],
          durability: [],
          boost: [],
          flags: [],
        });
    }
  }

  skillId(i: number, j: number): string {
    const id = this.entries[i]?.skills[j]?.id;
    if (id === undefined) throw new Error(`no skill ${j} on lane ${i}`);
    return id;
  }

  // --- events (20.4); every member carries tick, lane, posMm ---------------------------------------

  /**
   * The (mode, level) of `lane` changed at `tick` (9.5): closes the running candidate and opens a
   * new one at this tick (ADR-0003 D54).
   */
  boostMode(tick: number, lane: number, posMm: number, mode: BoostMode, levelMms: number): void {
    if (!this.full) return;
    this.closeMode(lane, tick);
    this.modeEvent[lane] = this.list.length;
    this.modeSince[lane] = tick;
    this.list.push({ kind: "boostMode", tick, lane, posMm, mode, levelMms });
  }

  /** The running candidate of `lane` held until `end` (exclusive): keep or drop it (D54). */
  private closeMode(lane: number, end: number): void {
    const k = this.modeEvent[lane] ?? -1;
    if (k < 0) return;
    this.modeEvent[lane] = -1;
    const e = this.list[k];
    if (e === undefined || e.kind !== "boostMode") return;
    const held = end - (this.modeSince[lane] ?? 0);
    if (
      held >= this.modeMinTicks &&
      (e.mode !== this.shownMode[lane] || e.levelMms !== this.shownLevel[lane])
    ) {
      this.shownMode[lane] = e.mode;
      this.shownLevel[lane] = e.levelMms;
    } else this.dropped.add(k);
  }

  /**
   * The event list of the log: closes every lane's running `boostMode` candidate at the end of
   * its race (`endTick(lane)`, the tick after its last simulated tick) and leaves out the dropped
   * candidates. Called once, after the tick loop.
   */
  events(endTick: (lane: number) => number): RaceEvent[] {
    for (let i = 0; i < this.entries.length; i++) this.closeMode(i, endTick(i));
    if (this.dropped.size === 0) return this.list;
    return this.list.filter((_, k) => !this.dropped.has(k));
  }

  pulse(
    tick: number,
    lane: number,
    posMm: number,
    chain: number,
    thrustMms: number,
    free: boolean,
    cooldown: number,
  ): void {
    if (this.full)
      this.list.push({ kind: "pulse", tick, lane, posMm, chain, thrustMms, free, cooldown });
  }

  freeBoost(tick: number, lane: number, posMm: number, segType: number): void {
    if (this.full)
      this.list.push({ kind: "freeBoost", tick, lane, posMm, segment: segName(segType) });
  }

  sprintPlan(
    tick: number,
    lane: number,
    posMm: number,
    plan: {
      cause: SprintPlanCause;
      index: number;
      reason: SprintPlanReason;
      energy: number;
      energyPerceived: number;
      hp: number;
      hpPerceived: number;
      jumpReserve: number;
      startMm: number;
      endMm: number;
      levelMms: number;
      candidates: number;
      onTicks: number;
      clean: boolean;
      kickPm?: number;
      pacePm?: number;
    },
  ): void {
    if (this.full) this.list.push({ kind: "sprintPlan", tick, lane, posMm, ...plan });
  }

  skill(tick: number, lane: number, posMm: number, j: number, p: number, u: number, k: number) {
    const skillId = this.skillId(lane, j);
    this.activated[lane]?.push(skillId);
    if (this.full) {
      this.skillEvent.set(lane * 64 + j, this.list.length);
      this.list.push({ kind: "skill", tick, lane, posMm, skillId, p, u, activation: k });
    }
  }

  /** Ruleset v3 (L7): the last activation of skill j was held `ticks` in the air. */
  skillHeld(lane: number, j: number, ticks: number): void {
    const k = this.skillEvent.get(lane * 64 + j);
    const e = k === undefined ? undefined : this.list[k];
    if (e !== undefined && e.kind === "skill") e.heldTicks = ticks;
  }

  skillMiss(tick: number, lane: number, posMm: number, j: number, p: number, u: number) {
    const skillId = this.skillId(lane, j);
    this.missed[lane]?.push(skillId);
    if (this.full) this.list.push({ kind: "skillMiss", tick, lane, posMm, skillId, p, u });
  }

  jumpOk(
    tick: number,
    lane: number,
    posMm: number,
    lift: number,
    required: number,
    before: number,
  ) {
    if (this.full)
      this.list.push({ kind: "jumpOk", tick, lane, posMm, lift, required, energyBefore: before });
  }

  jumpFail(
    tick: number,
    lane: number,
    posMm: number,
    lift: number,
    required: number,
    energyBefore: number,
    damage: number,
    stallTicks: number,
  ): void {
    if (this.full)
      this.list.push({
        kind: "jumpFail",
        tick,
        lane,
        posMm,
        lift,
        required,
        energyBefore,
        damage,
        stallTicks,
      });
  }

  detour(tick: number, lane: number, posMm: number, segment: number): void {
    if (this.full) this.list.push({ kind: "detour", tick, lane, posMm, segment });
  }

  waterHit(tick: number, lane: number, posMm: number, damage: number): void {
    if (this.full) this.list.push({ kind: "waterHit", tick, lane, posMm, damage });
  }

  overheat(tick: number, lane: number, posMm: number, on: boolean, heat: number): void {
    if (this.full) this.list.push({ kind: "overheat", tick, lane, posMm, on, heat });
  }

  hpEmpty(tick: number, lane: number, posMm: number): void {
    if (this.full) this.list.push({ kind: "hpEmpty", tick, lane, posMm });
  }

  durabilityBroken(tick: number, lane: number, posMm: number, powerToWeight: number): void {
    if (this.full) this.list.push({ kind: "durabilityBroken", tick, lane, posMm, powerToWeight });
  }

  landing(tick: number, lane: number, posMm: number, speedLossMms: number): void {
    if (this.full) this.list.push({ kind: "landing", tick, lane, posMm, speedLossMms });
  }

  repair(tick: number, lane: number, posMm: number, amount: number): void {
    if (this.full) this.list.push({ kind: "repair", tick, lane, posMm, amount });
  }

  heatToEnergy(tick: number, lane: number, posMm: number, heat: number, energy: number): void {
    if (this.full) this.list.push({ kind: "heatToEnergy", tick, lane, posMm, heat, energy });
  }

  /** Returns the event's index (−1 with detail "results") so a later dead heat can re-place it. */
  finish(tick: number, lane: number, posMm: number, finishMilli: number, place: number): number {
    if (!this.full) return -1;
    this.list.push({ kind: "finish", tick, lane, posMm, finishMilli, place });
    return this.list.length - 1;
  }

  /** A dead heat that spans two ticks re-sorts its group by lane (19): fix the earlier event. */
  patchFinishPlace(index: number, place: number): void {
    const e = this.list[index];
    if (e !== undefined && e.kind === "finish") e.place = place;
  }

  dnf(tick: number, lane: number, posMm: number): void {
    if (this.full) this.list.push({ kind: "dnf", tick, lane, posMm });
  }

  // ruleset v3 (design7 stage 1, diseno-v3-vuelo.md §6.1): flight events, never emitted by v1 or v2

  takeoff(
    tick: number,
    lane: number,
    posMm: number,
    t: {
      band: number;
      cost: number;
      fromBand: number;
      climbTicks: number;
      vMms: number;
      vAfterMms: number;
      airPm: number;
      style: WingStyle;
    },
  ): void {
    if (this.full) this.list.push({ kind: "takeoff", tick, lane, posMm, ...t });
  }

  bandReached(tick: number, lane: number, posMm: number, band: number): void {
    if (this.full) this.list.push({ kind: "bandReached", tick, lane, posMm, band });
  }

  diveStart(
    tick: number,
    lane: number,
    posMm: number,
    fromBand: number,
    vMms: number,
    cause: "plan" | "energy" | "knock",
  ): void {
    if (this.full) this.list.push({ kind: "diveStart", tick, lane, posMm, fromBand, vMms, cause });
  }

  dive(
    tick: number,
    lane: number,
    posMm: number,
    d: {
      fromBand: number;
      gainMms: number;
      vBeforeMms: number;
      surgeTicks: number;
      surgeMm: number;
      airMms?: number;
      airMm?: number;
      skillMms?: number;
      skillId?: string;
    },
  ): void {
    if (this.full) this.list.push({ kind: "dive", tick, lane, posMm, ...d });
  }

  nerve(
    tick: number,
    lane: number,
    posMm: number,
    held: boolean,
    pPm: number,
    gainMms: number,
  ): void {
    if (this.full) this.list.push({ kind: "nerve", tick, lane, posMm, held, pPm, gainMms });
  }

  touchdown(
    tick: number,
    lane: number,
    posMm: number,
    fromBand: number,
    lossMms: number,
    cause: "plan" | "energy" | "knock" | "nerve",
  ): void {
    if (this.full)
      this.list.push({ kind: "touchdown", tick, lane, posMm, fromBand, lossMms, cause });
  }

  cleanStart(tick: number, lane: number, posMm: number, endPm: number, speedMms: number): void {
    if (this.full) this.list.push({ kind: "cleanStart", tick, lane, posMm, endPm, speedMms });
  }

  statPush(
    tick: number,
    lane: number,
    posMm: number,
    stat: "courage" | "intelligence",
    pushPm: number,
  ): void {
    if (this.full) this.list.push({ kind: "statPush", tick, lane, posMm, stat, pushPm });
  }

  noLift(tick: number, lane: number, posMm: number, need: number, have: number): void {
    if (this.full) this.list.push({ kind: "noLift", tick, lane, posMm, need, have });
  }

  lineChange(
    tick: number,
    lane: number,
    posMm: number,
    fromBand: number,
    toBand: number,
    cause: "over" | "knock",
    ticks: number,
  ): void {
    if (this.full)
      this.list.push({ kind: "lineChange", tick, lane, posMm, fromBand, toBand, cause, ticks });
  }

  /** Two lines per band: she moved to the other line of her band (`diagonal`: with a band up). */
  lineSwitch(
    tick: number,
    lane: number,
    posMm: number,
    d: {
      from: number;
      to: number;
      cause: "pass" | "door" | "escape";
      band: number;
      diagonal?: true;
    },
  ): void {
    if (this.full) this.list.push({ kind: "lineSwitch", tick, lane, posMm, ...d });
  }

  /** Stamina pays effort: a maneuver's hit on her body (milli-hp) and what is left. */
  hpHit(
    tick: number,
    lane: number,
    posMm: number,
    cause: "takeoff" | "dive" | "switch" | "fight" | "door",
    hp: number,
    hpLeft: number,
  ): void {
    if (this.full) this.list.push({ kind: "hpHit", tick, lane, posMm, cause, hp, hpLeft });
  }

  /** Two lines: she wants to move and `otherLane` is alongside in the other line (`aheadLane` ahead). */
  boxedIn(
    tick: number,
    lane: number,
    posMm: number,
    band: number,
    otherLane: number,
    aheadLane: number,
  ): void {
    if (this.full)
      this.list.push({
        kind: "boxedIn",
        tick,
        lane,
        posMm,
        band,
        otherLane: Math.max(0, otherLane),
        aheadLane: Math.max(0, aheadLane),
      });
  }

  /** Two lines: she moved into `line` in front of `otherLane`, who had just moved there to pass. */
  doorClosed(
    tick: number,
    lane: number,
    posMm: number,
    otherLane: number,
    band: number,
    line: number,
  ): void {
    if (this.full) this.list.push({ kind: "doorClosed", tick, lane, posMm, otherLane, band, line });
  }

  /**
   * A candidate event (`pass`, `airDirty` on) pushed in its natural place; `drop(k)` removes it
   * later if it did not hold (like the `boostMode` candidates of ADR-0003 D54). −1 in results.
   */
  candidate(e: RaceEvent): number {
    if (!this.full) return -1;
    this.list.push(e);
    return this.list.length - 1;
  }

  drop(k: number): void {
    if (k >= 0) this.dropped.add(k);
  }

  airDirtyOff(tick: number, lane: number, posMm: number): void {
    if (this.full) this.list.push({ kind: "airDirty", tick, lane, posMm, on: false });
  }

  // --- frames (20.4) --------------------------------------------------------------------------------

  /** Row T: the state after tick T − 1 (T = 0 before tick 0), every runner, lane order. */
  row(T: number, A: RaceArena, posPerMm: number, velPerMms: number): void {
    if (!this.full) return;
    const S = A.state;
    this.frameTick.push(T);
    for (let i = 0; i < A.n; i++) {
      const c = this.columns[i];
      if (c === undefined) continue;
      c.posMm.push(floorDiv(S.pos[i] ?? 0, posPerMm));
      c.vMms.push(floorDiv(S.vOut[i] ?? 0, velPerMms));
      c.hp.push(floorDiv(S.hp[i] ?? 0, 1000));
      c.energy.push(S.energy[i] ?? 0);
      c.heat.push(S.heat[i] ?? 0);
      c.durability.push(S.dur[i] ?? 0);
      c.boost.push(S.boostRow[i] ?? 0);
      c.flags.push(S.tickFlags[i] ?? 0);
      S.boostRow[i] = 0;
    }
  }

  /** Mark the last row of a DNF runner with the `dnf` flag (step E). */
  markDnf(lane: number): void {
    const flags = this.columns[lane]?.flags;
    if (flags === undefined || flags.length === 0) return;
    const last = flags.length - 1;
    flags[last] = (flags[last] ?? 0) | RACE_FRAME_FLAGS.dnf;
  }

  frames(): RaceFrames {
    return { tick: this.frameTick, runners: this.columns };
  }
}

function segName(code: number): SegmentType {
  const t = SEGMENT_TYPES[code];
  if (t === undefined) throw new Error(`bad segment type code ${code}`);
  return t;
}

// --- derived (20.3) --------------------------------------------------------------------------------

/** The explanation table of every runner (lane order), from the per-race tables. */
export function buildDerived(
  ruleset: Ruleset,
  E: readonly RaceEntry[],
  G: CourseGeometry,
  A: RaceArena,
  full = false,
): RunnerDerived[] {
  const R = ruleset.race;
  const F = flightOf(ruleset);
  const T = A.tables;
  const { posPerMm, velPerMms } = engineUnits(R);
  const mms = (vu: number) => floorDiv(vu, velPerMms);
  const out: RunnerDerived[] = [];
  E.forEach((e, i) => {
    const pulseFrame = T.pulseFrame[i] === 1;
    const style = T.phys[i] ?? 0;
    const hpMilli = floorDiv(T.hpMax[i] ?? 0, 1000);
    const stamDiv = T.stamDiv[i] ?? 0;
    const lucky = T.luckyIdx[i] ?? -1;
    const segments: RunnerDerived["segments"] = [];
    const airPm: number[] = [];
    const jumpNeed: number[] = [];
    for (let s = 0; s < G.S; s++) {
      const triple = (tbl: Int32Array): [number, number, number] => [
        mms(tbl[ibps(i, 0, 0, s)] ?? 0),
        mms(tbl[ibps(i, 0, 1, s)] ?? 0),
        mms(tbl[ibps(i, 0, 2, s)] ?? 0),
      ];
      segments.push({
        fPm: T.f[is(i, s)] ?? 0,
        cruiseMms: triple(T.vC),
        accelMms2: T.acc[ibs(i, 0, s)] ?? 0,
        vMinMms: triple(T.vMin),
        jumpReserve: T.jr[is(i, s)] ?? 0,
      });
      airPm.push(T.airPm[is(i, s)] ?? 1000);
      if (G.segType[s] === SEG_JUMP) jumpNeed.push(T.need[is(i, s)] ?? 0);
    }
    const pSkill: number[] = [];
    const u: [number, number, number][] = [];
    for (let j = 0; j < e.skills.length; j++) {
      pSkill.push(T.pSkill[ik(i, j)] ?? 0);
      const row: [number, number, number] = [0, 0, 0];
      for (let k = 0; k < ACTIVATION_SLOTS; k++) row[k] = T.u[ikk(i, j, k)] ?? 0;
      u.push(row);
    }
    out.push({
      lane: i,
      hpMax: hpMilli,
      effectiveReserve: floorDiv(hpMilli * stamDiv, 1_200_000),
      stamDiv,
      fatiguePm: T.fat[i] ?? 0,
      tolerancePm: T.tol[i] ?? 0,
      heatCap: T.heatCap[i] ?? 0,
      capLim: T.capLim[i] ?? 0,
      coolTick: T.coolTick[i] ?? 0,
      dmgTick: T.dmgTick[i] ?? 0,
      pAct: T.pAct[i] ?? 0,
      pSkill,
      u,
      luckySkill: lucky >= 0 ? (e.skills[lucky]?.id ?? null) : null,
      paceHalfWidthPm: R.paceHalfWidth,
      paceCentrePm: T.paceCentre[i] ?? 0,
      pace: [T.pace[i * 3] ?? 0, T.pace[i * 3 + 1] ?? 0, T.pace[i * 3 + 2] ?? 0],
      planErrWindowPm: T.planErrWindow[i] ?? 0,
      planErrPm: T.planErr[i] ?? 0,
      landPm: T.landPm[i] ?? 0,
      detourPm: style === STYLE_GROUND ? (T.detour[i] ?? 0) : 0,
      kickAtMm: floorDiv(T.kickAt[i] ?? 0, posPerMm),
      stoopPm: style === STYLE_DIVE ? R.style.diveStoopPm : 1000,
      airPm,
      boostMms: mms(T.B[ib(i, 0)] ?? 0),
      pulseMms: pulseFrame ? mms(T.Bp[ib(i, 0)] ?? 0) : 0,
      chainMms: pulseFrame ? mms(T.Bpc[ib(i, 0)] ?? 0) : 0,
      liftPm: T.liftF[i] ?? 0,
      jumpNeed,
      capFinal: T.capFinal[ib(i, 0)] ?? 0,
      groundLevelMms: mms(T.groundLevel[ib(i, 0)] ?? 0),
      brokenSpeedPm: R.brokenSpeedPm,
      segments,
    });
    const last = out[out.length - 1];
    // ruleset v3, detail full: the planned flights, the pre-race card (diseno-v3-vuelo.md §6.1)
    if (F !== null && full && last !== undefined)
      last.flightPlan = Array.from({ length: T.flN[i] ?? 0 }, (_, k) => {
        const x = i * FLIGHTS_MAX + k;
        return {
          aMm: floorDiv(T.flA[x] ?? 0, posPerMm),
          bMm: floorDiv(T.flB[x] ?? 0, posPerMm),
          band: T.flBand[x] ?? 1,
          cornisa: T.flCorn[x] === 1,
        };
      });
  });
  return out;
}

// --- results and ledger (20.5) ---------------------------------------------------------------------

/** One result per runner, in place order (places are already assigned by steps C and E). */
export function buildResults(
  E: readonly RaceEntry[],
  A: RaceArena,
  rec: RaceRecorder,
  F: FlightConstants | null = null,
  posPerMm = 1,
): RaceResult[] {
  const S = A.state;
  const out: RaceResult[] = [];
  E.forEach((e, i) => {
    const flags = S.flags[i] ?? 0;
    const dnf = (flags & F_DNF) !== 0;
    const finished = (flags & F_FINISHED) !== 0;
    const ph = (a: Int32Array): [number, number, number] => [
      a[i * 3] ?? 0,
      a[i * 3 + 1] ?? 0,
      a[i * 3 + 2] ?? 0,
    ];
    const hpEmpty = S.hpEmptyMm[i] ?? -1;
    out.push({
      lane: i,
      runnerId: e.runnerId,
      place: S.place[i] ?? 0,
      finishMilli: finished ? (S.finishMilli[i] ?? 0) : null,
      timeTicks: finished ? (S.timeTicks[i] ?? 0) : null,
      marginMm: finished ? Math.max(0, S.marginMm[i] ?? 0) : null,
      vFinishMms: finished ? (S.vFinishMms[i] ?? 0) : null,
      deadHeat: S.deadHeat[i] === 1,
      dnf,
      hpEnd: floorDiv(S.hp[i] ?? 0, 1000),
      energyEnd: S.energy[i] ?? 0,
      durabilityEnd: S.dur[i] ?? 0,
      exhausted: (flags & F_EXHAUSTED) !== 0,
      broken: (flags & F_BROKEN) !== 0,
      ledger: {
        phaseTicks: ph(S.phaseTicks),
        boostTicks: ph(S.boostTicks),
        pulses: S.pulses[i] ?? 0,
        stallTicks: S.stallTicks[i] ?? 0,
        energySpent: S.energySpent[i] ?? 0,
        energyRegen: S.energyRegen[i] ?? 0,
        energyRefunded: S.energyRefunded[i] ?? 0,
        energyFromHeat: S.energyFromHeat[i] ?? 0,
        energyLift: S.energyLift[i] ?? 0,
        energyLeft: S.energy[i] ?? 0,
        overheatTicks: S.overheatTicks[i] ?? 0,
        durabilityLost: S.durabilityLost[i] ?? 0,
        durabilityRepaired: S.durabilityRepaired[i] ?? 0,
        hpEmptyMm: hpEmpty >= 0 ? hpEmpty : null,
        draftTicks: S.draftTicks[i] ?? 0,
        landingLossMms: S.landingLossMms[i] ?? 0,
        jumpsOk: S.jumpsOk[i] ?? 0,
        jumpsFailed: S.jumpsFailed[i] ?? 0,
        detours: S.detours[i] ?? 0,
        skillsActivated: [...(rec.activated[i] ?? [])],
        skillsMissed: [...(rec.missed[i] ?? [])],
      },
    });
    const last = out[out.length - 1];
    // v3 (design7 R1): the flight ledger, a key v1 and v2 never write
    if (F !== null && last !== undefined)
      last.ledger.flight = {
        airTicks: S.airTicks[i] ?? 0,
        flights: S.flights[i] ?? 0,
        dives: S.dives[i] ?? 0,
        grandDives: S.grandDives[i] ?? 0,
        diveGainMm: S.diveGainMm[i] ?? 0,
        hpRested: floorDiv(S.hpRested[i] ?? 0, 1000),
        energyClimb: S.energyClimb[i] ?? 0,
        energyHold: S.energyHold[i] ?? 0,
        noLift: S.noLift[i] ?? 0,
        jumpsCovered: S.jumpsCovered[i] ?? 0,
        passesAir: S.passesAir[i] ?? 0,
        passesDive: S.passesDive[i] ?? 0,
        peakMms: S.peakMms[i] ?? 0,
        apexMax: S.apexMax[i] ?? 0,
        dirtyTicks: S.dirtyTicks[i] ?? 0,
        holdExtraMe: floorDiv(S.holdExtra[i] ?? 0, 1),
        overs: S.overs[i] ?? 0,
        knocks: S.knocks[i] ?? 0,
        falls: S.falls[i] ?? 0,
        belowPlan: S.belowPlan[i] ?? 0,
        style: wingOf(F, A.tables.style[i] ?? 0).style,
        nerveTests: S.nerveTests[i] ?? 0,
        nerveHeld: S.nerveHeld[i] ?? 0,
        towTicks: S.towTicks[i] ?? 0,
        ...(F.lines
          ? {
              lineSwitches: S.lineSwitches[i] ?? 0,
              passesSide: S.passesSide[i] ?? 0,
              doorsClosed: S.doorsClosed[i] ?? 0,
              boxedTicks: S.boxedTicks[i] ?? 0,
              blockedTicks: S.blockedTicks[i] ?? 0,
              lineMm: floorDiv(S.lineMm[i] ?? 0, posPerMm),
            }
          : {}),
        ...(effortCosts(F) ? { hpCost: floorDiv(S.hpCost[i] ?? 0, 1000) } : {}),
      };
  });
  out.sort((a, b) => a.place - b.place);
  return out;
}
