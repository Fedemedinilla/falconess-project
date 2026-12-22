/**
 * The save format of a run (BRIEF section 2, rule 3; ROADMAP D26): seed + RunInput[] with the
 * save's `schemaVersion` and the `rulesetVersion` it was played on. Never a state snapshot: the
 * state comes back by replaying. It is also what "Copiar partida" copies and "Cargar partida"
 * reads, so a tester can paste a run into a message and anyone can replay it exactly.
 *
 * The pieces are the schema's own (`RunInput`, `RulesetVersion`); only the envelope is defined
 * here. It belongs in packages/schema once the owner approves a schema change.
 */
import { RulesetVersion, RunInput } from "@falconess/schema";
import { z } from "zod";

export const SAVE_SCHEMA_VERSION = 1;

const inputsSchema = z
  .array(RunInput)
  .min(1)
  .refine((inputs) => inputs[0]?.kind === "start", "the first input must be `start`");

const SavedRunSchema = z.strictObject({
  schemaVersion: z.literal(SAVE_SCHEMA_VERSION),
  rulesetVersion: RulesetVersion,
  seed: z.string().min(1),
  inputs: inputsSchema,
});
export type SavedRun = z.infer<typeof SavedRunSchema>;

/** `pnpm play` prints `replay: {"seed": ..., "inputs": [...]}` on exit: accepted as well. */
const CliReplaySchema = z.strictObject({ seed: z.string().min(1), inputs: inputsSchema });

export type ParseRunResult =
  | { readonly ok: true; readonly run: SavedRun }
  | { readonly ok: false; readonly error: "json" | "format" | "version"; readonly detail: string };

function issues(error: z.ZodError): string {
  return error.issues
    .slice(0, 3)
    .map((i) => `$${i.path.length > 0 ? `.${i.path.join(".")}` : ""}: ${i.message}`)
    .join("; ");
}

/**
 * Read a pasted or stored run. `currentRuleset` is the version a CLI replay (which carries none)
 * was played on. The ruleset itself is checked by the caller, which knows the rulesets it has.
 */
export function parseSavedRun(text: string, currentRuleset: string): ParseRunResult {
  const trimmed = text.trim().replace(/^replay:\s*/, "");
  let data: unknown;
  try {
    data = JSON.parse(trimmed);
  } catch (e) {
    return { ok: false, error: "json", detail: e instanceof Error ? e.message : String(e) };
  }
  if (typeof data === "object" && data !== null && "schemaVersion" in data) {
    const version: unknown = Reflect.get(data, "schemaVersion");
    if (version !== SAVE_SCHEMA_VERSION)
      return { ok: false, error: "version", detail: `schemaVersion ${String(version)}` };
    const parsed = SavedRunSchema.safeParse(data);
    return parsed.success
      ? { ok: true, run: parsed.data }
      : { ok: false, error: "format", detail: issues(parsed.error) };
  }
  const cli = CliReplaySchema.safeParse(data);
  if (!cli.success) return { ok: false, error: "format", detail: issues(cli.error) };
  return {
    ok: true,
    run: {
      schemaVersion: SAVE_SCHEMA_VERSION,
      rulesetVersion: currentRuleset,
      seed: cli.data.seed,
      inputs: cli.data.inputs,
    },
  };
}

/**
 * What a pasted run may bring: a season is 48 weeks with an event at most each plus its workshop
 * visits, and the seed is what the page's own field takes. Past them it is refused before it
 * replays: the visits cost quadratic time on the page's thread, and the seed is stored four times.
 */
export const PASTE_LIMITS = { chars: 100_000, inputs: 500, seed: 64 } as const;

/** `parseSavedRun` for a text somebody pasted: refused as `format` when it is past the limits. */
export function parsePastedRun(text: string, currentRuleset: string): ParseRunResult {
  const over = (what: string, n: number, max: number): ParseRunResult => ({
    ok: false,
    error: "format",
    detail: `${what}: ${n} > ${max}`,
  });
  if (text.length > PASTE_LIMITS.chars) return over("$", text.length, PASTE_LIMITS.chars);
  const parsed = parseSavedRun(text, currentRuleset);
  if (!parsed.ok) return parsed;
  const { seed, inputs } = parsed.run;
  if (seed.length > PASTE_LIMITS.seed) return over("$.seed", seed.length, PASTE_LIMITS.seed);
  if (inputs.length > PASTE_LIMITS.inputs)
    return over("$.inputs", inputs.length, PASTE_LIMITS.inputs);
  return parsed;
}

/** One line of JSON, field order fixed: easy to paste into a chat or an issue. */
export function serializeRun(run: SavedRun): string {
  return JSON.stringify({
    schemaVersion: run.schemaVersion,
    rulesetVersion: run.rulesetVersion,
    seed: run.seed,
    inputs: run.inputs,
  });
}

/**
 * A short id of a run at its current length: ruleset, seed, number of inputs and a 32-bit FNV-1a
 * hash of the inputs. Two runs that differ in any input get different ids (up to hash collisions,
 * harmless here: the id only decides whether «Lo que pasó» opens again after a reload).
 */
export function runFingerprint(run: {
  readonly rulesetVersion: string;
  readonly seed: string;
  readonly inputs: readonly RunInput[];
}): string {
  const text = JSON.stringify(run.inputs);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${run.rulesetVersion}|${run.seed}|${run.inputs.length}|${hash.toString(16).padStart(8, "0")}`;
}

/**
 * How many inputs a fingerprint (`runFingerprint`) counts, when it is one of this run's season (the
 * same ruleset and seed); undefined for another season's, or for a text that is no fingerprint.
 */
export function fingerprintInputs(
  fp: string,
  run: { readonly rulesetVersion: string; readonly seed: string },
): number | undefined {
  const prefix = `${run.rulesetVersion}|${run.seed}|`;
  if (!fp.startsWith(prefix)) return undefined;
  const rest = /^(\d+)\|[0-9a-f]{8}$/.exec(fp.slice(prefix.length));
  return rest ? Number(rest[1]) : undefined;
}
