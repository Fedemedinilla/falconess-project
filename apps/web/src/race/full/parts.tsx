import type { ReactNode } from "react";

const PATHS = {
  play: "M5 3l12 7-12 7z",
  pause: "M4 3h4v14H4zM12 3h4v14h-4z",
  skip: "M3 4l7 6-7 6zM10 4l7 6-7 6z",
  close: "M3 5l2-2 5 5 5-5 2 2-5 5 5 5-2 2-5-5-5 5-2-2 5-5z",
  again: "M10 3a7 7 0 1 1-6.6 9.3l1.9-.6A5 5 0 1 0 10 5v3L5.5 4.5 10 1z",
  energy: "M12 1L3 12h5l-2 7L17 8h-6z",
  body: "M10 18L2 10a4.9 4.9 0 0 1 8-6 4.9 4.9 0 0 1 8 6z",
} as const;

/** A solid icon of the race's controls. Decorative: the button says it. */
export function Mark({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
