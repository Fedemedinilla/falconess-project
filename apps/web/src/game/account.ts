import {
  type AccountEconomy,
  AccountState,
  type BlackBox,
  type SeasonState,
} from "@falconess/schema";
import { NEW_ACCOUNT, paySeason } from "@falconess/sim";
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

/**
 * The stored account, or a new one when there is none or it cannot be read; an unreadable one is
 * kept apart first (`keepUnreadable`).
 */
export function readAccount(store: KeyValueStore | undefined = browserStore()): AccountState {
  const raw = readKey(store, ACCOUNT_KEY);
  if (raw === undefined) return NEW_ACCOUNT;
  try {
    const parsed = AccountState.safeParse(withoutDropped(JSON.parse(raw)));
    if (parsed.success) return parsed.data;
  } catch {
    // not JSON: kept below, like a value that does not parse
  }
  keepUnreadable(store, ACCOUNT_KEY, raw);
  return NEW_ACCOUNT;
}

/** Keep `a` in this browser. True when stored. */
export function writeAccount(store: KeyValueStore | undefined, a: AccountState): boolean {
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
  if (!pay.paid) return false;
  writeAccount(store, pay.account);
  if (pay.bottles > 0) {
    const e = readEnergy(store, now);
    writeEnergy(store, { ...e, bottles: e.bottles + pay.bottles });
  }
  return true;
}

/** Add `n` silver feathers (a dismantled box, the game-master panel); never below zero. */
export function addFeathers(
  n: number,
  store: KeyValueStore | undefined = browserStore(),
): AccountState {
  const a = readAccount(store);
  const next = { ...a, feathers: Math.max(0, a.feathers + n) };
  writeAccount(store, next);
  return next;
}

/** Forget this browser's account (the game-master build's «Borrar todo»). */
export function clearAccount(store: KeyValueStore | undefined = browserStore()): void {
  removeKey(store, ACCOUNT_KEY);
}
