import {
  altitudeAt,
  energyAt,
  type FlightAhead,
  type FlightModel,
  type FlightTrack,
  hpAt,
  type Livery,
  type MomentCat,
  FLIGHT_PHASE as PH,
  phaseAt,
  type RaceLabels,
  rowOf,
  SKILL_WHITE,
  speedAt,
} from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import { distanceOfLength, flightOf, getRuleset } from "@falconess/sim";
import { formatFixed } from "../../text/format";
import { kmh, mps, wholeMetres } from "../../text/shown";
import { ui } from "../../text/ui";
import { bandLow, bandName } from "./words";

/** What the race views that read a flight log say in the same words, whatever they draw it with. */

export const REPLAY_SPEEDS = [0.5, 1, 2, 4] as const;
export type ReplaySpeed = (typeof REPLAY_SPEEDS)[number];
/** «×0,5», «×2». */
export const speedText = (v: number): string =>
  ui("ui.flight.speed.n", { n: formatFixed(v * 10, 10, v < 1 ? 1 : 0) });

export const MOMENT_CATS: readonly MomentCat[] = ["all", "tk", "fi", "dv", "pa"];
export const MOMENT_COLOR: Readonly<Record<MomentCat, string>> = {
  all: "#ffc83d",
  tk: "#35e0ff",
  fi: "#ff5468",
  dv: "#b48cff",
  pa: "#78e6ff",
};

/** The race's distance on its ruleset (v3: Sprint, Milla, Media, Larga), or null. */
function distanceOf(log: RaceLog): string | null {
  try {
    const F = flightOf(getRuleset(log.rulesetVersion));
    return F === null ? null : distanceOfLength(F, log.geometry.lengthMm);
  } catch {
    return null;
  }
}

/** «Sprint · letra A», the race's distance with her letter in it; null without one. */
export function distanceText(log: RaceLog, lane: number): string | null {
  const id = distanceOf(log);
  if (id === null) return null;
  const distance = ui(`ui.flight.distance.${id}`);
  const letter = log.entries[lane]?.distanceAptitude;
  return letter
    ? ui("ui.flight.pre.distance.value", { distance, letter })
    : ui("ui.flight.pre.distance.none", { distance });
}

/** Her flight plan in a sentence: «despega a 650 m hacia la banda del techo y baja a 800 m». */
export function planText(log: RaceLog, lane: number): string {
  const plan = log.derived[lane]?.flightPlan ?? [];
  if (plan.length === 0) return ui("ui.flight.pre.plan.none");
  return plan
    .map((p) =>
      ui(p.cornisa ? "ui.flight.pre.plan.cornisa" : "ui.flight.pre.plan.item", {
        a: wholeMetres(p.aMm),
        b: wholeMetres(p.bMm),
        band: bandLow(p.band),
      }),
    )
    .join("; ");
}

/** Rows before a takeoff its countdown starts at (3 s of race). */
export const COUNTDOWN_ROWS = 45;
/** The takeoff whose countdown runs at `row`, if any. */
export const countdownAt = (ahead: readonly FlightAhead[], row: number): FlightAhead | undefined =>
  ahead.find((a) => a.tick > row && a.tick - row <= COUNTDOWN_ROWS);

/**
 * Her escudería's color for her unique's glow: the livery's primary, or its secondary when the
 * primary is too dark to show on the dark stage.
 */
