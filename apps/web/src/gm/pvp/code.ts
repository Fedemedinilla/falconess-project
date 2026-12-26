/**
 * A made Falconess as text to paste elsewhere: `FALCONESS1.<check>.<JSON in base64url>`. It carries
 * her two boxes whole, so it needs nothing of the browser it came from. The check catches a code cut
 * or changed on the way; it is no signature, so it does not stop someone from writing her by hand.
 */
import { fnv1a32 } from "@falconess/rng";
import type { SimContext } from "@falconess/sim";
import { Creation, finish, type Problem } from "./creation";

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

export function creationCode(c: Creation): string {
  const body = toBase64Url(JSON.stringify(Creation.parse(c)));
  return `${CODE_PREFIX}.${check(body)}.${body}`;
}

export type ReadCode =
  | { readonly ok: true; readonly made: Creation }
  /** `not-a-code`: another text. `damaged`: cut or changed. `version`: made on other rules. */
  | { readonly ok: false; readonly why: "not-a-code" | "damaged" | "version" }
  | { readonly ok: false; readonly why: "rules"; readonly problems: readonly Problem[] };

/** Read a code, and check she could race here: a code written by hand passes the same rules. */
export function readCreationCode(ctx: SimContext, text: string): ReadCode {
  // a chat may break a long line
  const [prefix, sum, body, ...rest] = text.replace(/\s+/g, "").split(".");
  if (prefix !== CODE_PREFIX) return { ok: false, why: "not-a-code" };
  if (body === undefined || rest.length > 0 || check(body) !== sum)
    return { ok: false, why: "damaged" };
  let json: unknown;
  try {
    json = JSON.parse(fromBase64Url(body));
  } catch {
    return { ok: false, why: "damaged" };
  }
  const parsed = Creation.safeParse(json);
  if (!parsed.success) return { ok: false, why: "damaged" };
  if (parsed.data.rulesetVersion !== ctx.ruleset.version) return { ok: false, why: "version" };
  const done = finish(ctx, parsed.data);
  return done.ok ? done : { ok: false, why: "rules", problems: done.problems };
}
