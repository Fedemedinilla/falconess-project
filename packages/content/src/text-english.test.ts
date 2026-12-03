import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONTENT_ROOT } from "./node";

/**
 * No Spanish left in en.json. A value is flagged when it has «¿» or «¡», when one of its words has
 * a Spanish letter (á é í ó ú ü ñ), or when it is the very value of es.json. Proper names and the
 * words both languages share are the exceptions below, each with its reason.
 */

function table(lang: string): Record<string, string> {
  return JSON.parse(readFileSync(join(CONTENT_ROOT, "text", `${lang}.json`), "utf8"));
}

/** Names of the game, the same in every language. Whole phrases, removed before the words are read. */
const PROPER_NAMES: Readonly<Record<string, string>> = {
  "Altair Systems": "manufacturer",
  "Boneyard Works": "manufacturer",
  "Kōryū Racing": "manufacturer",
  "Lumière Aéronef": "manufacturer (French on purpose)",
  "Steinhaus Aerowerk": "manufacturer",
  Cernícala: "runner and speaker (Spanish bird name, kept in English)",
  Caracara: "runner",
  Peregrina: "runner and speaker",
  Lanaria: "SR runner (Spanish bird name, kept in English)",
  Primilla: "SR runner (Spanish bird name, kept in English)",
  Chimanga: "SR runner (Spanish bird name, kept in English)",
  Alcotana: "SR runner (Spanish bird name, kept in English)",
  Azora: "SR runner (Spanish bird name, kept in English)",
  Eleonora: "SR runner (Spanish bird name, kept in English)",
  Mixta: "SR runner (Spanish bird name, kept in English)",
  Milana: "speaker",
  Gerifalte: "the mirror rival",
  Ger: "the mirror rival's lane, short for Gerifalte",
  Falconess: "the game",
  Erzherzog: "frame",
  Étoile: "frame (French on purpose)",
  Falke: "frame",
  Hayate: "frame",
  Horizon: "frame",
  Kite: "frame",
  Mule: "frame",
  Nimbus: "frame",
  Shiden: "frame",
  Sylphe: "frame",
};

/** Words the English interface shares with the Spanish one, so the same value is right in both. */
const SHARED_WORDS: Readonly<Record<string, string>> = {
  sprint: "a distance and a course: English in both languages",
  normal: "mood, difficulty and pace",
  final: "a race phase and a cup round",
  semifinal: "a cup round",
  stats: "English in both languages",
  stat: "English in both languages, like «stats»",
  hangar: "same word in both languages",
  firmware: "a part slot, English in both languages",
  boost: "a race mechanic, English in both languages",
  plan: "same word in both languages",
  replan: "a race event, the same in both languages",
  rival: "same word in both languages",
  visor: "same word in both languages",
  auto: "the story's autoplay button",
  base: "same word in both languages",
  dur: "short for durability / durabilidad",
  agi: "stat abbreviation",
  int: "stat abbreviation",
  tec: "stat abbreviation",
  gacha: "the genre word, the same in both languages",
};

/** Units, symbols and codes: no language. */
const NO_LANGUAGE = new Set(["m", "s", "km", "h", "p", "u", "r", "g", "pt", "zzz"]);

/**
 * Scene and chat keys (`story.*`, `chat.*`) the owner writes by hand: if one is flagged it waits
 * here for the owner instead of being translated by a tool. Empty on 2026-11-30.
 */
const PENDING_FOR_OWNER: ReadonlySet<string> = new Set<string>([]);

const SPANISH_LETTER = /[áéíóúüñ]/i;

function words(value: string): string[] {
  let rest = value.replace(/\{[A-Za-z0-9_]+\}/g, " ");
  for (const name of Object.keys(PROPER_NAMES)) rest = rest.split(name).join(" ");
  return (rest.match(/\p{L}+/gu) ?? []).map((w) => w.toLowerCase());
}

/** Why a value reads as Spanish, or undefined. */
function spanishReason(value: string, spanish: string | undefined): string | undefined {
  if (/[¿¡]/.test(value)) return "¿ or ¡";
  const ws = words(value);
  const accented = ws.find((w) => SPANISH_LETTER.test(w));
  if (accented !== undefined) return `Spanish letter in «${accented}»`;
  if (value === spanish) {
    const own = ws.filter((w) => !NO_LANGUAGE.has(w) && SHARED_WORDS[w] === undefined);
    if (own.length > 0) return `same as es.json (${own.join(", ")})`;
  }
  return undefined;
}

describe("English text has no Spanish left (task «El inglés al día», 2026-11-30)", () => {
  const es = table("es");
  const en = table("en");
  const flagged = Object.entries(en)
    .map(([key, value]) => [key, spanishReason(value, es[key])] as const)
    .filter((e): e is readonly [string, string] => e[1] !== undefined);

  it("flags no key outside the owner's pending scenes and chats", () => {
    expect(flagged.filter(([key]) => !PENDING_FOR_OWNER.has(key))).toEqual([]);
  });

  it("lists only scene and chat keys as pending, and only while they are still in Spanish", () => {
    const keys = new Set(flagged.map(([key]) => key));
    for (const key of PENDING_FOR_OWNER) {
      expect(key).toMatch(/^(story|chat)\./);
      expect(keys.has(key), `${key} is in English now: take it off the pending list`).toBe(true);
    }
  });

  it("catches Spanish, but not names, units or shared words", () => {
    expect(spanishReason("¿Seguimos?", undefined)).toBe("¿ or ¡");
    expect(spanishReason("Next week", "Próxima semana")).toBeUndefined();
    expect(spanishReason("Próxima semana", "Próxima semana")).toMatch(/próxima/);
    expect(spanishReason("Semana", "Semana")).toMatch(/same as es/);
    expect(spanishReason("Cernícala's notebook", "La libreta de Cernícala")).toBeUndefined();
    expect(spanishReason("{m} m", "{m} m")).toBeUndefined();
    expect(spanishReason("Sprint", "Sprint")).toBeUndefined();
  });
});
