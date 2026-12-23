/**
 * Browser storage is a convenience, never a requirement: it can be missing or throw (private
 * windows, blocked site data, sandboxed frames), so every access is guarded and the app works
 * without it. A run that must survive is copied out with "Copiar partida".
 */
import { GM } from "../gm/flag";

/** The part of `Storage` the app uses; tests pass a plain object. */
export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export const RUN_KEY = "falconess.pruebas.partida";
export const THEME_KEY = "falconess.pruebas.tema";
/** "brief" or "full": how much the cards explain by default (app/explain.ts). */
export const EXPLAIN_KEY = "falconess.pruebas.explicaciones";
/**
 * The run whose last week the player has already read in «Lo que pasó» (`runFingerprint`), so a
 * reload does not show it again. Kept apart from the run: the save format stays seed + inputs.
 */
export const SEEN_KEY = "falconess.pruebas.vista";

/**
 * What the game-master build puts before every key it reads or writes (owner 2026-12-22). `/gm/` is
 * published under the demo's address, so both see the same browser storage: without it, «Borrar
 * todo» wiped the player's account.
 */
export const GM_PREFIX = "gm/";

/** `store` with `prefix` before every key: it neither sees nor touches the others. */
export function prefixed(store: KeyValueStore, prefix: string): KeyValueStore {
  return {
    getItem: (key) => store.getItem(prefix + key),
    setItem: (key, value) => store.setItem(prefix + key, value),
    removeItem: (key) => store.removeItem(prefix + key),
  };
}

/** Written and removed at once, to see whether a store takes writes. */
const PROBE_KEY = "falconess.pruebas.sonda";
/** What a full store throws, by browser (the second is Firefox's). */
const QUOTA_ERRORS: ReadonlySet<string> = new Set([
  "QuotaExceededError",
  "NS_ERROR_DOM_QUOTA_REACHED",
]);

/**
 * `get`'s store when the page may use it, else undefined. A store with no room left still counts: it
 * refuses the probe but holds what the player kept, and read as missing it would show a new account.
 * One that takes nothing and holds nothing (old private windows) does not.
 */
function usable(get: () => Storage | undefined): KeyValueStore | undefined {
  try {
    const store = get();
    if (!store) return undefined;
    try {
      store.setItem(PROBE_KEY, "1");
      store.removeItem(PROBE_KEY);
    } catch (e) {
      const full = e instanceof DOMException && QUOTA_ERRORS.has(e.name);
      if (!full || store.length === 0) return undefined;
    }
    return GM ? prefixed(store, GM_PREFIX) : store;
  } catch {
    return undefined;
  }
}

/** `localStorage` when the browser lets the page use it, else undefined. */
export function browserStore(): KeyValueStore | undefined {
  return usable(() => globalThis.localStorage);
}

/**
 * `sessionStorage` when the browser lets the page use it, else undefined: what lasts only this
 * tab's visit (a one-shot flag that a remount reads back), never what a player keeps.
 */
export function sessionStore(): KeyValueStore | undefined {
  return usable(() => globalThis.sessionStorage);
}

export function readKey(store: KeyValueStore | undefined, key: string): string | undefined {
  if (!store) return undefined;
  try {
    return store.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

/** True when the value was stored. */
export function writeKey(store: KeyValueStore | undefined, key: string, value: string): boolean {
  if (!store) return false;
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Whether `store` takes writes now: a full one reads but does not (`browserStore`). */
export function canWrite(store: KeyValueStore | undefined): boolean {
  const ok = writeKey(store, PROBE_KEY, "1");
  removeKey(store, PROBE_KEY);
  return ok;
}

export function removeKey(store: KeyValueStore | undefined, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // nothing to do: the key stays, and the next write replaces it
  }
}

/**
 * The text of stored values the game could not read (`{ [key]: text }`), kept so a format change
 * without a migration does not lose what a player kept: the reader falls back to a new value and
 * the next write would erase the old one. Only the first copy of each key is kept.
 */
export const UNREADABLE_KEY = "falconess.juego.ilegible";

/** The unreadable values kept so far, by key. */
export function readUnreadable(store: KeyValueStore | undefined): Record<string, string> {
  const raw = readKey(store, UNREADABLE_KEY);
  if (raw === undefined) return {};
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null || Array.isArray(v)) return {};
    const out: Record<string, string> = {};
    for (const [k, s] of Object.entries(v)) if (typeof s === "string") out[k] = s;
    return out;
  } catch {
    return {};
  }
}

/**
 * Keep `text`, the value stored under `key` that could not be read, unless one is kept already.
 * False when the copy did not fit.
 */
export function keepUnreadable(
  store: KeyValueStore | undefined,
  key: string,
  text: string,
): boolean {
  const kept = readUnreadable(store);
  if (kept[key] !== undefined) return true;
  return writeKey(store, UNREADABLE_KEY, JSON.stringify({ ...kept, [key]: text }));
}
