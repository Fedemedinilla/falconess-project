import {
  browserStore,
  type KeyValueStore,
  keepUnreadable,
  readKey,
  removeKey,
  writeKey,
} from "./storage";

/**
 * Energy (docs/design/flujo-de-juego.md §4, temporada-de-farmeo.md §5), like Umamusume's TP: a
 * principal's season costs `SEASON_COST`, it comes back one point every `REGEN_MS` up to
 * `ENERGY_MAX`, and a bottle adds `BOTTLE_POINTS` even past the cap (above it time adds nothing).
 * A random Falconess's season costs none: its cost is the boxes' charges.
 *
 * Kept in this browser (`ENERGY_KEY`) until there is a server: its clock can be moved, and a push
 * when it is full needs one. Today only the game-master build plays with it (`gm/flag.ts`).
 */
export const ENERGY_KEY = "falconess.juego.energia";
export const ENERGY_MAX = 100;
export const SEASON_COST = 30;
/** One point every 10 minutes (Umamusume's TP); to be set by how long a season takes. */
export const REGEN_MS = 10 * 60 * 1000;
export const BOTTLE_POINTS = 30;

/** The stored energy: its points at `at` (ms, the page's clock) and the bottles kept. */
export type Energy = { readonly points: number; readonly at: number; readonly bottles: number };

/** The energy at `now`: what time gave back since `at`, up to the cap. A missing one is full. */
export function energyNow(e: Energy | undefined, now: number): Energy {
  if (e === undefined) return { points: ENERGY_MAX, at: now, bottles: 0 };
  if (e.points >= ENERGY_MAX || now <= e.at) return e;
  const gained = Math.floor((now - e.at) / REGEN_MS);
  const points = Math.min(ENERGY_MAX, e.points + gained);
  // the part of a point already on its way is kept: `at` moves by whole points only
  const at = points >= ENERGY_MAX ? now : e.at + gained * REGEN_MS;
  return { points, at, bottles: e.bottles };
}

/** The energy after starting a principal's season at `now`, or undefined when there is not enough. */
export function spendForSeason(e: Energy, now: number): Energy | undefined {
  const cur = energyNow(e, now);
  if (cur.points < SEASON_COST) return undefined;
  // leaving the cap, the clock starts now
  return {
    ...cur,
    points: cur.points - SEASON_COST,
    at: cur.points >= ENERGY_MAX ? now : cur.at,
  };
}

/** The energy after drinking a bottle at `now`, or undefined without one. */
export function drinkBottle(e: Energy, now: number): Energy | undefined {
  const cur = energyNow(e, now);
  if (cur.bottles <= 0) return undefined;
  return { ...cur, points: cur.points + BOTTLE_POINTS, bottles: cur.bottles - 1 };
}

function isEnergy(v: unknown): v is Energy {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    Number.isInteger(o.points) &&
    Number.isFinite(o.at) &&
    Number.isInteger(o.bottles) &&
    (o.points as number) >= 0 &&
    (o.bottles as number) >= 0
  );
}

/**
 * The energy stored in this browser at `now` (full when there is none or it cannot be read; an
 * unreadable one is kept apart first, `keepUnreadable`: its bottles are the player's).
 */
export function readEnergy(
  store: KeyValueStore | undefined = browserStore(),
  now: number = Date.now(),
): Energy {
  const raw = readKey(store, ENERGY_KEY);
  if (raw === undefined) return energyNow(undefined, now);
  try {
    const v: unknown = JSON.parse(raw);
    if (isEnergy(v)) return energyNow(v, now);
  } catch {
    // not JSON: kept below, like a value that does not parse
  }
  keepUnreadable(store, ENERGY_KEY, raw);
  return energyNow(undefined, now);
}

/** Keep `e` in this browser. True when stored. */
export function writeEnergy(store: KeyValueStore | undefined, e: Energy): boolean {
  return writeKey(store, ENERGY_KEY, JSON.stringify(e));
}

/**
 * The energy as if `ms` more had passed (the game-master build's clock): the points time gives
 * back, up to the cap. Moves only the stored clock, never the page's.
 */
export function advanceClock(e: Energy, ms: number, now: number): Energy {
  return energyNow({ ...e, at: e.at - Math.max(0, ms) }, now);
}

/** Forget this browser's energy: the next read is full again. */
export function clearEnergy(store: KeyValueStore | undefined): void {
  removeKey(store, ENERGY_KEY);
}
