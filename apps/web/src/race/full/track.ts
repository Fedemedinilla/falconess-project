import type { CameraMode, FlightModel, RaceLabels } from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import type { ComponentType, ReactNode, Ref } from "react";
import type { RaceClock } from "./clock";

/** What the page asks the track for. Px from the track's top left corner. */
export type TrackHandle = {
  /** The runner drawn at a point, −1 when none. */
  readonly laneAt: (x: number, y: number) => number;
  /** Where the bars of a runner hang: under her feet. Null when she is out of the picture. */
  readonly feetOf: (lane: number) => { readonly x: number; readonly y: number } | null;
  /** The press that ends in this click was not a tap (her head turned). Said once. */
  readonly dragged?: () => boolean;
};

/**
 * The hole the race is drawn in, as big as the screen. It listens to `clock.onFrame` and draws the
 * instant it is given; the strip, the notices and the controls go over it.
 */
export type TrackProps = {
  readonly log: RaceLog;
  readonly model: FlightModel;
  readonly labels: RaceLabels;
  readonly clock: RaceClock;
  /** The runner it follows. Changing her is a cut. */
  readonly focus: number;
  /** The camera she chose. Changing it is a cut. */
  readonly camera: CameraMode;
  readonly reduced: boolean;
  /** Px the strip covers above and the controls below, or on the right: she is framed clear of them. */
  readonly top: number;
  readonly bottom: number;
  readonly right: number;
  readonly handle: Ref<TrackHandle>;
};
export type Track = ComponentType<TrackProps>;

/** The face of a runner, `px` css px wide and tall. Decorative: her name is always next to it. */
export type FaceOf = (lane: number, px: number) => ReactNode;
