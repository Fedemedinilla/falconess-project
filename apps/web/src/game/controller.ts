/**
 * The game controller: the only place that holds a run. It keeps `{ seed, inputs, state }` and
 * every state comes from @falconess/sim (startSeason, advanceSeason, replaySeason); the UI reads
 * snapshots and sends inputs, and never computes a rule itself.
 *
 * Framework-free on purpose: React subscribes through `useGame` (useSyncExternalStore), tests
 * drive it directly. Snapshots are immutable and change identity only when something changed.
 */
import type {
  BlackBox,
  ContentIndex,
  Difficulty,
  RaceLog,
  RunInput,
  SeasonState,
} from "@falconess/schema";
import {
  advanceSeason,
  CURRENT_RULESET,
  newSeason as checkedSeason,
  getRuleset,
  InvalidInputError,
  RULESET_V1,
  replaySeason,
  type SimContext,
  WorkshopError,
  withRepertoire,
} from "@falconess/sim";
import { putHistory, readHistory, type SeasonEntry } from "./history";
import {
  parsePastedRun,
  parseSavedRun,
  runFingerprint,
  SAVE_SCHEMA_VERSION,
  type SavedRun,
  serializeRun,
} from "./run";
import {
  canWrite,
  type KeyValueStore,
  keepUnreadable,
  RUN_KEY,
  readKey,
  SEEN_KEY,
  writeKey,
} from "./storage";

/** What went wrong, for the screen: `ui.error.<kind>` names it, `detail` is the technical part. */
export const GAME_ERROR_KINDS = [
  "start",
  "workshop",
  "invalid-input",
  "unexpected",
  "load-json",
  "load-format",
  "load-version",
  "load-ruleset",
  "load-replay",
] as const;
export type GameErrorKind = (typeof GAME_ERROR_KINDS)[number];

export type GameError = { readonly kind: GameErrorKind; readonly detail: string };

/** A run in play: the save (seed + inputs) and the state the season rebuilt from it. */
export type ActiveRun = {
  readonly seed: string;
  readonly rulesetVersion: string;
  readonly inputs: readonly RunInput[];
  readonly state: SeasonState;
};

/**
 * The step `act` just applied (after a load: the run's last input). `before` + `input` rebuild
 * that turn's goal race with detail "full" (game/goal-race.ts) and give «Lo que pasó»
 * (screens/WeekDialog.tsx) its "before" numbers.
 */
export type Step = {
  readonly before: SeasonState;
  readonly input: RunInput;
  readonly after: SeasonState;
  /**
   * The full log of the goal race the step ran, as `act` ran it (ADR-0017, open decision 6): the
   * race screen reads it instead of running the race again (`stepRaceLog`). Absent when the step
   * ran no goal race, and after a load: then the race is rebuilt, the same log byte for byte.
   */
  readonly raceLog?: RaceLog;
};

export type GameSnapshot = {
  readonly run: ActiveRun | undefined;
  readonly lastStep: Step | undefined;
  /**
   * Whether the player has read `lastStep` in «Lo que pasó» (true when there is none): false
   * right after `act`; after a load, true only when this browser already saw that run's last week.
   */
  readonly lastStepSeen: boolean;
  readonly error: GameError | undefined;
  /** The run in play is in this browser's storage (false when storage is blocked). */
  readonly saved: boolean;
};

const EMPTY: GameSnapshot = {
  run: undefined,
  lastStep: undefined,
  lastStepSeen: true,
  error: undefined,
  saved: false,
};

/**
 * The ruleset of a pasted `replay:` line that carries no version: those lines were all printed by
 * `pnpm play` on v1 (today it prints the whole save, version included). Never the current ruleset:
 * replaying a v1 run on v2 rules gives another season.
 */
