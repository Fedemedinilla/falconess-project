import {
  type AccountEconomy,
  AccountState,
  type BlackBox,
  type SeasonState,
} from "@falconess/schema";
import { NEW_ACCOUNT, paySeason } from "@falconess/sim";
import { addBox, MAX_BOXES } from "./boxes";
import { readEnergy, writeEnergy } from "./energy";
import {
  browserStore,
  type KeyValueStore,
  keepUnreadable,
  readKey,
  removeKey,
  writeKey,
} from "./storage";

/**
 * The player's account in this browser (ADR-0021): the silver feathers and what was paid. Kept
 * here until there is a server, and never carried to it (economia-roadmap D8): it can be edited.
 */
export const ACCOUNT_KEY = "falconess.juego.cuenta";

/**
 * A stored account without the fields the game no longer has, so it still loads (`AccountState` is
 * strict): `srSeasons`, the SR seasons that ADR-0026 removed.
 */
function withoutDropped(stored: unknown): unknown {
  if (typeof stored !== "object" || stored === null || !("srSeasons" in stored)) return stored;
  const { srSeasons: _, ...rest } = stored;
  return rest;
}

/** The account in `raw`, or undefined when it is not one. */
function parseAccount(raw: string): AccountState | undefined {
  try {
    return AccountState.safeParse(withoutDropped(JSON.parse(raw))).data;
  } catch {
    return undefined; // not JSON
  }
}

/**
 * The stored account, or a new one when there is none or it cannot be read; an unreadable one is
 * kept apart first (`keepUnreadable`).
 */
export function readAccount(store: KeyValueStore | undefined = browserStore()): AccountState {
  const raw = readKey(store, ACCOUNT_KEY);
  if (raw === undefined) return NEW_ACCOUNT;
  const stored = parseAccount(raw);
  if (stored) return stored;
  keepUnreadable(store, ACCOUNT_KEY, raw);
  return NEW_ACCOUNT;
}

/**
 * Keep `a` in this browser. True when stored: never an account the next read would refuse, nor over
 * one that cannot be read and whose copy did not fit (either way the player would lose it).
 */
export function writeAccount(store: KeyValueStore | undefined, a: AccountState): boolean {
  if (!AccountState.safeParse(a).success) return false;
  const raw = readKey(store, ACCOUNT_KEY);
  if (raw !== undefined && !parseAccount(raw) && !keepUnreadable(store, ACCOUNT_KEY, raw))
    return false;
  return writeKey(store, ACCOUNT_KEY, JSON.stringify(a));
}

/** The device's day of `now`, as YYYY-MM-DD: the daily bottle's day. */
export function localDay(now: number): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Pay a finished season into this browser's account: its feathers, and the bottles it earned into
 * the energy. Paid once by its box's id; true when it paid now.
 */
export function payFinishedSeason(
  econ: AccountEconomy,
  state: SeasonState,
  box: BlackBox,
  now: number,
  store: KeyValueStore | undefined = browserStore(),
): boolean {
  if (state.status !== "ended" || state.grade === undefined) return false;
  const pay = paySeason(
    econ,
    readAccount(store),
    {
      id: box.id,
      falconessId: box.falconessId,
      grade: state.grade,
      feathers: state.wallet.feathers,
    },
    localDay(now),
  );
  if (!pay.paid || !writeAccount(store, pay.account)) return false;
  if (pay.bottles > 0) {
    const e = readEnergy(store, now);
    writeEnergy(store, { ...e, bottles: e.bottles + pay.bottles });
  }
  return true;
}

/**
 * Settle a finished season once: keep the box it left and pay it (`payFinishedSeason`). A season
 * already paid does nothing, or a box the player dismantled would come back each time she opens it.
 * Neither does one whose box could not be stored: it settles the next time it is opened.
 */
export function settleSeason(
  econ: AccountEconomy | undefined,
  state: SeasonState,
  box: BlackBox,
  now: number,
  store: KeyValueStore | undefined = browserStore(),
  slots: number = econ?.boxSlots ?? MAX_BOXES,
): void {
  if (readAccount(store).credited.includes(box.id)) return;
  if (addBox(box, store, slots) && econ) payFinishedSeason(econ, state, box, now, store);
}

/**
 * Add `n` silver feathers (a dismantled box, the game-master panel); never below zero nor past the
 * largest number an account holds.
 */
export function addFeathers(
  n: number,
  store: KeyValueStore | undefined = browserStore(),
): AccountState {
  const a = readAccount(store);
  const next = { ...a, feathers: Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, a.feathers + n)) };
  writeAccount(store, next);
  return next;
}

/** Forget this browser's account (the game-master build's «Borrar todo»). */
export function clearAccount(store: KeyValueStore | undefined = browserStore()): void {
  removeKey(store, ACCOUNT_KEY);
}
