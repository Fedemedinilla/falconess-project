/**
 * The race table of the PvP tool (owner 2026-12-26): eight Falconess made by hand, one course and
 * many seeds. It only reads the engine: every race is the sim's own, from the entries it freezes.
 *
 * The eight move one lane over each race, so over eight races each one has started from every lane
 * and no lane helps anyone.
 */
import type { Course, RaceLog } from "@falconess/schema";
import { freezeEntry, type SimContext, simulateRace } from "@falconess/sim";
import { type Creation, entryInput } from "./creation";

export const SEATS = 8;
export const SEEDS = { default: 200, min: 1, max: 5000 } as const;

/** One race, whole: the eight in lane order, the course and the seed. */
export type RaceSetup = {
  readonly field: readonly Creation[];
  readonly courseId: string;
  readonly seed: string;
};

export type TableSetup = {
  /** In seat order: the row each one has. */
  readonly seats: readonly Creation[];
  readonly courseId: string;
  readonly seed: string;
  /**
   * ADR-0054: every seat with a wide repertoire. Only for the report (`pvp-tables.ts`): `runRace` and a
   * race's code do not carry it, so the page must not set it.
   */
  readonly wideRepertoire?: true;
};

/** The runner of a lane. Her id says the lane alone, so a race is its `RaceSetup` and nothing else. */
export const runnerOf = (lane: number) => `pvp-${lane + 1}`;

/** The seat that runs on `lane` in race `n` (from 0). */
export const seatOn = (n: number, lane: number) => (lane + n) % SEATS;

/** Race `n` (from 0) of a table. */
export function raceSetup(t: TableSetup, n: number): RaceSetup {
  const field = Array.from({ length: SEATS }, (_, lane) => {
    const c = t.seats[seatOn(n, lane)];
    if (c === undefined) throw new Error(`a table is for ${SEATS}`);
    return c;
  });
  return { field, courseId: t.courseId, seed: `${t.seed}/${n + 1}` };
}

/** Freezes each Falconess once per lane: her season is worked out one time, not once per race. */
function freezer(ctx: SimContext, course: Course, wideRepertoire?: true) {
  const inputs = new Map<Creation, ReturnType<typeof entryInput>>();
  const frozen = new Map<Creation, ReturnType<typeof freezeEntry>[]>();
  return (c: Creation, lane: number) => {
    let input = inputs.get(c);
    if (input === undefined) {
      input = {
        ...entryInput(ctx, c, ""),
        ...(wideRepertoire === undefined ? {} : { wideRepertoire }),
      };
      inputs.set(c, input);
    }
    const lanes = frozen.get(c) ?? [];
    frozen.set(c, lanes);
    const there = lanes[lane];
    if (there !== undefined) return there;
    const entry = freezeEntry(
      ctx.ruleset,
      ctx.content,
      { ...input, runnerId: runnerOf(lane) },
      course,
      lane,
    );
    lanes[lane] = entry;
    return entry;
  };
}

/** One race with its frames, to watch it. */
export function runRace(ctx: SimContext, r: RaceSetup): RaceLog {
  const course = ctx.content.getCourse(r.courseId);
  const freeze = freezer(ctx, course);
  return simulateRace(ctx.ruleset, r.field.map(freeze), course, r.seed, { detail: "full" });
}

/**
 * What one race left each seat. `metres` is her time against the mean time of those who finished,
 * at the race's mean speed (the log's `marginMm` is only the gap to the one just ahead).
 */
export type SeatResult = {
  /** Her share of the win: a dead heat for first splits it. */
  readonly win: number;
  readonly place: number;
  /** Ahead of the mean is positive; null when she did not finish. */
  readonly metres: number | null;
};

/** `race(n)`: what race `n` left each seat, in seat order. */
export function raceRunner(ctx: SimContext, t: TableSetup): (n: number) => SeatResult[] {
  const course = ctx.content.getCourse(t.courseId);
  const freeze = freezer(ctx, course, t.wideRepertoire);
  const length = course.segments.reduce((a, g) => a + g.length, 0);
  return (n) => {
    const setup = raceSetup(t, n);
    const { results } = simulateRace(ctx.ruleset, setup.field.map(freeze), course, setup.seed, {
      detail: "results",
    });
    const best = results[0]?.finishMilli ?? null;
    const first = results.filter((r) => r.finishMilli !== null && r.finishMilli === best).length;
    const times = results.flatMap((r) => (r.finishMilli === null ? [] : [r.finishMilli]));
    const mean = times.reduce((a, b) => a + b, 0) / Math.max(1, times.length);
    const out: SeatResult[] = [];
    for (const r of results)
      out[seatOn(n, r.lane)] = {
        win: r.finishMilli !== null && r.finishMilli === best ? 1 / first : 0,
        place: r.place,
        metres: r.finishMilli === null ? null : ((mean - r.finishMilli) / mean) * length,
      };
    return out;
  };
}

const Z95 = 1.96;

/** Wilson's 95 % interval, as the balance batch has it (`apps/cli/src/batch/stats.ts`). */
export function wilson(wins: number, n: number): { readonly lo: number; readonly hi: number } {
  if (n <= 0) return { lo: 0, hi: 1 };
  const p = wins / n;
  const z2 = Z95 * Z95;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const half = (Z95 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { lo: Math.max(0, centre - half), hi: Math.min(1, centre + half) };
}

export type SeatTotal = {
  readonly seat: number;
  readonly wins: number;
  /** Her share of the races won, and its interval, from 0 to 1. */
  readonly share: number;
  readonly lo: number;
  readonly hi: number;
  readonly place: number;
  /** Mean metres against the field's mean, and half its 95 % interval; null if she never finished. */
  readonly metres: number | null;
  readonly metresHalf: number;
  /** Races she did not finish. */
  readonly out: number;
};

/** Each seat's total over the races run, in seat order. */
export function totals(races: readonly (readonly SeatResult[])[]): SeatTotal[] {
  const n = races.length;
  return Array.from({ length: SEATS }, (_, seat) => {
    const mine = races.flatMap((r) => r[seat] ?? []);
    const wins = mine.reduce((a, r) => a + r.win, 0);
    const metres = mine.flatMap((r) => (r.metres === null ? [] : [r.metres]));
    const mean = metres.reduce((a, b) => a + b, 0) / Math.max(1, metres.length);
    const spread = metres.reduce((a, b) => a + (b - mean) * (b - mean), 0);
    const sd = metres.length < 2 ? 0 : Math.sqrt(spread / (metres.length - 1));
    return {
      seat,
      wins,
      share: n === 0 ? 0 : wins / n,
      ...wilson(wins, n),
      place: mine.reduce((a, r) => a + r.place, 0) / Math.max(1, n),
      metres: metres.length === 0 ? null : mean,
      metresHalf: (Z95 * sd) / Math.sqrt(Math.max(1, metres.length)),
      out: n - metres.length,
    };
  });
}

/** The name of each seat: the same Falconess twice, or two of one name, are told apart. */
export function seatNames(seats: readonly { readonly name: string }[]): string[] {
  return seats.map(({ name }, i) => {
    if (seats.filter((s) => s.name === name).length === 1) return name;
    return `${name} (${seats.slice(0, i + 1).filter((s) => s.name === name).length})`;
  });
}
