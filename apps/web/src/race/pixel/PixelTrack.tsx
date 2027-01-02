import { type Livery, runnersPlan, trackPath } from "@falconess/race-view";
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { RaceArt, RunnerLook } from "../art/look";
import type { Track, TrackProps } from "../full/track";
import { type GpuState, gpuState, subscribeGpu } from "./gpu";
import { TrackScene } from "./scene";
import { type ArtSheet, openArt } from "./sheet";
import {
  cameraIn,
  drawnSpots,
  handleOf,
  markSpots,
  planOf,
  type Spot,
  shownAt,
  spotsAt,
} from "./spots";

/** The session's video card, started by the first one who asks: the card before the race waits for it. */
export const useGpu = (): GpuState => useSyncExternalStore(subscribeGpu, gpuState);

export type PixelTrackProps = TrackProps & {
  /** Without a video card, this draws the race. */
  readonly fallback: Track;
  /** Her colours, by lane. */
  readonly liveryOf: (lane: number) => Livery;
  /** The art of the race and who wears what; without it, pins in her colours. */
  readonly art?: { readonly pack: RaceArt; readonly looks: readonly RunnerLook[] } | undefined;
};

/** The sheet of `pack` on the video card: `undefined` while it loads, null when it cannot be used. */
export function useArt(gpu: GpuState, pack: RaceArt | undefined): ArtSheet | null | undefined {
  const [got, setGot] = useState<{ gpu: GpuState; pack: RaceArt; sheet: ArtSheet | null }>();
  useEffect(() => {
    if (pack === undefined || typeof gpu === "string") return;
    let gone = false;
    openArt(gpu, pack).then((sheet) => {
      if (!gone) setGot({ gpu, pack, sheet });
    });
    return () => {
      gone = true;
    };
  }, [gpu, pack]);
  return got?.gpu === gpu && got.pack === pack ? got.sheet : undefined;
}

/**
 * The race drawn with Pixi (ADR-0056). It holds no time and no state of its own: every frame of the
 * clock is a picture of that row, so going back, jumping and playing give the same one. The canvas
 * is the session's: it is put in and taken out, never closed.
 */
export function PixelTrack({ fallback: Fallback, liveryOf, art, ...props }: PixelTrackProps) {
  const gpu = useGpu();
  const sheet = useArt(gpu, art?.pack);
  // drawings that came out different from the package would be the wrong colours everywhere
  if (gpu === "none" || (art !== undefined && sheet === null)) return <Fallback {...props} />;
  const waits = art !== undefined && !sheet;
  return (
    <Picture
      {...props}
      gpu={waits ? "starting" : gpu}
      liveryOf={liveryOf}
      sheet={sheet ?? null}
      looks={art?.looks}
    />
  );
}

const BOX = {
  display: "block",
  width: "100%",
  height: "100%",
  overflow: "hidden",
  // the sky, until the first picture
  background: "#8cc8fc",
} as const;

type PictureProps = TrackProps & {
  gpu: Exclude<GpuState, "none">;
  liveryOf: (l: number) => Livery;
  sheet: ArtSheet | null;
  looks: readonly RunnerLook[] | undefined;
};

function Picture(props: PictureProps) {
  const { log, model, clock, focus, camera, top, bottom, right, handle, gpu, liveryOf } = props;
  const { sheet, looks, reduced } = props;
  const box = useRef<HTMLSpanElement>(null);
  const spots = useRef<Spot[]>([]);
  const path = useMemo(() => trackPath(log.geometry), [log]);
  const plan = useMemo(
    () => planOf(log, model, path, focus, camera),
    [log, model, path, focus, camera],
  );
  const [scene, setScene] = useState<TrackScene | null>(null);
  useImperativeHandle(handle, () => handleOf(() => spots.current), []);

  const crew = useMemo(
    () =>
      sheet && looks ? runnersPlan(plan.stage, sheet.art.sheets, looks, plan.stage.followed) : null,
    [plan, sheet, looks],
  );
  // one scene per race and canvas, freed with them
  useLayoutEffect(() => {
    const el = box.current;
    if (el === null || gpu === "starting") return;
    const made = new TrackScene(
      gpu,
      log,
      path,
      model.tracks.map((t) => liveryOf(t.lane)),
      sheet && looks ? { sheet, looks } : null,
    );
    el.append(gpu.canvas);
    setScene(made);
    return () => {
      made.destroy();
      gpu.canvas.remove();
    };
  }, [gpu, log, path, model, liveryOf, sheet, looks]);

  useLayoutEffect(() => {
    const el = box.current;
    if (el === null || scene === null || gpu === "starting") return;
    const { canvas } = gpu;
    let fresh = true;
    let again = 0;
    const draw = (state = clock.state) => {
      // WebKit keeps the picture before the last one on the screen until there is another: with the
      // race stopped nobody would draw it, so the last one goes twice
      cancelAnimationFrame(again);
      again = requestAnimationFrame(() => {
        again = requestAnimationFrame(() => paint(clock.state));
      });
      paint(state);
    };
    const paint = (state: typeof clock.state) => {
      const { clientWidth: w, clientHeight: h } = el;
      // the page may open in a frame with no size yet (ADR-0056): the observer calls again
      if (w === 0 || h === 0) return;
      const { cam, px } = cameraIn(plan, state, w, h, { top, bottom, right });
      const width = 2 * Math.ceil(w / px / 2);
      const height = 2 * Math.ceil(h / px / 2);
      scene.resize(width, height);
      // its size, never a scale: WebKit smooths a canvas that a transform enlarges
      canvas.style.width = `${width * px}px`;
      canvas.style.height = `${height * px}px`;
      const seen = spotsAt(plan, cam, state.row);
      const moment = { row: state.row, since: clock.since, still: reduced };
      if (fresh) scene.warm(plan, cam, moment, seen, crew);
      const drawn = scene.draw(plan, cam, moment, seen, crew);
      if (fresh && !gpu.gl.isContextLost()) {
        fresh = false;
        if (scene.blank()) gpu.fail();
      }
      spots.current = shownAt(drawnSpots(seen, drawn, cam), px);
      markSpots(canvas, state.row, spots.current);
    };
    const offClock = clock.onFrame(draw);
    const offBack = gpu.onBack(() => {
      fresh = true;
      draw();
    });
    const sized = new ResizeObserver(() => draw());
    sized.observe(el);
    return () => {
      cancelAnimationFrame(again);
      offClock();
      offBack();
      sized.disconnect();
    };
  }, [scene, gpu, clock, plan, crew, top, bottom, right, reduced]);

  return <span ref={box} data-pista="pixi" style={BOX} />;
}
