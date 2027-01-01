import {
  cameraAt,
  cameraPlan,
  project,
  type RaceCamera,
  raceStage,
  runnerPoint,
  trackPath,
  trackPoint,
} from "@falconess/race-view";
import { useImperativeHandle, useLayoutEffect, useMemo, useRef } from "react";
import type { TrackHandle, TrackProps } from "../../race/full/track";
import { liveryOf } from "./Face";

/** The buffer the camera was framed on: it grows with the screen. */
const FRAME = { width: 234, height: 507 };
/** Edges of the track and of the lanes across it, drawn metres. */
const ACROSS = [-32, -12, 8, 28, 48] as const;
/** Drawn metres between two stripes of the track. */
const STRIPE = 30;
/** A tap this near a runner, css px, is hers. */
const REACH_PX = 34;

type Spot = { lane: number; x: number; y: number; r: number; depth: number };

/**
 * The stand-in for the pixel track: a striped strip of ground and a coloured pin for each runner,
 * drawn with the camera and the stage of race-view. No art of the game: only the harness uses it.
 */
export function SimpleTrack(props: TrackProps) {
  const { log, model, labels, clock, focus, reduced, top, bottom, right, handle } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const spots = useRef<Spot[]>([]);
  const path = useMemo(() => trackPath(log.geometry), [log]);
  const plan = useMemo(() => {
    const player = log.entries.findIndex((e) => e.falconessId !== null);
    return cameraPlan(raceStage(model, path, Math.max(0, player), focus), { reduced });
  }, [log, model, path, focus, reduced]);

  useImperativeHandle(
    handle,
    (): TrackHandle => ({
      laneAt: (x, y) => {
        let best = -1;
        let far = REACH_PX;
        for (const s of spots.current) {
          const d = Math.hypot(s.x - x, s.y - s.r * 2 - y);
          if (d < far) [best, far] = [s.lane, d];
        }
        return best;
      },
      feetOf: (lane) => spots.current.find((s) => s.lane === lane) ?? null,
    }),
    [],
  );

  useLayoutEffect(() => {
    const cv = canvas.current;
    const box = cv?.parentElement;
    const g = cv?.getContext("2d");
    if (!cv || !box || !g) return;
    const draw = (state = clock.state) => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      const free = Math.max(160, h - bottom);
      const wide = Math.max(160, w - right);
      const k = Math.max(wide / 480, Math.min(wide / FRAME.width, free / FRAME.height));
      const cam = cameraAt(plan, state, { width: wide / k, height: free / k, top: top / k });
      g.setTransform(dpr * k, 0, 0, dpr * k, cam.shake[0] * dpr * k, cam.shake[1] * dpr * k);
      ground(g, cam, path, w / k, h / k);
      spots.current = [];
      const seen: Spot[] = [];
      for (const { lane } of model.tracks) {
        const p = runnerPoint(plan.stage, lane, state.row);
        const [x, y, depth] = project(cam, p.x, p.y, p.z);
        if (depth < 4) continue;
        const r = Math.max(3, (2.2 * cam.focal) / depth);
        seen.push({ lane, x, y, r, depth });
      }
      seen.sort((a, b) => b.depth - a.depth);
      for (const s of seen) {
        const livery = liveryOf(log, labels, s.lane);
        g.fillStyle = livery.primary;
        g.strokeStyle = s.lane === focus ? "#fff" : "#14193a";
        g.lineWidth = s.lane === focus ? 1.6 : 0.8;
        g.beginPath();
        g.roundRect(s.x - s.r * 0.7, s.y - s.r * 3, s.r * 1.4, s.r * 3, s.r * 0.6);
        g.fill();
        g.stroke();
        g.fillStyle = livery.secondary;
        g.beginPath();
        g.arc(s.x, s.y - s.r * 3.5, s.r * 0.8, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      spots.current = seen.map((s) => ({ ...s, x: s.x * k, y: s.y * k, r: s.r * k }));
      cv.dataset.row = String(Math.round(state.row));
      // where each one is, for the tests that tap her
      cv.dataset.spots = spots.current
        .map((p) => [p.lane, Math.round(p.x), Math.round(p.y - p.r * 2)].join(","))
        .join(" ");
    };
    const off = clock.onFrame(draw);
    const sized = new ResizeObserver(() => draw());
    sized.observe(box);
    return () => {
      off();
      sized.disconnect();
    };
  }, [clock, plan, path, model, log, labels, focus, top, bottom, right]);
  return (
    <canvas ref={canvas} data-pista="pista-simple" style={{ width: "100%", height: "100%" }} />
  );
}

function ground(
  g: CanvasRenderingContext2D,
  cam: RaceCamera,
  path: ReturnType<typeof trackPath>,
  width: number,
  height: number,
) {
  g.fillStyle = "#9cc4ea";
  g.fillRect(-20, -20, width + 40, height + 40);
  // where the camera stands along the course: the nearest sample of the centre line
  let near = 0;
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < path.x.length; i += 4) {
    const d = ((path.x[i] ?? 0) - cam.origin[0]) ** 2 + ((path.y[i] ?? 0) - cam.origin[1]) ** 2;
    if (d < best) [near, best] = [path.from + i * path.step, d];
  }
  const band = (s: number, from: number, to: number, up: number, color: string) => {
    const quad: [number, number][] = [];
    for (const [at, v] of [
      [s, from],
      [s + STRIPE, from],
      [s + STRIPE, to],
      [s, to],
    ] as const) {
      const p = trackPoint(path, at, v, up);
      const [x, y, depth] = project(cam, p.x, p.y, p.z);
      if (depth < 2) return;
      quad.push([x, y]);
    }
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y] of quad) g.lineTo(x, y);
    g.closePath();
    g.fill();
  };
  const first = Math.ceil((near - 400) / STRIPE);
  const last = first + Math.floor(1700 / STRIPE);
  for (let i = last; i >= first; i--) {
    const s = i * STRIPE;
    band(s, 48, 420, 0, i % 2 ? "#4f9a38" : "#57a33f");
    band(s, -220, -32, 0, i % 2 ? "#4f9a38" : "#57a33f");
    for (let v = 0; v < ACROSS.length - 1; v++)
      band(s, ACROSS[v] ?? 0, ACROSS[v + 1] ?? 0, 0, (i + v) % 2 ? "#c98a55" : "#c18150");
  }
  // the line
  for (const s of [path.length]) band(s, -32, 48, 0.1, "#f4f7fb");
}
