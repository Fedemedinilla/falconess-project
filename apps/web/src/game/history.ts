import { Difficulty, Grade, SeasonEndReason } from "@falconess/schema";
import { z } from "zod";
import { parseSavedRun, SAVE_SCHEMA_VERSION, type SavedRun, serializeRun } from "./run";
import { type KeyValueStore, keepUnreadable, readKey, writeKey } from "./storage";

/**
 * This browser's seasons (owner 2026-11-11: «exportar temporadas anteriores»): every run played
 * here, finished or not, newest first, one entry per season, at most `MAX_SEASONS`. Each entry
 * keeps the save itself (seed + inputs, what «Exportar» hands out) and a few facts for the list.
 * The controller updates the entry of the run in play after every step, so starting or loading a
 * season never loses another one, not even of the same seed. Anything stored that does not read
 * back is dropped.
 */
export const HISTORY_KEY = "falconess.juego.temporadas";
export const MAX_SEASONS = 30;

const Entry = z.strictObject({
  seed: z.string().min(1),
  falconessId: z.string().min(1),
  difficulty: Difficulty,
  turn: z.number().int(),
  status: z.enum(["active", "ended"]),
  endReason: SeasonEndReason.optional(),
  grade: Grade.optional(),
  /** When it was last played, ISO 8601 (this browser's clock). */
  updatedAt: z.string(),
  /** The save, as `serializeRun` writes it. */
  save: z.string(),
});
export type SeasonEntry = z.infer<typeof Entry>;

export function readHistory(store: KeyValueStore | undefined): SeasonEntry[] {
  const raw = readKey(store, HISTORY_KEY);
  if (raw === undefined) return [];
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    list = undefined;
  }
  if (!Array.isArray(list)) {
    keepUnreadable(store, HISTORY_KEY, raw);
    return [];
  }
  const out: SeasonEntry[] = [];
  for (const item of list) {
    const parsed = Entry.safeParse(item);
    if (parsed.success) out.push(parsed.data);
  }
  // an entry dropped here is gone at the next `putHistory`: keep the whole list's text first
  if (out.length < list.length) keepUnreadable(store, HISTORY_KEY, raw);
  return out;
}

/** A save's text with its fields in the schema's order (a run in play keeps them as they came). */
function canonical(save: string): string {
  const parsed = parseSavedRun(save, "v1");
  return parsed.ok ? serializeRun(parsed.run) : save;
}

/**
 * Keep `entry` first, in place of the same season: the one with its save, or with `before`, the
 * save of the run in play before this step. True when stored.
 */
export function putHistory(
  store: KeyValueStore | undefined,
  entry: SeasonEntry,
  before?: string,
): boolean {
  const same = new Set([entry.save, ...(before === undefined ? [] : [before])].map(canonical));
  const rest = readHistory(store).filter(
    (e) => e.seed !== entry.seed || !same.has(canonical(e.save)),
  );
  return writeKey(store, HISTORY_KEY, JSON.stringify([entry, ...rest].slice(0, MAX_SEASONS)));
}

/** The entry's save, read back (undefined if it no longer parses). */
export function entrySave(entry: SeasonEntry): SavedRun | undefined {
  const parsed = parseSavedRun(entry.save, "v1");
  return parsed.ok && parsed.run.schemaVersion === SAVE_SCHEMA_VERSION ? parsed.run : undefined;
}

/** A file name for an exported season: `falconess-peregrina-s48-265138.json`. */
export function exportFileName(entry: Pick<SeasonEntry, "falconessId" | "turn" | "seed">): string {
  const seed = entry.seed.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16) || "temporada";
  return `falconess-${entry.falconessId}-s${entry.turn}-${seed}.json`;
}

export { serializeRun };
