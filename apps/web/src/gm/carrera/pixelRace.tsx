import raceArt from "virtual:race-art";
import type { RaceLabels } from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import { CURRENT_RULESET } from "@falconess/sim";
import { useCallback, useMemo } from "react";
import { simContext } from "../../content/load";
import { looksOf } from "../../race/art/look";
import type { FaceOf, Track, TrackProps } from "../../race/full/track";
import { PixelTrack, useArt, useGpu } from "../../race/pixel/PixelTrack";
import { liveryOf, SimpleFace } from "./Face";
import { SimpleTrack } from "./SimpleTrack";

/** This build brings the runners' art: the site's trial and the private page do (`scripts/race-art-plugin.ts`). */
export const HAS_ART = raceArt !== null;

/**
 * What the full-screen race needs to be drawn with Pixi: the track, the faces, and whether it still
 * gets ready. Without `withArt`, or in a build that does not bring it, the runners are pins.
 */
export function usePixelRace(
  log: RaceLog,
  labels: RaceLabels,
  withArt = HAS_ART,
): { readonly track: Track; readonly face: FaceOf; readonly waits: boolean } {
  const face = useCallback(
    (lane: number, px: number) => (
      <SimpleFace lane={lane} px={px} livery={liveryOf(log, labels, lane)} />
    ),
    [log, labels],
  );
  const gpu = useGpu();
  const art = useMemo(() => {
    if (raceArt === null || !withArt) return undefined;
    const { frames } = simContext(CURRENT_RULESET.version).content;
    return { pack: raceArt, looks: looksOf(raceArt.sheets, log, frames) };
  }, [log, withArt]);
  const sheet = useArt(gpu, art?.pack);
  const waits = gpu === "starting" || (gpu !== "none" && art !== undefined && sheet === undefined);
  const track = useMemo(() => {
    const colours = (lane: number) => liveryOf(log, labels, lane);
    return (props: TrackProps) => (
      <PixelTrack {...props} fallback={SimpleTrack} liveryOf={colours} art={art} />
    );
  }, [log, labels, art]);
  return { track, face, waits };
}
