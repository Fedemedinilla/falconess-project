/**
 * The rule that turns the measure of `measure.ts` into each Falconess's repertoire (approved by the
 * owner on 2026-12-23, docs/design/medida-repertorio.md): the white she knows from the start, her
 * kit and the whites the workshop offers her, with the reason each measured white is in or out.
 * Pure and deterministic: every tie goes by id. Whites only; a gold follows its white.
 */
import type { Distance, Position } from "@falconess/schema";
import { goldFor, type SimContext, skillCost } from "@falconess/sim";
import { metres, rate, type UniqueSums } from "../unique/measure.js";
import { genericActives, measuredPositions } from "./measure.js";

/** Rule 1: a white under this many metres per goal race does not pay for its price. */
export const MIN_METRES = 0.25;
/** Rule 1: to the player, a white that fires in fewer races than this looks broken. */
export const MIN_FIRES = 0.25;
/** Rule 2: two families with a gold, as `skillKit` holds. */
export const KIT_SIZE = 2;
/** Rule 3: whites of her position and distances; the other three are what sets her apart. */
export const MAX_OWN = 5;
/** Rule 3: whites that only serve in her second position, a plan B and not half of the list. */
export const MAX_SECOND = 2;
/** Rule 4: whites of a repertoire, for five free slots: she has to choose. */
export const MAX_WHITES = 8;
/** Rule 4: repertoires a generic can be in, or the best ones would be in all ten. */
export const MAX_SHARED = 6;
/** Rule 5: with fewer whites than this there is nothing to choose between. */
export const MIN_WHITES = 5;
/** What a metre in her second position is worth next to one at home: she runs there less. */
export const SECOND_WEIGHT = 0.6;
/** Rule 4: floor of the average (m), or a generic nobody else can use would always win. */
export const AVERAGE_FLOOR = 0.2;
/** Rule 6: the known white is one of the cheap ones (`WORKSHOP.skillPrices`, position and distance). */
export const KNOWN_PRICE = 80;
/** Rule 6: she sees it fire in at least half of her goal races. */
export const KNOWN_FIRES = 0.5;
/** Rule 6: worth something (rule 1) without giving away the best white of her list. */
export const KNOWN_METRES = 0.5;

/** A white of the workshop: what she must run for it to fire, its price and its gold. */
export type White = {
  readonly id: string;
  readonly price: number;
  readonly position?: Position;
  readonly distance?: Distance;
  readonly gold?: string;
};

/** What the rule reads of a Falconess. */
export type Runner = {
  readonly id: string;
  /** Her preferred position, the «A» of the rule. */
  readonly home: Position;
  /** The other position she was measured in, the «B» of the rule. */
  readonly second?: Position;
  /** The distances where she has an A. */
  readonly distances: readonly Distance[];
  /** Her approved kit (her repertoire's, else her `skillKit`), the whites of it the ruleset sells. */
  readonly kit: readonly string[];
};

/** Why a white is in her repertoire. */
export type InReason = "kit" | "kit-swap" | "own" | "second" | "fill" | "minimum";
/** The bar of rule 1 a white misses in one position. */
export type Miss = "silent" | "few-fires" | "few-metres" | "noise";
/** Why it is out: it does not serve, or it serves and there was no place for it. */
export type OutReason = Miss | "own-full" | "second-full" | "second-only" | "cap" | "full";

export type Repertoire = {
  /** The white she knows from the start: one, or none if no white qualifies. */
  readonly knows: readonly string[];
  readonly kit: readonly string[];
  readonly whites: readonly string[];
  readonly reasons: Readonly<Record<string, InReason | OutReason>>;
};

/** The whites a ruleset sells, by id, at the workshop's price. */
export function whitesOf(ctx: SimContext): White[] {
  return genericActives(ctx.ruleset.version).flatMap((id) => {
    const skill = ctx.content.getSkill(id);
    if (skill.kind !== "active" || skill.upgradeOf !== undefined) return [];
    const { runningPosition: position, distance } = skill.trigger;
    const gold = goldFor(ctx, id);
    return [
      {
        id,
        // a generic white costs the same to every Falconess, so none is named
        price: skillCost(ctx, { falconessId: "" }, id),
        ...(position === undefined ? {} : { position }),
        ...(distance === undefined ? {} : { distance }),
        ...(gold === undefined ? {} : { gold }),
      },
    ];
  });
}

/** What the rule reads of Falconess `id` in the content of `ctx`. */
export function runnerOf(ctx: SimContext, id: string): Runner {
  const f = ctx.content.getFalconess(id);
  const second = measuredPositions(f).find((p) => p !== f.preferredPosition);
  const sold = new Set(whitesOf(ctx).map((w) => w.id));
  const letters = Object.entries(f.distanceAptitude ?? {}) as [Distance, string][];
  return {
    id,
    home: f.preferredPosition,
    ...(second === undefined ? {} : { second }),
    distances: letters.filter(([, letter]) => letter === "A").map(([d]) => d),
    kit: (f.repertoire?.kit ?? f.skillKit ?? []).filter((w) => sold.has(w)),
  };
}

