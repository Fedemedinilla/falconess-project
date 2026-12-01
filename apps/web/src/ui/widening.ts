/** What `widthTimeLeft` reads of a running CSS transition. */
export type TransitionLike = {
  readonly transitionProperty: string;
  readonly currentTime: CSSNumberish | null;
  readonly effect: { getComputedTiming(): { endTime?: CSSNumberish } } | null;
};

/**
 * The ms the width transitions in `animations` have left (0 with none). A transition that has not
 * started yet (`currentTime` null: the style changed, its first frame has not come, as on a loaded
 * machine) has its whole length left.
 */
export function widthTimeLeft(animations: readonly TransitionLike[]): number {
  let ms = 0;
  for (const a of animations) {
    if (!/width/.test(a.transitionProperty)) continue;
    const end = a.effect?.getComputedTiming().endTime;
    const now = a.currentTime ?? 0;
    if (typeof end === "number" && typeof now === "number") ms = Math.max(ms, end - now);
  }
  return Math.max(0, Math.ceil(ms));
}
