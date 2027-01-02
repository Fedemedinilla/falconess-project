import {
  activeOverlays,
  altitudeAt,
  type FlightAhead,
  type FlightModel,
  type FlightMoment,
  type FlightOverlay,
  flightOverlays,
  orderAt,
  positionAt,
  type RaceLabels,
  SKILL_WHITE,
  type SkillMoment,
  saidInTheAir,
} from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import { ui } from "../../text/ui";
import { COUNTDOWN_ROWS, countdownAt, uniqueColorsOf } from "../flight/readings";
import { countdownCaption, countdownText, overlayCaption, overlayText } from "../flight/words";
import { runnerName } from "../words";

/**
 * What the full-screen race shows at a row (docs/design/carrera-grafica.md §8), read from the log:
 * the strip with the order and the height of each one, the notice of the moment and how big
 * everything is. Pure: no clock, no page.
 */

// --- names --------------------------------------------------------------------------------------

/** The names the strip, the moments and the sentences say, by lane. */
export const namesOf = (log: RaceLog, labels: RaceLabels): string[] =>
  log.entries.map((e) => runnerName(e, labels));

/** «pasa a C3 de lado» as «pasa a Rival 3 de lado»: this view shows faces, not lane numbers. */
export function named(text: string, names: readonly string[]): string {
  return names.reduce((out, name, lane) => {
    const tag = ui("ui.flight.lane", { lane: lane + 1 });
    return out.replace(new RegExp(`(?<![\\p{L}\\d])${tag}(?!\\d)`, "gu"), () => name);
  }, text);
}

// --- the strip ----------------------------------------------------------------------------------

/** Rows of race two faces take to change places, half before the pass and half after. */
const SWAP_ROWS = 5;

/** Each runner's place, 0 the first, at every whole row. */
export type Places = { readonly rows: number; readonly at: readonly Uint8Array[] };

export function placesOf(model: FlightModel): Places {
  const at = model.tracks.map(() => new Uint8Array(model.rows + 1));
  for (let row = 0; row <= model.rows; row++)
    orderAt(model, row).forEach((lane, place) => {
      const column = at[lane];
      if (column) column[row] = place;
    });
  return { rows: model.rows, at };
}

/**
 * Where her face stands on the strip: 0 the first place, fractional while she changes places. It is
 * the mean of her places around the row, so a pass is halfway just when it happens.
 */
export function slotAt(places: Places, lane: number, row: number): number {
  const column = places.at[lane];
  if (column === undefined) return 0;
  const half = SWAP_ROWS / 2;
  // 11 samples, each between its two rows; past the ends the race holds still
  let sum = 0;
  for (let k = 0; k <= 10; k++) {
    const r = Math.max(0, Math.min(places.rows, row - half + (SWAP_ROWS * k) / 10));
    const i = Math.floor(r);
    const a = column[i] ?? 0;
    sum += a + ((column[i + 1] ?? a) - a) * (r - i);
  }
  return sum / 11;
}

export type Face = {
  /** Places from the left, 0 to n − 1: the last one on the left, the first on the right. */
  readonly x: number;
  /** Her height, 0 to 3 bands. */
  readonly up: number;
};

/** A face at `row`. `still` (reduced motion, a pause): it goes from place to place with no glide. */
export function faceAt(
  model: FlightModel,
  places: Places,
  lane: number,
  row: number,
  still: boolean,
): Face {
  const t = model.tracks[lane];
  const last = model.tracks.length - 1;
  const slot = still ? orderAt(model, row).indexOf(lane) : slotAt(places, lane, row);
  return { x: last - slot, up: t ? Math.max(0, Math.min(3, altitudeAt(t, row))) : 0 };
}

// --- sizes --------------------------------------------------------------------------------------

/** Px of the drawn faces: 32 drawn px, each a whole number of the screen's. */
const FACE_PX = 32;
/** Rows of the face that stand over the line of its height, and the strip's line of places. */
const HEAD_PX = 28;
export const PLACES_PX = 17;

export type Geometry = {
  /** Css px one drawn px takes. */
  readonly unit: number;
  readonly face: number;
  /** Css px a band lifts a face. */
  readonly step: number;
  /** The strip's height, without the notch. */
  readonly strip: number;
};

/** How big the strip is on a screen of `w` × `h` css px. */
export function geometry(w: number, h: number, dpr: number): Geometry {
  const side = Math.min(w, h * 0.9);
  const unit = Math.max(1, Math.round((side / 276) * dpr) / dpr);
  const step = Math.round(Math.max(h < 480 ? 6 : 8, side / 46));
  return {
    unit,
    face: FACE_PX * unit,
    step,
    strip: Math.round(HEAD_PX * unit + step * 3 + PLACES_PX + 4),
  };
}

// --- the moment ---------------------------------------------------------------------------------