/** A skill in one position: metres per goal race, share of races fired and the bar it misses. */
type Read = { readonly mean: number; readonly fires: number; readonly miss?: Miss };
const NOTHING: Read = { mean: 0, fires: 0, miss: "silent" };

/** Rule 1: the read of `id` at `p`, with no `miss` when it serves there. */
function readAt(sums: UniqueSums, id: string, p: Position | undefined): Read {
  if (p === undefined) return NOTHING;
  const cut = [`p:${p}`];
  const { mean, half } = metres(sums, id, cut);
  const fires = rate(sums, "act", id, cut);
  const miss: Miss | undefined =
    fires === 0
      ? "silent"
      : fires < MIN_FIRES
        ? "few-fires"
        : mean < MIN_METRES
          ? "few-metres"
          : mean - half <= 0
            ? "noise"
            : undefined;
  return { mean, fires, ...(miss === undefined ? {} : { miss }) };
}

/** A white as one Falconess reads it. */
type Worth = {
  readonly white: White;
  readonly home: Read;
  readonly second: Read;
  /** Metres it brings her where it serves: at home, else `SECOND_WEIGHT` of the second position's. */
  readonly value: number;
  /** The same for its gold, whether it reaches the bar or not. */
  readonly gold: number;
};

const servesHome = (w: Worth) => w.home.miss === undefined;
const serves = (w: Worth) => servesHome(w) || w.second.miss === undefined;
const hers = (w: Worth) => w.white.position !== undefined || w.white.distance !== undefined;

function worthOf(runner: Runner, white: White, sums: UniqueSums): Worth {
  const home = readAt(sums, white.id, runner.home);
  const second = readAt(sums, white.id, runner.second);
  const gold = white.gold;
  return {
    white,
    home,
    second,
    value:
      home.miss === undefined
        ? home.mean
        : second.miss === undefined
          ? SECOND_WEIGHT * second.mean
          : 0,
    gold:
      gold === undefined
        ? 0
        : Math.max(
            readAt(sums, gold, runner.home).mean,
            SECOND_WEIGHT * readAt(sums, gold, runner.second).mean,
          ),
  };
}

const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
/** Highest `score` first; a tie goes by id. */
const best = (ws: readonly Worth[], score: (w: Worth) => number): Worth[] =>
  [...ws].sort((a, b) => score(b) - score(a) || order(a.white.id, b.white.id));

/** Her repertoire while the rule builds it. */
type Draft = {
  readonly runner: Runner;
  /** By white id, in id order. */
  readonly worths: ReadonlyMap<string, Worth>;
  kit: string[];
  readonly whites: string[];
  readonly reasons: Map<string, InReason | OutReason>;
};

function put(d: Draft, id: string, why: InReason): void {
  d.whites.push(id);
  d.reasons.set(id, why);
}

/** The first `n` of `ws` go in as `why`; the rest stay out as `left`, or `full` with the list. */
function putFirst(d: Draft, ws: readonly Worth[], n: number, why: InReason, left: OutReason): void {
  ws.forEach((w, i) => {
    if (i >= n) d.reasons.set(w.white.id, left);
    else if (d.whites.length >= MAX_WHITES) d.reasons.set(w.white.id, "full");
    else put(d, w.white.id, why);
  });
}

/** Rules 1 to 3: her kit, then the whites of her position and distances, then her plan B. */
function draftOf(runner: Runner, whites: readonly White[], sums: UniqueSums): Draft {
  const all = [...whites]
    .sort((a, b) => order(a.id, b.id))
    .map((white) => worthOf(runner, white, sums));
  const worths = new Map(all.map((w) => [w.white.id, w]));
  const d: Draft = { runner, worths, kit: [], whites: [], reasons: new Map() };
  const inside = () => d.whites.flatMap((id) => worths.get(id) ?? []);

  // rule 2: the approved kit that serves stays; the best other families with a gold fill it
  for (const id of runner.kit) {
    const w = worths.get(id);
    if (w && serves(w)) put(d, id, "kit");
  }
  const spare = all.filter(
    (w) => w.white.gold !== undefined && serves(w) && !d.whites.includes(w.white.id),
  );
  const own = (w: Worth) => hers(w) && servesHome(w);
  const strength = (w: Worth) => w.value + w.gold;
  const families = [
    ...best(spare.filter(own), strength),
    ...best(
      spare.filter((w) => !own(w)),
      strength,
    ),
  ];
  for (const w of families.slice(0, Math.max(0, KIT_SIZE - d.whites.length)))
    put(d, w.white.id, "kit-swap");
  d.kit = [...d.whites];

  // rule 3: what serves at home, the kit counted; then what serves only in her second position
  const rest = () => all.filter((w) => hers(w) && !d.whites.includes(w.white.id));
  putFirst(
    d,
    best(rest().filter(servesHome), (w) => w.value),
    MAX_OWN - inside().filter(hers).length,
    "own",
    "own-full",
  );
  const planB = (w: Worth) => !servesHome(w) && serves(w);
  const ofPosition = (w: Worth) => w.white.position !== undefined;
  putFirst(
    d,
    best(
      rest().filter((w) => planB(w) && ofPosition(w)),
      (w) => w.second.mean,
    ),
    MAX_SECOND - inside().filter((w) => planB(w) && ofPosition(w)).length,
    "second",
    "second-full",
  );

  for (const w of all) {
    if (d.reasons.has(w.white.id)) continue;
    // its miss at home, unless only her second position fires it
    const miss = w.home.fires > 0 ? w.home.miss : w.second.miss;
    if (!serves(w)) d.reasons.set(w.white.id, miss ?? "silent");
    else if (hers(w)) d.reasons.set(w.white.id, "second-only");
  }
  return d;
}

