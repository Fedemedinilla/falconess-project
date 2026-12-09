import { BlackBox } from "@falconess/schema";
import {
  browserStore,
  type KeyValueStore,
  keepUnreadable,
  readKey,
  removeKey,
  writeKey,
} from "./storage";

/**
 * The black boxes this browser's seasons left (ADR-0013): the newest first, at most `slots`
 * (`MAX_BOXES` unless the economy says, ADR-0021), one per box id. A finished season adds its own;
 * the character select offers them as parents. Anything stored that is not a valid box is dropped
 * on read, after the list's text is kept apart (`keepUnreadable`).
 *
 * With the inventory full a new box waits apart (`PENDING_KEY`, ADR-0021 §5) until the player
 * dismantles or breaks one: none is dropped without asking.
 */
export const BOXES_KEY = "falconess.juego.cajas";
export const PENDING_KEY = "falconess.juego.cajas-nuevas";
export const MAX_BOXES = 20;

/**
 * Whether a season of `rulesetVersion` leaves and inherits black boxes: v3 and later (ADR-0013; no
 * inheritance before v3). A box crosses versions (ADR-0027 decision 6): a v3 box is a parent of a
 * v4 season, so the home, the parents' pick and the inventory show every box of v3 and later.
 */
export function heritable(rulesetVersion: string): boolean {
  return Number(/^v(\d+)$/.exec(rulesetVersion)?.[1] ?? 0) >= 3;
}

/** The boxes a season can show and choose as parents: every kept box of v3 and later. */
export function readHeritableBoxes(store: KeyValueStore | undefined = browserStore()): BlackBox[] {
  return readBoxes(store).filter((b) => heritable(b.rulesetVersion));
}
/** New boxes waiting for a free slot; more than this and the oldest waiting one goes. */
const MAX_PENDING = 5;

export function readBoxes(store: KeyValueStore | undefined = browserStore()): BlackBox[] {
  return readList(store, BOXES_KEY);
}

/** The new boxes waiting for a free slot, the newest first. */
export function readPending(store: KeyValueStore | undefined = browserStore()): BlackBox[] {
  return readList(store, PENDING_KEY);
}

function readList(store: KeyValueStore | undefined, key: string): BlackBox[] {
  const raw = readKey(store, key);
  if (raw === undefined) return [];
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    list = undefined;
  }
  if (!Array.isArray(list)) {
    keepUnreadable(store, key, raw);
    return [];
  }
  const out: BlackBox[] = [];
  for (const item of list) {
    const parsed = BlackBox.safeParse(item);
    if (parsed.success) out.push(parsed.data);
  }
  // a box dropped here is gone at the next write: keep the whole list's text first
  if (out.length < list.length) keepUnreadable(store, key, raw);
  return out;
}

/**
 * Keep `box` (newest first), or let it wait when the inventory is full; a box already kept or
 * waiting stays where it was. True when stored.
 */
export function addBox(
  box: BlackBox,
  store: KeyValueStore | undefined = browserStore(),
  slots: number = MAX_BOXES,
): boolean {
  const boxes = readBoxes(store);
  const pending = readPending(store);
  if (boxes.some((b) => b.id === box.id) || pending.some((b) => b.id === box.id)) return true;
  if (boxes.length < slots) return writeKey(store, BOXES_KEY, JSON.stringify([box, ...boxes]));
  return writeKey(store, PENDING_KEY, JSON.stringify([box, ...pending].slice(0, MAX_PENDING)));
}

/**
 * Take the box `id` out, kept or waiting (dismantled or broken, ADR-0021), and move the oldest
 * waiting boxes into the freed slots. The box taken out, or undefined when there is none.
 */
export function removeBox(
  id: string,
  store: KeyValueStore | undefined = browserStore(),
  slots: number = MAX_BOXES,
): BlackBox | undefined {
  const boxes = readBoxes(store);
  const pending = readPending(store);
  const gone = boxes.find((b) => b.id === id) ?? pending.find((b) => b.id === id);
  if (!gone) return undefined;
  const kept = boxes.filter((b) => b.id !== id);
  const waiting = pending.filter((b) => b.id !== id);
  while (kept.length < slots && waiting.length > 0) {
    const oldest = waiting.pop();
    if (oldest) kept.unshift(oldest);
  }
  writeKey(store, BOXES_KEY, JSON.stringify(kept));
  if (waiting.length > 0) writeKey(store, PENDING_KEY, JSON.stringify(waiting));
  else removeKey(store, PENDING_KEY);
  return gone;
}

/** Remove every box, kept or waiting (the game-master build's «Borrar todas las cajas»). */
export function clearBoxes(store: KeyValueStore | undefined = browserStore()): boolean {
  removeKey(store, PENDING_KEY);
  return writeKey(store, BOXES_KEY, "[]");
}
