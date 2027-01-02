import { RACE_ROWS_PER_SECOND } from "@falconess/race-view";
import { type ReactNode, useMemo } from "react";
import { flushSync } from "react-dom";
import mobile from "../../mobile/Mobile.module.css";
import { rememberCamera, startCamera } from "../../race/camera";
import { REPLAY_TICKS_PER_SECOND } from "../../race/clock";
import { FlightReplay } from "../../race/flight/FlightReplay";
import { FullRace } from "../../race/full/FullRace";
import { pageLabels } from "../../race/RaceReplay";
import { rememberSpeed, startSpeed } from "../../race/speed";
import { cx } from "../../ui/cx";
import { HAS_ART, usePixelRace } from "../carrera/pixelRace";
import type { Race } from "./race";
import type TEXT from "./text.json";

type TextKey = keyof typeof TEXT.es;

/** What draws the race: the game's view of today, Pixi, or the view that replaces Pixi without it. */
export type Drawer = "today" | "pixi" | "backup";

/** A race on the page, playing. Read at every frame, so nothing here makes the browser lay out. */
export type Playing = {
  /** What has to stay in sight. */
  readonly stage: HTMLElement;
  readonly row: () => number;
  readonly seek: (row: number) => void;
  /** The size it is drawn at: another one is another measurement. */
  readonly size: () => string;
  /** Which view is on, as the page says it. */
  readonly shown: () => string;
  readonly drawer: Drawer;
  /** Who draws it is no longer who did at the start. */
  readonly changed: () => boolean;
  readonly stop: () => void;
};

/** A way of drawing the race. A new one is one more entry of `VIEWS`. */
export type View = {
  readonly id: string;
  readonly label: TextKey;
  /** Its name in the report. */
  readonly name: TextKey;
  readonly rowsPerSecond: number;
  /** It is played, and measured, on the whole screen. */
  readonly full: boolean;
  readonly draw: (race: Race) => ReactNode;
  /** Starts the race mounted inside `root` at `row`, at ×1. Undefined while it gets ready. */
  readonly play: (root: HTMLElement, row: number) => Playing | undefined;
};

function find<T extends HTMLElement>(root: HTMLElement, id: string, type: new () => T): T {
  const el = root.querySelector(`#fps-${id}`);
  if (!(el instanceof type)) throw new Error(`the race has no #fps-${id}`);
  return el;
}

/** The buttons and the bar of a race: both views have the same ones, and do not know it is us. */
function hands(root: HTMLElement) {
  const tap = (id: string) => {
    const button = find(root, id, HTMLButtonElement);
    if (button.getAttribute("aria-pressed") !== "true") flushSync(() => button.click());
  };
  return {
    tap,
    /** The races keep the speed tapped for the next one: the one chosen before stays kept. */
    atNormalSpeed: () => {
      const kept = startSpeed([0.5, 2, 4]);
      tap("vuelo-x1");
      if (kept !== undefined) rememberSpeed(kept);
    },
    seek: (row: number) => {
      const slider = find(root, "tiempo", HTMLInputElement);
      // React hears an input only when its own setter did not write the value
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(
        slider,
        String(row),
      );
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    },
  };
}

/** The game's race view of today. */
const flight = (cam: "side" | "fpv", label: TextKey, name: TextKey): View => ({
  id: cam,
  label,
  name,
  rowsPerSecond: REPLAY_TICKS_PER_SECOND,
  full: false,
  draw: ({ log }) => <FlightReplay log={log} labels={pageLabels()} idPrefix="fps" />,
  play: (root, from) => {
    const { tap, atNormalSpeed, seek } = hands(root);
    tap(`vista-${cam}`);
    atNormalSpeed();
    tap("vuelo-salida");
    seek(from);
    const box = find(root, "vuelo", HTMLDivElement);
    const canvas = find(root, "vuelo-lienzo", HTMLCanvasElement);
    const cams = ["side", "fpv"].map((c) => find(root, `vista-${c}`, HTMLButtonElement));
    return {
      stage: canvas,
      row: () => Number(box.dataset.row),
      seek,
      size: () => `${canvas.width} × ${canvas.height}`,
      shown: () => cams.find((b) => b.getAttribute("aria-pressed") === "true")?.id ?? "",
      drawer: "today",
      changed: () => false,
      stop: () => undefined,
    };
  },
});

const nothing = () => undefined;
/** The full-screen race as `#carrera` shows it, without what comes after. */
function PixelRace({ race: { log }, art }: { race: Race; art: boolean }) {
  const labels = useMemo(pageLabels, []);
  const { track, face, waits } = usePixelRace(log, labels, art);
  return (
    <div className={cx(mobile.app, mobile.appContents)}>
      <FullRace
        log={log}
        labels={labels}
        idPrefix="fps"
        track={track}
        face={face}
        ready={!waits}
        stage="race"
        onEnd={nothing}
        onSkip={nothing}
        result={null}
        onAgain={nothing}
        onContinue={nothing}
      />
    </div>
  );
}

/** The full-screen race drawn with Pixi, with the camera that follows her. */
const pixel = (id: string, art: boolean, label: TextKey, name: TextKey): View => ({
  id,
  label,
  name,
  rowsPerSecond: RACE_ROWS_PER_SECOND,
  full: true,
  draw: (race) => <PixelRace race={race} art={art} />,
  play: (root, from) => {
    const track = root.querySelector<HTMLElement>("[data-pista]");
    const canvas = track instanceof HTMLCanvasElement ? track : track?.querySelector("canvas");
    if (!canvas || find(root, "vuelo-salida", HTMLButtonElement).disabled) return undefined;
    // a lost context comes back, or gives way, within three seconds (`race/pixel/gpu.ts`)
    if (canvas.getContext("webgl2")?.isContextLost()) return undefined;
    const { tap, atNormalSpeed, seek } = hands(root);
    tap("vuelo-salida");
    atNormalSpeed();
    const kept = startCamera();
    tap("camara-seguimiento");
    rememberCamera(kept);
    seek(from);
    const stage = root.querySelector<HTMLElement>("#fps-vuelo");
    if (stage === null) return undefined;
    // without its context the picture stands still while the race goes on, and every frame is free
    let lost = false;
    const onLost = () => {
      lost = true;
    };
    canvas.addEventListener("webglcontextlost", onLost);
    const cams = ["seguimiento", "televisiva"].flatMap(
      (c) => root.querySelector<HTMLButtonElement>(`#fps-camara-${c}`) ?? [],
    );
    return {
      stage,
      row: () => Number(canvas.dataset.row),
      seek,
      // its canvas changes in a close-up; the screen it fills does not
      size: () => `${stage.clientWidth} × ${stage.clientHeight}`,
      shown: () => cams.find((b) => b.getAttribute("aria-pressed") === "true")?.id ?? "",
      drawer: track?.dataset.pista === "pixi" ? "pixi" : "backup",
      changed: () => lost || !canvas.isConnected,
      stop: () => canvas.removeEventListener("webglcontextlost", onLost),
    };
  },
});

const TRACK = pixel("pista", false, "view.track", "name.track");
const TODAY = [
  flight("side", "view.side", "name.side"),
  flight("fpv", "view.fpv", "name.fpv"),
] as const;
/** The first one is the one the page opens with. */
export const VIEWS: readonly [View, ...View[]] = HAS_ART
  ? [pixel("corredoras", true, "view.runners", "name.runners"), TRACK, ...TODAY]
  : [TRACK, ...TODAY];
