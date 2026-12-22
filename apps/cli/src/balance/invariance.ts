/**
 * B8 «lo viejo no se mueve» (ADR-0010) for `pnpm balance:barandas`: byte digests of race logs and
 * seasons that must never move. v1 to v4 (logs and reference-policy seasons) and v3 with each
 * invariance switch off (ADR-0011 §7: a switch off is an earlier prototype engine byte for byte).
 * The references live in `invariance.json`, recorded on the prototype (`race-v3-proto`, c3c801a)
 * and reproduced on `race-v3`; v3 and v3-seasons since ADR-0027, before ruleset v4 was added; v4
 * and v4-seasons since F-10.9a, before the v5 becomes the current ruleset; the `-roster` and
 * `-high` groups since ADR-0039.
 *
 * The digest is a function of an API object so the same code can digest another checkout.
 */
import { createHash } from "node:crypto";
import type { Course, Position, RaceEntry, RaceLog, RaceStats, Style } from "@falconess/schema";

/** What the digest needs from a checkout. */
export type InvarianceApi<R> = {
  /** `null` = the group does not exist in that checkout. The group comes without its suffix. */
  ruleset(group: string): R | null;
  simulateRace(
    R: R,
    entries: RaceEntry[],
    course: Course,
    seed: string,
    opts: { detail: "results" | "full" },
  ): RaceLog;
  neutralFixtureEntry(args: {
    runnerId: string;
    laneIndex: number;
    style: Style;
    position: Position;
    stats: RaceStats;
  }): RaceEntry;
  /** Whether the ruleset reads distance letters (the field is B then). */
  letters(R: R): boolean;
  courseOf(id: string): Course;
  /** End states of reference-policy seasons, canonical JSON. */
  seasons(R: R, falconessId: string, seed: string): string;
};

/** The groups B8 gates: v1 to v4 and every switch, in order. */
export const GATED_GROUPS = [
  "v1",
  "v2",
  "v2-seasons",
  "v3",
  "v3-seasons",
  "v4",
  "v4-seasons",
  "off-jumpskim",
  "off-trim",
  "off-homes",
  "off-polish",
  "off-kick",
  "off-stamina",
  "off-neutral",
  "off-allfly",
  "off-lines",
  "off-r5",
  "off-1-3",
  "off-1-2",
  "v1-roster",
  "v2-roster",
  "v3-roster",
  "v4-roster",
  "v3-high",
  "v4-high",
] as const;

/** The three B8 has played since ADR-0010 (v1's own three are in `v1-invariance.test.ts`). */
const STARTERS = ["peregrina", "cernicala", "caracara"];
/**
 * The other seven (ADR-0039). One in its own group for the next Falconess, never added here: a
 * longer list moves the digest of four versions at once.
 */
const ROSTER = ["alcotana", "azora", "chimanga", "eleonora", "lanaria", "mixta", "primilla"];

/** Whose seasons each group plays: her letters, growth, passive and unique are shared content. */
export const SEASON_FALCONESS: Readonly<Record<string, readonly string[]>> = {
  "v2-seasons": STARTERS,
  "v3-seasons": STARTERS,
  "v4-seasons": STARTERS,
  "v1-roster": ROSTER,
  "v2-roster": ROSTER,
  "v3-roster": ROSTER,
  "v4-roster": ROSTER,
};

/** The ruleset of a group: its name without the suffix that says what of it is digested. */
export const baseGroup = (group: string): string => group.replace(/-(seasons|roster|high)$/, "");

const OLD_TRACKS = ["sprint", "ridge", "canyon"];
const CATALOGUE = [
  "sprint",
  "steps",
  "overlook",
  "ridge",
  "breakaway",
  "circuit",
  "open-sky",
  "canyon",
  "crossing",
];
/** The most a season gives (only the `-high` groups reach it). */
const STAT_CAP = 1200;
const STYLES: Style[] = ["glide", "ground", "hover", "dive"];
const POSITIONS: Position[] = ["lead", "pack", "stalk", "closer"];

function entries<R>(api: InvarianceApi<R>, R: R, k: number, st: number): RaceEntry[] {
  const letter = api.letters(R);
  return Array.from({ length: 8 }, (_, j) => {
    const e = api.neutralFixtureEntry({
      runnerId: `r${j}`,
      laneIndex: (j + k) % 8,
      style: STYLES[j % 4] ?? "glide",
      position: POSITIONS[(j + (k % 3 === 0 ? 0 : k)) % 4] ?? "lead",
      stats: {
        agility: Math.min(STAT_CAP, st + j * 10),
        stamina: st,
        technique: st - j * 5,
        courage: Math.min(STAT_CAP, st + 20),
        intelligence: st,
      },
    });
    return letter ? { ...e, distanceAptitude: "B" as const } : e;
  }).sort((a, b) => a.laneIndex - b.laneIndex);
}

/** One digest per group (24 hex), `quick` with fewer races. Unknown groups are skipped. */
export function invarianceDigests<R>(
  api: InvarianceApi<R>,
  groups: readonly string[],
  quick = false,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const g of groups) {
    const seasons = SEASON_FALCONESS[g];
    const R = api.ruleset(baseGroup(g));
    if (R === null) continue;
    const h = createHash("sha256");
    if (seasons !== undefined) {
      for (const f of seasons)
        for (let i = 0; i < (quick ? 1 : 4); i++) h.update(api.seasons(R, f, `inv/${f}/${i}`));
    } else {
      // 300-750 as always; `-high` goes on to the cap of 1200, where v4's landing gives speed
      const [from, step] = g.endsWith("-high") ? [900, 100] : [300, 150];
      const old = g === "v1" || g === "v2";
      const tracks = old ? OLD_TRACKS : CATALOGUE;
      const per = old ? (quick ? 20 : 150) : quick ? 4 : 16;
      for (const track of tracks) {
        const course = api.courseOf(track);
        for (let k = 0; k < per; k++) {
          const st = from + (k % 4) * step;
          const log = api.simulateRace(
            R,
            entries(api, R, k, st),
            course,
            `inv/${g}/${track}/${k}`,
            {
              detail: k % 2 ? "full" : "results",
            },
          );
          h.update(JSON.stringify(log));
        }
      }
    }
    out[g] = h.digest("hex").slice(0, 24);
  }
  return out;
}
