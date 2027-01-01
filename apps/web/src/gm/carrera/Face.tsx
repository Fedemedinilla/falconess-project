import type { Livery, RaceLabels } from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";

const NO_LIVERY: Livery = { primary: "#8ea0cf", secondary: "#14193a" };

/** The colours of her sponsor, or of her wings' maker. */
export const liveryOf = (log: RaceLog, labels: RaceLabels, lane: number): Livery => {
  const entry = log.entries[lane];
  if (entry === undefined) return NO_LIVERY;
  const sponsor = entry.falconessId === null ? undefined : labels.sponsorLivery(entry.falconessId);
  return sponsor ?? labels.livery(entry.manufacturer) ?? NO_LIVERY;
};

const HAIR = [
  "#e7c27a",
  "#5b3a29",
  "#d4593c",
  "#2e2b45",
  "#9fb7d9",
  "#7c4a86",
  "#c98f5a",
  "#3f6e5b",
];

/** A stand-in for the drawn face: 32 drawn px, her hair by lane and her colours on the collar. */
export function SimpleFace({ lane, px, livery }: { lane: number; px: number; livery: Livery }) {
  const hair = HAIR[lane % HAIR.length];
  return (
    <svg width={px} height={px} viewBox="0 0 32 32" style={{ display: "block" }} aria-hidden="true">
      <path d="M6 32v-3l6-4h8l6 4v3z" fill={livery.primary} stroke="#14193a" />
      <path d="M12 25h8v4h-8z" fill={livery.secondary} />
      <circle cx="16" cy="15" r="11" fill={hair} stroke="#14193a" />
      <path d="M8 15q3-5 8-5t8 5q0 9-8 10-8-1-8-10z" fill="#f2c9a5" />
      <path d="M11 16h3v3h-3zM18 16h3v3h-3z" fill="#14193a" />
    </svg>
  );
}