function brightOf(l: Livery | undefined): string {
  if (l === undefined) return SKILL_WHITE;
  const n = Number.parseInt(l.primary.slice(1, 7), 16);
  const lum = (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
  return lum >= 90 ? l.primary : l.secondary;
}

/** The color each runner's unique glows in, by lane. */
export const uniqueColorsOf = (log: RaceLog, labels: RaceLabels): string[] =>
  log.entries.map((e) =>
    brightOf(e.falconessId === null ? undefined : labels.sponsorLivery(e.falconessId)),
  );

/** How a reading sounds: good for her, bad for her, or neither. */
export type Tone = "good" | "bad" | "";
type Reading = { readonly note: string; readonly tone: Tone };

/** The six readings of a runner at one row, worded; every number is the log's. */
export type Readings = {
  readonly speed: Reading & { readonly value: number };
  /** `band`: the one the log has her in, 0 to 3. */
  readonly alt: { readonly band: number; readonly text: string; readonly note: string };
  /** 0 to 100, unrounded. */
  readonly energy: number;
  readonly air: Reading & { readonly text: string };
  /**
   * `hit`: what the hit of the last second took off the bar, shrinking. `told`: the note is about
   * her, not what the bar means.
   */
  readonly hp: Reading & { readonly pct: number; readonly hit: number; readonly told: boolean };
  readonly kick: Reading & { readonly text: string; readonly pct: number; readonly told: boolean };
};

/** 0 to 100 of her energy at `row`. */
export const energyPct = (log: RaceLog, t: FlightTrack, row: number): number =>
  Math.max(
    0,
    Math.min(
      100,
      (100 * energyAt(t, row)) / Math.max(1, (log.entries[t.lane]?.energy ?? 100) * 1000),
    ),
  );

/** 0 to 100 of her body at `row`. */
export const hpPct = (t: FlightTrack, row: number): number =>
  Math.max(0, Math.min(100, hpAt(t, row) / 10));
/** Under this share her body's bar turns red. */
export const HP_LOW_PCT = 15;

export function readingsAt(log: RaceLog, t: FlightTrack, row: number): Readings {
  const b = rowOf(t.band, row);
  const ph = phaseAt(t, row);
  const boosting = rowOf(t.boosting, row) !== 0;
  const before = [...t.events].reverse();
  const tk = before.find((e) => e.kind === "takeoff" && e.tick <= row);
  let speed: Reading = {
    note: ui(
      b > 0 || ph === PH.jump
        ? "ui.flight.hud.speed.air"
        : boosting
          ? "ui.flight.hud.speed.boost"
          : "ui.flight.hud.speed.ground",
    ),
    tone: "",
  };
  if (ph === PH.dive) speed = { note: ui("ui.flight.hud.speed.dive"), tone: "good" };
  else if (ph === PH.surge) speed = { note: ui("ui.flight.hud.speed.surge"), tone: "good" };
  else if (ph === PH.climb && tk?.kind === "takeoff" && tk.vAfterMms < tk.vMms)
    speed = {
      note: ui("ui.flight.hud.speed.launch", { v: mps(tk.vMms - tk.vAfterMms) }),
      tone: "bad",
    };
  else if (ph === PH.stumble) speed = { note: ui("ui.flight.hud.speed.noDive"), tone: "bad" };

  const altText =
    ph === PH.jump
      ? ui("ui.flight.hud.alt.jump")
      : bandName(Math.round(Math.max(0, Math.min(3, altitudeAt(t, row)))));
  const altNote =
    ph === PH.climb
      ? ui("ui.flight.hud.alt.climb")
      : ph === PH.dive
        ? ui("ui.flight.hud.alt.dive")
        : ph === PH.falling
          ? ui("ui.flight.hud.alt.falling")
          : ph === PH.knocked
            ? ui("ui.flight.hud.alt.knocked")
            : b > 0
              ? ui("ui.flight.hud.alt.line", { line: ui(`ui.flight.line.${rowOf(t.line, row)}`) })
              : ph === PH.jump
                ? ui("ui.flight.hud.alt.inJump")
                : ui("ui.flight.hud.alt.none");

  let air: Readings["air"] = {
    text: "—",
    note: ui(ph === PH.jump ? "ui.flight.hud.air.jump" : "ui.flight.hud.air.ground"),
    tone: "",
  };
  if (b > 0 || ph === PH.dive) {
    if (rowOf(t.dirty, row))
      air = {
        text: ui("ui.flight.hud.air.dirty"),
        note: ui("ui.flight.hud.air.dirty.x"),
        tone: "bad",
      };
    else if (rowOf(t.drafting, row))
      air = { text: ui("ui.flight.hud.air.tow"), note: ui("ui.flight.hud.air.tow.x"), tone: "" };
    else if (tk?.kind === "takeoff")
      air = {
        text: ui("ui.flight.hud.air.pct", {
          sign: tk.airPm >= 0 ? "+" : "−",
          pct: formatFixed(Math.abs(tk.airPm), 10, 1),
        }),
        note: ui(tk.airPm >= 0 ? "ui.flight.hud.air.clean" : "ui.flight.hud.air.rough"),
        tone: tk.airPm >= 0 ? "good" : "bad",
      };
  }

  // body: the hit of the last second, else what the bar means
  const pct = hpPct(t, row);
  const hit = before.find((e) => e.kind === "hpHit" && e.tick <= row && row - e.tick <= 30);
  const hpMax = Math.max(1, log.derived[t.lane]?.hpMax ?? 1);
  const exhausted = log.results.find((r) => r.lane === t.lane)?.exhausted === true;
  let hp: Readings["hp"] = {
    pct,
    note: ui("ui.flight.hud.hp.idle"),
    tone: "",
    hit: 0,
    told: false,
  };
  if (hit?.kind === "hpHit")
    hp = {
      pct,
      note: ui("ui.flight.hud.hp.hit", {
        hp: Math.max(1, Math.round(hit.hp / 1000)),
        cause: ui(`ui.flight.hit.${hit.cause}`),
      }),
      tone: "bad",
      hit: ((100 * hit.hp) / hpMax) * (1 - (row - hit.tick) / 30),
      told: true,
    };
  else if (t.finishRow <= row && exhausted)
    hp = { ...hp, note: ui("ui.flight.hud.hp.exhausted"), told: true };
  else if (pct <= 0) hp = { ...hp, note: ui("ui.flight.hud.hp.empty"), tone: "bad", told: true };

  // the kick on low hp: her last sprintPlan
  const kp = before.find((e) => e.kind === "sprintPlan" && e.tick <= row);
  let kick: Readings["kick"] = {
    text: ui("ui.flight.hud.kick.none"),
    note: ui("ui.flight.hud.kick.wait"),
    tone: "",
    pct: 100,
    told: false,
  };
  if (kp?.kind === "sprintPlan") {
    const k = kp.kickPm ?? 1000;
    kick = {
      text:
        k >= 1000
          ? ui("ui.flight.hud.kick.full")
          : ui("ui.flight.hud.kick.pct", { pct: Math.round(k / 10) }),
      note:
        k >= 1000
          ? ui("ui.flight.hud.kick.full.x")
          : k === 0
            ? ui("ui.flight.hud.kick.zero.x")
            : ui("ui.flight.hud.kick.short.x", { pct: Math.round((100 * kp.hp) / hpMax) }),
      tone: k >= 1000 ? "good" : "bad",
      pct: Math.min(100, k / 10),
      told: true,
    };
  }
  return {
    speed: { ...speed, value: kmh(speedAt(t, row)) },
    alt: { band: b, text: altText, note: altNote },
    energy: energyPct(log, t, row),
    air,
    hp,
    kick,
  };
}

/** The first row her position reaches the final straight (the race's last one if never). */
export function finalRowOf(model: FlightModel, t: FlightTrack): number {
  const i = t.posMm.findIndex((mm) => mm >= model.finalStartMm);
  if (i <= 0) return i < 0 ? model.rows : 0;
  const [r0, r1] = [t.posRows[i - 1] ?? 0, t.posRows[i] ?? 0];
  const [p0, p1] = [t.posMm[i - 1] ?? 0, t.posMm[i] ?? 0];
  return r0 + ((r1 - r0) * (model.finalStartMm - p0)) / Math.max(1, p1 - p0);
}