/**
 * Rule 4: the generics fill the lists of all of them at once, where each stands out the most over
 * its average, up to `MAX_WHITES` a list and `MAX_SHARED` lists a generic. A kit's generic counts.
 */
function fill(drafts: readonly Draft[], whites: readonly White[]): void {
  const generics = whites.filter((w) => w.position === undefined && w.distance === undefined);
  const uses = new Map<string, number>();
  const offers = generics.flatMap(({ id }) => {
    const reads = drafts.map((d) => ({ d, w: d.worths.get(id) }));
    const average =
      reads.reduce((q, { w }) => q + Math.max(0, w?.home.mean ?? 0), 0) / drafts.length;
    uses.set(id, drafts.filter((d) => d.whites.includes(id)).length);
    return reads.flatMap(({ d, w }) =>
      w && w.value > 0 && !d.whites.includes(id)
        ? [{ d, id, edge: w.value / Math.max(AVERAGE_FLOOR, average) }]
        : [],
    );
  });
  offers.sort(
    (a, b) => b.edge - a.edge || order(a.id, b.id) || order(a.d.runner.id, b.d.runner.id),
  );
  for (const { d, id } of offers) {
    const used = uses.get(id) ?? 0;
    if (d.whites.length >= MAX_WHITES) d.reasons.set(id, "full");
    else if (used >= MAX_SHARED) d.reasons.set(id, "cap");
    else {
      put(d, id, "fill");
      uses.set(id, used + 1);
    }
  }
}

/** Rule 5: a list under `MIN_WHITES` gets her approved kit back, whether it serves or not. */
function complete(d: Draft): void {
  if (d.whites.length >= MIN_WHITES || d.runner.kit.length === 0) return;
  // a white that had replaced one of the kit stays, as any other of the list
  for (const id of d.kit) {
    const w = d.worths.get(id);
    if (w && !d.runner.kit.includes(id)) d.reasons.set(id, hers(w) ? "own" : "fill");
  }
  for (const id of d.runner.kit) if (!d.whites.includes(id)) put(d, id, "minimum");
  d.kit = [...d.runner.kit];
}

/** Rule 6: the white she knows from the start. */
function knownOf(d: Draft): string[] {
  const { home, distances } = d.runner;
  const able = d.whites
    .flatMap((id) => d.worths.get(id) ?? [])
    .filter(
      ({ white, home: read }) =>
        read.miss === undefined &&
        white.price === KNOWN_PRICE &&
        (white.position === home ||
          (white.distance !== undefined && distances.includes(white.distance))),
    );
  const often = able.filter((w) => w.home.fires >= KNOWN_FIRES);
  const [first] =
    often.length > 0
      ? best(often, (w) => -Math.abs(w.home.mean - KNOWN_METRES))
      : best(able, (w) => w.home.fires);
  return first ? [first.white.id] : [];
}

/**
 * The repertoires of `runners` out of the whites of the workshop. `sums` holds each runner's sums
 * by position (`byPosition`), both difficulties and every goal added up. The averages and the cap
 * of rule 4 run over the runners given: the approved lists need the ten Falconess.
 */
export function chooseRepertoires(
  runners: readonly Runner[],
  whites: readonly White[],
  sums: Readonly<Record<string, UniqueSums>>,
): Record<string, Repertoire> {
  const drafts = runners.map((r) => draftOf(r, whites, sums[r.id] ?? {}));
  fill(drafts, whites);
  return Object.fromEntries(
    drafts.map((d) => {
      complete(d);
      return [
        d.runner.id,
        {
          knows: knownOf(d),
          kit: d.kit,
          whites: d.whites,
          reasons: Object.fromEntries([...d.reasons].sort(([a], [b]) => order(a, b))),
        },
      ];
    }),
  );
}
