import { resolve } from "node:path";
import { loadSeasonContent } from "@falconess/content";
import { CURRENT_RULESET, getRuleset, type Ruleset, type SimContext } from "@falconess/sim";

/** Tiny `--key value` / `--flag` parser; no dependency needed. */
export function parseArgs(argv: readonly string[]): Record<string, string | true> {
  const out: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a?.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      out[key] = next;
      i++;
    } else out[key] = true;
  }
  return out;
}

export function argString(
  args: Record<string, string | true>,
  key: string,
  fallback: string,
): string {
  const v = args[key];
  return typeof v === "string" ? v : fallback;
}

/**
 * A path flag: an absolute path as given, a relative one (or the fallback) under `root`. Joining it
 * to `root` instead sent `--out /tmp/x` to `<root>/tmp/x`, inside the repository.
 */
export function argPath(
  args: Record<string, string | true>,
  key: string,
  fallback: string,
  root: string,
): string {
  return resolve(root, argString(args, key, fallback));
}

/**
 * `--ruleset vN`: the ruleset a new run starts on (ADR-0006 D1). Default `CURRENT_RULESET`; an
 * unknown version throws.
 */
export function argRuleset(
  args: Record<string, string | true>,
  fallback: string = CURRENT_RULESET.version,
): Ruleset {
  return getRuleset(argString(args, "ruleset", fallback));
}

/** The context a season of `ruleset` plays on: its content with its calendar's goals (`loadSeasonContent`). */
export function seasonContext(ruleset: Ruleset): SimContext {
  return { ruleset, content: loadSeasonContent(ruleset.version) };
}
