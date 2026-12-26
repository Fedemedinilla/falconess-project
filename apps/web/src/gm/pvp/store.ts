import { z } from "zod";
import {
  browserStore,
  type KeyValueStore,
  keepUnreadable,
  readKey,
  writeKey,
} from "../../game/storage";
import { Creation } from "./creation";

/** The Falconess made by hand in the game-master build, the newest first. */
export const CREATIONS_KEY = "falconess.juego.creadas";

/** One in this browser's list: the id is only the list's, never part of her code. */
export const Kept = z.strictObject({ id: z.string().min(1), made: Creation });
export type Kept = z.infer<typeof Kept>;

/** What cannot be read is left out, after the whole list's text is kept apart. */
export function readCreations(store: KeyValueStore | undefined = browserStore()): Kept[] {
  const raw = readKey(store, CREATIONS_KEY);
  if (raw === undefined) return [];
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    list = undefined;
  }
  if (!Array.isArray(list)) {
    keepUnreadable(store, CREATIONS_KEY, raw);
    return [];
  }
  const out: Kept[] = [];
  for (const item of list) {
    const parsed = Kept.safeParse(item);
    if (parsed.success) out.push(parsed.data);
  }
  if (out.length < list.length) keepUnreadable(store, CREATIONS_KEY, raw);
  return out;
}

const write = (store: KeyValueStore | undefined, list: readonly Kept[]) =>
  writeKey(store, CREATIONS_KEY, JSON.stringify(list));

/** Keep her: over the one with her id, else first. False when the browser did not store it. */
export function keepCreation(
  kept: Kept,
  store: KeyValueStore | undefined = browserStore(),
): boolean {
  const list = readCreations(store);
  const there = list.some((k) => k.id === kept.id);
  return write(store, there ? list.map((k) => (k.id === kept.id ? kept : k)) : [kept, ...list]);
}

export function dropCreation(
  id: string,
  store: KeyValueStore | undefined = browserStore(),
): boolean {
  return write(
    store,
    readCreations(store).filter((k) => k.id !== id),
  );
}

/** «Falconess 01», «Falconess 02»…: the first number no kept one has. */
export function nextName(list: readonly Kept[], word: string): string {
  const used = new Set(list.map((k) => k.made.name));
  let n = 1;
  while (used.has(`${word} ${String(n).padStart(2, "0")}`)) n += 1;
  return `${word} ${String(n).padStart(2, "0")}`;
}