/** What is said of a runner along the race; a skill let go at her impact, on the way down. */
export const overlaysOf = (
  log: RaceLog,
  model: FlightModel,
  lane: number,
  skills: readonly SkillMoment[],
  labels: RaceLabels,
): FlightOverlay[] =>
  flightOverlays(
    log,
    model,
    lane,
    saidInTheAir(skills, model.tracks),
    uniqueColorsOf(log, labels)[lane] ?? SKILL_WHITE,
  );

/** Rows from the fold of her wings on where only the speed shows: 2 s of race. */
export const DIVE_ROWS = 30;
const isDive = (o: FlightOverlay) => o.id === "grandDive" || o.id === "dive";

/** She is in the dive the screen empties for. */
export const divingAt = (overlays: readonly FlightOverlay[], row: number): boolean =>
  overlays.some((o) => isDive(o) && row >= o.t0 && row < o.t0 + DIVE_ROWS);

export type NoticeLook = "plain" | "grand" | "unique" | "gold" | "white";
export type Notice = {
  /** The same one while it lasts: a new one comes in, the same one stays. */
  readonly key: string;
  readonly look: NoticeLook;
  /** The big line, "" when only the detail shows. */
  readonly title: string;
  readonly detail: string;
  /** The detail is the countdown to her takeoff. */
  readonly countdown: boolean;
  /** The sentence that explains it, for «Datos»; "" when it has none. */
  readonly caption: string;
  /** The same sentence said once, for a screen reader: a countdown says where it started. */
  readonly spoken: string;
};

function lookOf(o: FlightOverlay): NoticeLook {
  if (o.id === "skillUnique") return "unique";
  if (o.id === "skillGold") return "gold";
  if (o.id === "skill") return "white";
  return o.kind === "grand" ? "grand" : "plain";
}

/**
 * One notice at a time with one line of detail, out of the banners and chips of today. Three rules of
 * this view: during the great dive nothing but a skill of hers covers its name, the impact takes away
 * what was said on the way down, and what a passive adds to the dive waits for the name of a skill.
 */
export function noticeAt(
  overlays: readonly FlightOverlay[],
  ahead: readonly FlightAhead[],
  model: FlightModel,
  lane: number,
  row: number,
  names: readonly string[],
): Notice | null {
  const hit = overlays.filter((o) => o.id === "peak" && o.t0 <= row).at(-1)?.t0 ?? -1;
  const shown = overlays.filter(
    (o) => !(o.t0 <= hit && (isDive(o) || o.id === "kickShort" || o.id === "noKick")),
  );
  const on = (o: FlightOverlay) => row >= o.t0 && row < o.t1;
  const grand = shown.some((o) => o.kind === "grand" && on(o));
  const said = shown.some((o) => o.skill !== undefined && o.id !== "skillDive" && on(o));
  const { banner, chip } = activeOverlays(
    shown.filter(
      (o) =>
        !(grand && o.kind !== "grand" && o.skill === undefined) && !(said && o.id === "skillDive"),
    ),
    row,
  );
  const next = countdownAt(ahead, row);
  const her = model.tracks[lane];
  const left = (at: number) =>
    next && her ? Math.max(0, next.atMm - positionAt(her, Math.max(0, at))) : 0;
  const explained = [banner, chip].filter((o) => o !== null && overlayCaption(o) !== "");
  // the latest of the two, as the caption of today
  const told = explained.sort((a, b) => (b?.t0 ?? 0) - (a?.t0 ?? 0))[0];
  const fallback = told ? overlayCaption(told) : "";
  const counted = next ? countdownCaption(next, left(row)) : "";
  const detail = next ? countdownText(next, left(row)) : chip ? overlayText(chip) : "";
  if (banner === null && detail === "") return null;
  return {
    key: [
      banner ? `${banner.id}@${banner.t0}` : "",
      next ? next.tick : chip ? `${chip.id}@${chip.t0}` : "",
    ].join("|"),
    look: banner ? lookOf(banner) : "plain",
    title: banner ? named(overlayText(banner), names) : "",
    detail: named(detail, names),
    countdown: next !== undefined,
    caption: named(counted || fallback, names),
    spoken: named(
      (next ? countdownCaption(next, left(next.tick - COUNTDOWN_ROWS)) : "") || fallback,
      names,
    ).replace(/<\/?b>/g, ""),
  };
}

// --- the bar ------------------------------------------------------------------------------------

/** Rows from one of her moments a finger on the bar falls into. */
const SNAP_ROWS = 7;

/** The row a finger on the bar lands on: the nearest of her moments when it is close to one. */
export function snapRow(moments: readonly FlightMoment[], lane: number, row: number): number {
  let best = row;
  let far = SNAP_ROWS;
  for (const m of moments) {
    const d = Math.abs(m.tick - row);
    if (m.lane === lane && d < far) [best, far] = [m.tick, d];
  }
  return best;
}
