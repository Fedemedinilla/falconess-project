import type { Frame, RaceArtManifest, RaceArtSheets, RaceLog } from "@falconess/schema";

/** What decides how a runner looks: her id (null for a rival) and the frame she races with. */
export type RunnerWear = {
  falconessId: string | null;
  frame: Pick<Frame, "id" | "style" | "manufacturer">;
};

/** Ids of the tables of the package (ADR-0057) to draw one runner with. */
export type RunnerLook = {
  body: string;
  /** The wing of the drawings. */
  wing: string;
  run: string;
  /** Null: a common body has no dive of its own. */
  dive: string | null;
  fire: string;
  palette: string;
  facePalette: string;
  /** What could not be drawn as asked, so that a check or a tester can tell. */
  standIns: readonly ("body" | "wing" | "maker")[];
};

/** An art package in the page (ADR-0057): what the files say, and where the drawings are. */
export type RaceArt = {
  manifest: RaceArtManifest;
  sheets: RaceArtSheets;
  /** The sheet of the runners, as an address the page already has. */
  runners: string;
};

const has = Object.hasOwn;

/**
 * The look of a runner, always one the package can draw (ADR-0057, note of 2026-12-31). A frame
 * without its own wing takes the one of its style. A rival, or a Falconess without a look, is the
 * common body of that wing with the colours of the frame's maker. A Falconess with a look keeps her
 * body, and with it the only wing she is drawn with, whatever frame she wears.
 */
export function runnerLook(sheets: RaceArtSheets, { falconessId, frame }: RunnerWear): RunnerLook {
  const standIns: ("body" | "wing" | "maker")[] = [];
  const own = has(sheets.wings.frames, frame.id) ? sheets.wings.frames[frame.id] : undefined;
  const asked = own ?? sheets.wings.styles[frame.style];

  const look =
    falconessId !== null && has(sheets.looks, falconessId) ? sheets.looks[falconessId] : undefined;
  if (look) {
    if (own !== look.wing) standIns.push("wing");
    const { body, wing, run, dive, fire } = look;
    return { body, wing, run, dive, fire, palette: body, facePalette: `face/${body}`, standIns };
  }

  if (falconessId !== null) standIns.push("body");
  if (own === undefined) standIns.push("wing");
  const maker = has(sheets.makers, frame.manufacturer)
    ? frame.manufacturer
    : Object.keys(sheets.makers)[0];
  if (maker !== frame.manufacturer) standIns.push("maker");
  const rival = sheets.rivals[asked];
  const fire = maker === undefined ? undefined : sheets.makers[maker]?.fire;
  if (!rival || !fire) throw new Error(`race art: no common body for wing "${asked}"`);
  const palette = `${rival.body}/${maker}`;
  return {
    body: rival.body,
    wing: asked,
    run: rival.run,
    dive: null,
    fire,
    palette,
    facePalette: `face/${palette}`,
    standIns,
  };
}

/** The looks of a race, by lane. */
export const looksOf = (
  sheets: RaceArtSheets,
  log: RaceLog,
  frames: ReadonlyMap<string, Frame>,
): RunnerLook[] =>
  log.entries.map(({ falconessId, frameId }) => {
    const frame = frames.get(frameId);
    if (frame === undefined) throw new Error(`race art: no frame "${frameId}"`);
    return runnerLook(sheets, { falconessId, frame });
  });