const CLI_REPLAY_RULESET = RULESET_V1.version;

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export class GameController {
  readonly #content: (rulesetVersion: string) => ContentIndex;
  readonly #store: KeyValueStore | undefined;
  readonly #listeners = new Set<() => void>();
  readonly #ctxCache = new Map<string, SimContext>();
  #snap: GameSnapshot = EMPTY;

  /**
   * `content` is the index every ruleset plays on, or a function that gives each ruleset its own
   * (`seasonContent`: v3 races its calendar's goals on the catalogue tracks).
   */
  constructor(
    content: ContentIndex | ((rulesetVersion: string) => ContentIndex),
    store: KeyValueStore | undefined,
  ) {
    this.#content = typeof content === "function" ? content : () => content;
    this.#store = store;
  }

  // --- store protocol (useSyncExternalStore) ---------------------------------------------------

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  readonly getSnapshot = (): GameSnapshot => this.#snap;

  /** Whether this browser can keep runs at all. */
  get canSave(): boolean {
    return canWrite(this.#store);
  }

  /**
   * The simulation context of the run in play: the ruleset that run started on (a v1 save keeps
   * playing v1), or the ruleset new seasons start on when there is none.
   */
  context(): SimContext {
    return this.#ctx(this.#snap.run?.rulesetVersion ?? CURRENT_RULESET.version);
  }

  /** The context a new season starts on (`CURRENT_RULESET`), whatever run is in play. */
  newRunContext(): SimContext {
    return this.#ctx(CURRENT_RULESET.version);
  }

  // --- actions ----------------------------------------------------------------------------------

  /**
   * Start a season on the current ruleset (`CURRENT_RULESET`, ADR-0006), with her repertoire
   * (ADR-0042), the leaner stats (ADR-0046), a rival's technique and the wide repertoire
   * (ADR-0055): the marks stay in the saved `start`, so a season saved before them replays without. `companions`: her two crews, in the hangar's order (ADR-0047).
   * False (and `error`) when the sim rejects the start input.
   */
  start(
    falconessId: string,
    hangar: readonly string[],
    seed: string,
    difficulty?: Difficulty,
    parents: readonly BlackBox[] = [],
    companions?: readonly string[],
  ): boolean {
    const ctx = this.newRunContext();
    try {
      const input = withRepertoire(ctx, {
        kind: "start",
        falconessId,
        hangar: [...hangar],
        parents: [...parents],
        ...(difficulty === undefined ? {} : { difficulty }),
        ...(ctx.ruleset.season.leanStats === undefined ? {} : { leanStats: true as const }),
        ...(companions === undefined ? {} : { companions: [...companions] }),
        // ADR-0051: goes with the leaner stats its effects are written for
        ...(ctx.ruleset.season.leanStats === undefined ? {} : { shortEvents: true as const }),
        // ADR-0055: a rival teaches after an optional race, so only where there are any
        ...(ctx.content.raceOffers === undefined ||
        ctx.content.getFalconess(falconessId).repertoire === undefined ||
        ctx.ruleset.season.optionalRaces?.rivalHint === undefined
          ? {}
          : { rivalHints: true as const }),
        ...(ctx.ruleset.skills?.wide === undefined ? {} : { wideRepertoire: true as const }),
      });
      // a new season checks the kin rule of its parents (ADR-0022 §5); a stored one replays unchecked
      const state = checkedSeason(ctx, seed, input);
      this.#setRun({ seed, rulesetVersion: ctx.ruleset.version, inputs: [input], state });
      return true;
    } catch (e) {
      this.#fail("start", e);
      return false;
    }
  }

  /**
   * Apply one input. A workshop order the sim refuses, or an input that does not fit the state
   * (an event is pending, the season ended), leaves the run as it was and sets `error`.
   *
   * `expectInputs` is the length of the run the screen showed when the player chose: when the
   * run has moved on since (the second click of a double click, already applied), the input is
   * ignored without an error, so one gesture never spends two weeks.
   */
  act(input: RunInput, expectInputs?: number): boolean {
    const run = this.#snap.run;
    if (!run) return false;
    if (expectInputs !== undefined && run.inputs.length !== expectInputs) return false;
    try {
      let raceLog: RaceLog | undefined;
      const after = advanceSeason(this.#ctx(run.rulesetVersion), run.state, input, {
        onGoalRace: (log) => {
          raceLog = log;
        },
      });
      this.#setRun(
        { ...run, inputs: [...run.inputs, input], state: after },
        { before: run.state, input, after, ...(raceLog === undefined ? {} : { raceLog }) },
        false,
        run,
      );
      return true;
    } catch (e) {
      if (e instanceof WorkshopError) this.#fail("workshop", e);
      else if (e instanceof InvalidInputError) this.#fail("invalid-input", e);
      else this.#fail("unexpected", e);
      return false;
    }
  }

  /**
   * Testers' undo: replay the run without its last input. The start input cannot be undone. The
   * week it goes back to was read when it was played: «Lo que pasó» does not open for it again.
   */
  undoLast(): boolean {
    const run = this.#snap.run;
    if (!run || run.inputs.length <= 1) return false;
    const inputs = run.inputs.slice(0, -1);
    try {
      const state = replaySeason(this.#ctx(run.rulesetVersion), run.seed, inputs);
      const back = { ...run, inputs, state };
      writeKey(this.#store, SEEN_KEY, runFingerprint(back));
      this.#setRun(back, undefined, true, run);
      return true;
    } catch (e) {
      this.#fail("unexpected", e);
      return false;
    }
  }

  /** Leave the run in play (it stays in storage, if it was saved) to set up a new season. */
  newSeason(): void {
    this.#emit(EMPTY);
  }

  clearError(): void {
    if (this.#snap.error) this.#emit({ ...this.#snap, error: undefined });
  }

  /**
   * The player has read «Lo que pasó» for the last step: it closes, and this browser remembers
   * it (`SEEN_KEY`, guarded storage) so a reload does not open it again.
   */
  acknowledgeStep(): void {
    const run = this.#snap.run;
    if (!run || this.#snap.lastStepSeen) return;
    writeKey(this.#store, SEEN_KEY, runFingerprint(run));
    this.#emit({ ...this.#snap, lastStepSeen: true });
  }

  /** Open «Lo que pasó» for the last step again (the recap line above the actions). */
  showStepAgain(): void {
    if (!this.#snap.lastStep || !this.#snap.lastStepSeen) return;
    this.#emit({ ...this.#snap, lastStepSeen: false });
  }

  // --- save, load, copy ------------------------------------------------------------------------

  /**
   * The run in storage, if there is a readable one (the state is not rebuilt); an unreadable one is
   * kept apart (`keepUnreadable`).
   */
  savedRun(): SavedRun | undefined {
    const text = readKey(this.#store, RUN_KEY);
    if (text === undefined) return undefined;
    const parsed = parseSavedRun(text, CLI_REPLAY_RULESET);
    if (parsed.ok) return parsed.run;
    // starting a season writes over it: keep the text of a run this version cannot read
    keepUnreadable(this.#store, RUN_KEY, text);
    return undefined;
  }

  /** Replay the stored run. */
  continueSaved(): boolean {
    const saved = this.savedRun();
    if (!saved) return false;
    return this.#replayInto(saved);
  }

  /**
   * Replay a pasted run (the JSON of "Copiar partida", or the `replay:` line of `pnpm play`), when
   * it is no larger than a season (`PASTE_LIMITS`).
   */
  loadText(text: string): boolean {
    const parsed = parsePastedRun(text, CLI_REPLAY_RULESET);
    if (!parsed.ok) {
      this.#fail(`load-${parsed.error}`, parsed.detail);
      return false;
    }
    return this.#replayInto(parsed.run);
  }

  /** The run in play as save JSON (what "Copiar partida" copies). */
  exportText(): string | undefined {
    const run = this.#snap.run;
    return run ? serializeRun(this.#toSave(run)) : undefined;
  }

  /** This browser's seasons, newest first (`history.ts`). */
  history(): SeasonEntry[] {
    return readHistory(this.#store);
  }

  /** Write the run in play to storage now. True when it was stored. */
  save(): boolean {
    const run = this.#snap.run;
    if (!run) return false;
    const saved = writeKey(this.#store, RUN_KEY, serializeRun(this.#toSave(run)));
    if (saved !== this.#snap.saved) this.#emit({ ...this.#snap, saved });
    return saved;
  }

  // --- internals --------------------------------------------------------------------------------

  /**
   * One context per ruleset, kept while `#content` hands out the same index (`seasonContent`
   * builds one per language and version): screens memoize on `context()`, and a new object on
   * every call would recompute them on every render. A language switch is a new index, hence a
   * new context.
   */
  #ctx(rulesetVersion: string): SimContext {
    const ruleset = getRuleset(rulesetVersion);
    const content = this.#content(rulesetVersion);
    const hit = this.#ctxCache.get(rulesetVersion);
    if (hit?.ruleset === ruleset && hit.content === content) return hit;
    const ctx: SimContext = { ruleset, content };
    this.#ctxCache.set(rulesetVersion, ctx);
    return ctx;
  }

  #toSave(run: ActiveRun): SavedRun {
    return {
      schemaVersion: SAVE_SCHEMA_VERSION,
      rulesetVersion: run.rulesetVersion,
      seed: run.seed,
      inputs: [...run.inputs],
    };
  }

  #replayInto(save: SavedRun): boolean {
    let ctx: SimContext;
    try {
      ctx = this.#ctx(save.rulesetVersion);
    } catch (e) {
      this.#fail("load-ruleset", e);
      return false;
    }
    try {
      // the run without its last input, then that input: the same replay, plus the last step for
      // «Lo que pasó» (which opens unless this browser already saw that week of this very run)
      const last = save.inputs.at(-1);
      let state: SeasonState;
      let step: Step | undefined;
      if (save.inputs.length > 1 && last) {
        const before = replaySeason(ctx, save.seed, save.inputs.slice(0, -1));
        state = advanceSeason(ctx, before, last);
        step = { before, input: last, after: state };
      } else state = replaySeason(ctx, save.seed, save.inputs);
      const run = {
        seed: save.seed,
        rulesetVersion: save.rulesetVersion,
        inputs: save.inputs,
        state,
      };
      this.#setRun(run, step, readKey(this.#store, SEEN_KEY) === runFingerprint(run));
      return true;
    } catch (e) {
      this.#fail("load-replay", e);
      return false;
    }
  }

  /**
   * Install a run and save it (autosave after every change), and keep it in the history: in place
   * of `before`, the same season one step earlier, or as one more when it was started or loaded.
   */
  #setRun(run: ActiveRun, lastStep?: Step, seen = true, before?: ActiveRun): void {
    const text = serializeRun(this.#toSave(run));
    const saved = writeKey(this.#store, RUN_KEY, text);
    const s = run.state;
    putHistory(
      this.#store,
      {
        seed: run.seed,
        falconessId: s.falconessId,
        difficulty: s.difficulty ?? "normal",
        turn: s.turn,
        status: s.status,
        ...(s.endReason === undefined ? {} : { endReason: s.endReason }),
        ...(s.grade === undefined ? {} : { grade: s.grade }),
        updatedAt: new Date().toISOString(),
        save: text,
      },
      before && serializeRun(this.#toSave(before)),
    );
    const lastStepSeen = lastStep === undefined || seen;
    this.#emit({ run, lastStep, lastStepSeen, error: undefined, saved });
  }

  #fail(kind: GameErrorKind, e: unknown): void {
    this.#emit({ ...this.#snap, error: { kind, detail: message(e) } });
  }

  #emit(snap: GameSnapshot): void {
    this.#snap = snap;
    for (const listener of this.#listeners) listener();
  }
}
