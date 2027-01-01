import {
  FPV_LOOK_REST,
  type FpvLookState,
  lookMove,
  lookPress,
  lookRelease,
  lookTick,
} from "@falconess/race-view";
import { type PointerEvent, useMemo } from "react";

/** A finger has to move this far (px) for its press to turn her head and not be a tap. */
const DRAG_PX = 6;
type Press = PointerEvent<HTMLElement>;

/**
 * Turning her head in first person by dragging on the view. `tick` is called on every frame; the
 * handlers go on the view; `dragged` says, once, that the press that ends in a click was a drag.
 */
export function useHeadLook(reduced: boolean) {
  const head = useMemo(() => {
    let look: FpvLookState = FPV_LOOK_REST;
    let drag = { id: -1, x: 0, y: 0, moved: false };
    return {
      reset: () => {
        look = FPV_LOOK_REST;
      },
      tick: (dt: number, still: boolean): FpvLookState => {
        look = lookTick(look, performance.now(), dt, still);
        return look;
      },
      dragged: (): boolean => {
        const { moved } = drag;
        drag.moved = false;
        return moved;
      },
      press: (e: Press) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        e.currentTarget.setPointerCapture?.(e.pointerId);
        look = lookPress(look, e.clientX, e.clientY, performance.now());
      },
      move: (e: Press) => {
        if (drag.id !== e.pointerId || look.drag === null) return;
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > DRAG_PX) drag.moved = true;
        const { width } = e.currentTarget.getBoundingClientRect();
        look = lookMove(look, e.clientX, e.clientY, performance.now(), width);
      },
      release: (e: Press, still: boolean) => {
        if (drag.id !== e.pointerId) return;
        drag.id = -1;
        look = lookRelease(look, performance.now(), still);
      },
    };
  }, []);
  return {
    reset: head.reset,
    tick: head.tick,
    dragged: head.dragged,
    handlers: {
      onPointerDown: head.press,
      onPointerMove: head.move,
      onPointerUp: (e: Press) => head.release(e, reduced),
      // the page took the gesture (a vertical scroll): her head stays where it was
      onPointerCancel: (e: Press) => head.release(e, true),
    },
  };
}
