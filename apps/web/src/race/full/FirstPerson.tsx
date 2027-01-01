import { useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { FirstPersonStage } from "../flight/first-person";
import { useHeadLook } from "../flight/look";
import { stageWords } from "../flight/words";
import s from "./FullRace.module.css";
import type { TrackProps } from "./track";

/** Her own eyes: today's drawing, as tall as the screen. Dragging turns her head. */
export function FirstPerson({ log, model, labels, clock, focus, reduced, handle }: TrackProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<FirstPersonStage | null>(null);
  const head = useHeadLook(reduced);
  const { tick, reset } = head;
  const words = useMemo(
    () => stageWords(log, labels, (lane) => model.tracks[lane]?.style ?? "neutral"),
    [log, labels, model],
  );
  useImperativeHandle(handle, () => ({
    laneAt: (x, y) => stage.current?.laneAt(x, y) ?? -1,
    feetOf: () => null,
    dragged: head.dragged,
  }));
  // biome-ignore lint/correctness/useExhaustiveDependencies: another runner looks ahead again
  useEffect(reset, [focus, reset]);
  useEffect(() => {
    const cv = canvas.current;
    const box = cv?.parentElement;
    if (!cv || !box) return;
    const view = new FirstPersonStage(cv, log, model, words, { fill: true });
    stage.current = view;
    // wall seconds, for decoration only; her head comes back by itself also while paused
    let now = 0;
    let last = performance.now();
    let raf = 0;
    const frame = (at: number) => {
      const dt = Math.min(0.05, Math.max(0, (at - last) / 1000));
      last = at;
      if (!reduced) now += dt;
      const { yaw, pitch } = tick(dt, reduced);
      cv.dataset.yaw = String(Math.round(yaw));
      view.draw({ focus, row: clock.state.row, now, reduced, yaw, lookPitch: pitch }, dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const sized = new ResizeObserver(() => view.layout());
    sized.observe(box);
    return () => {
      cancelAnimationFrame(raf);
      sized.disconnect();
      stage.current = null;
    };
  }, [log, model, words, clock, focus, reduced, tick]);
  return <canvas ref={canvas} className={s.eyes} {...head.handlers} />;
}
