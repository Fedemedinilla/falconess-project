import { type Livery, trackPath } from "@falconess/race-view";
import {
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Track, TrackProps } from "../full/track";
import { type GpuState, gpuState, subscribeGpu } from "./gpu";
import { TrackScene } from "./scene";
import { cameraIn, handleOf, markSpots, planOf, type Spot, shownAt, spotsAt } from "./spots";

/** The session's video card, started by the first one who asks: the card before the race waits for it. */
export const useGpu = (): GpuState => useSyncExternalStore(subscribeGpu, gpuState);

export type PixelTrackProps = TrackProps & {
  /** Without a video card, this draws the race. */
  readonly fallback: Track;
  /** Her colours, by lane. */
  readonly liveryOf: (lane: number) => Livery;
};

/**
 * The race drawn with Pixi (ADR-0056). It holds no time and no state of its own: every frame of the
 * clock is a picture of that row, so going back, jumping and playing give the same one. The canvas
 * is the session's: it is put in and taken out, never closed.
 */
export function PixelTrack({ fallback: Fallback, liveryOf, ...props }: PixelTrackProps) {
  const gpu = useGpu();
  if (gpu === "none") return <Fallback {...props} />;
  return <Picture {...props} gpu={gpu} liveryOf={liveryOf} />;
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
};

function Picture(props: PictureProps) {
  const { log, model, clock, focus, camera, top, bottom, right, handle, gpu, liveryOf } = props;
  const box = useRef<HTMLSpanElement>(null);
  const spots = useRef<Spot[]>([]);
  const path = useMemo(() => trackPath(log.geometry), [log]);
  const plan = useMemo(
    () => planOf(log, model, path, focus, camera),
    [log, model, path, focus, camera],
  );
  const [scene, setScene] = useState<TrackScene | null>(null);
  useImperativeHandle(handle, () => handleOf(() => spots.current), []);

  // one scene per race and canvas, freed with them
  useLayoutEffect(() => {
    const el = box.current;
    if (el === null || gpu === "starting") return;
    const made = new TrackScene(
      gpu,
      log,
      path,
      model.tracks.map((t) => liveryOf(t.lane)),
    );
    el.append(gpu.canvas);
    setScene(made);
    return () => {
      made.destroy();
      gpu.canvas.remove();
    };
  }, [gpu, log, path, model, liveryOf]);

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
      if (fresh) scene.warm(plan, cam, state.row, seen);
      scene.draw(plan, cam, state.row, seen);
      if (fresh && !gpu.gl.isContextLost()) {
        fresh = false;
        if (scene.blank()) gpu.fail();
      }
      spots.current = shownAt(seen, px);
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
  }, [scene, gpu, clock, plan, top, bottom, right]);

  return <span ref={box} data-pista="pixi" style={BOX} />;
}
