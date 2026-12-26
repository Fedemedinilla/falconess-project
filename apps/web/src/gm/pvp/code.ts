/**
 * A made Falconess as text to paste elsewhere: `FALCONESS1.<check>.<JSON in base64url>`. It carries
 * her two boxes whole, so it needs nothing of the browser it came from. The check catches a code cut
 * or changed on the way; it is no signature, so it does not stop someone from writing her by hand.
 */
import { fnv1a32 } from "@falconess/rng";
import { type RaceLog, Slug } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import { z } from "zod";
import { Creation, finish, type Problem, problemsOf } from "./creation";
import { type RaceSetup, runRace, SEATS } from "./table";

export const CODE_PREFIX = "FALCONESS1";

const check = (body: string) => fnv1a32(body).toString(16).padStart(8, "0");

function toBase64Url(text: string): string {
  let bytes = "";
  for (const b of new TextEncoder().encode(text)) bytes += String.fromCharCode(b);
  return btoa(bytes).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function fromBase64Url(text: string): string {
  const bytes = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return new TextDecoder("utf-8", { fatal: true }).decode(
    Uint8Array.from(bytes, (c) => c.charCodeAt(0)),
  );
}

const pack = (prefix: string, value: unknown): string => {
  const body = toBase64Url(JSON.stringify(value));
  return `${prefix}.${check(body)}.${body}`;
};

type Unpacked =
  | { readonly ok: true; readonly json: unknown }
  | { readonly ok: false; readonly why: "not-a-code" | "damaged" };

function unpack(prefix: string, text: string): Unpacked {
  // a chat may break a long line
  const [head, sum, body, ...rest] = text.replace(/\s+/g, "").split(".");
  if (head !== prefix) return { ok: false, why: "not-a-code" };
  if (body === undefined || rest.length > 0 || check(body) !== sum)
    return { ok: false, why: "damaged" };
  try {
    return { ok: true, json: JSON.parse(fromBase64Url(body)) };
  } catch {
    return { ok: false, why: "damaged" };
  }
}

export function creationCode(c: Creation): string {
  return pack(CODE_PREFIX, Creation.parse(c));
}

export type ReadCode =
  | { readonly ok: true; readonly made: Creation }
  /** `not-a-code`: another text. `damaged`: cut or changed. `version`: made on other rules. */
  | { readonly ok: false; readonly why: "not-a-code" | "damaged" | "version" }
  | { readonly ok: false; readonly why: "rules"; readonly problems: readonly Problem[] };

/** Read a code, and check she could race here: a code written by hand passes the same rules. */
export function readCreationCode(ctx: SimContext, text: string): ReadCode {
  const read = unpack(CODE_PREFIX, text);
  if (!read.ok) return read;
  const parsed = Creation.safeParse(read.json);
  if (!parsed.success) return { ok: false, why: "damaged" };
  if (parsed.data.rulesetVersion !== ctx.ruleset.version) return { ok: false, why: "version" };
  const done = finish(ctx, parsed.data);
  return done.ok ? done : { ok: false, why: "rules", problems: done.problems };
}

export const RACE_PREFIX = "CARRERA1";

const RaceCode = z.strictObject({
  v: z.literal(1),
  /** The eight, in lane order. */
  field: z.array(Creation).length(SEATS),
  courseId: Slug,
  seed: z.string().min(1).max(60),
  /** The check of the log it gave where it was copied: the same race has the same. */
  log: z.string(),
});

const logCheck = (log: RaceLog) => check(JSON.stringify(log));

/** A race as text: its eight, course and seed, which are all of it, and the check of its log. */
export function raceCode(ctx: SimContext, r: RaceSetup): string {
  const race = { v: 1, ...r, log: logCheck(runRace(ctx, r)) };
  return pack(RACE_PREFIX, RaceCode.parse(race));
}

export type ReadRace =
  | { readonly ok: true; readonly setup: RaceSetup; readonly log: RaceLog }
  /** `other-race`: these rules or this content are not the ones it was run on. */
  | {
      readonly ok: false;
      readonly why: "not-a-code" | "damaged" | "version" | "rules" | "other-race";
    };

/** Read a race and run it again; never shows one that is not, byte by byte, the one copied. */
export function readRaceCode(ctx: SimContext, text: string): ReadRace {
  const read = unpack(RACE_PREFIX, text);
  if (!read.ok) return read;
  const parsed = RaceCode.safeParse(read.json);
  if (!parsed.success) return { ok: false, why: "damaged" };
  const { field, courseId, seed } = parsed.data;
  if (field.some((c) => c.rulesetVersion !== ctx.ruleset.version))
    return { ok: false, why: "version" };
  if (!ctx.content.courses.has(courseId) || field.some((c) => problemsOf(ctx, c).length > 0))
    return { ok: false, why: "rules" };
  const setup = { field, courseId, seed };
  const log = runRace(ctx, setup);
  return logCheck(log) === parsed.data.log
    ? { ok: true, setup, log }
    : { ok: false, why: "other-race" };
}
