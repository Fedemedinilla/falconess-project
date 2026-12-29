import { Rng } from "@falconess/rng";
import type {
  Aptitude,
  BlackBox,
  Distance,
  DistanceAptitudes,
  Falconess,
  Position,
  RunInput,
  SeasonState,
  TrainingKind,
} from "@falconess/schema";
import { DEFAULT_POSITION, DISTANCES } from "@falconess/schema";
import { resolveFrameBuild } from "../frame-build.js";
import { flightOf } from "../race/flight.js";
import { widePm } from "../race/wide.js";
import type { Ruleset } from "../rulesets/index.js";
import { aptitudeRank, upgradeAptitude } from "../stats.js";
import { type Draft, logInspiration, note, rngForInput, type SimContext } from "./context.js";
import { checkCompanions } from "./crew-sync.js";
import { statCap } from "./difficulty.js";
import { hangarManufacturers, rollCrewPresence } from "./hangar.js";
import { statConstants } from "./lean.js";
import { optionalRacesOf } from "./optional.js";
import { kitWhitesOf, openInherited, startingRepertoire } from "./repertoire.js";
import { rivalHintOf } from "./rival-hint.js";
import { goldFor, kitOf, raiseHint, rollQuirks, uniqueSkillsOf } from "./workshop.js";

type StartInput = Extract<RunInput, { kind: "start" }>;

const TRAINING_KINDS: readonly TrainingKind[] = [
  "train:agility",
  "train:stamina",
  "train:technique",
  "train:risk-flight",
  "train:simulator",
];

/** Apply up to two parents' factors (BRIEF §8). Resolved once, at turn 0, with stream `training`. */
function applyInheritance(ctx: SimContext, d: Draft, parents: readonly BlackBox[], rng: Rng): void {
  const S = ctx.ruleset.season;
  const perStar = statConstants(ctx, d).statInheritPerStar;
  parents.forEach((p, parent) => {
    const { stat, stars } = p.factors.stat;
    const before = d.stats[stat];
    d.stats[stat] = Math.min(statCap(ctx.ruleset, d), before + stars * perStar);
    const apt = p.factors.aptitude;
    const chance = S.aptitudeInheritChance[apt.stars - 1] ?? 300;
    const from = d.positionAptitude[apt.key] as Aptitude;
    if (rng.chancePermille("training", chance)) d.positionAptitude[apt.key] = upgradeAptitude(from);
    // ADR-0013 (v3): what each box gave, for the game's inheritance card
    if (S.inheritance !== undefined)
      logInspiration(d, {
        parent,
        stars,
        inspired: true,
        stat,
        gain: d.stats[stat] - before,
        ...liftedLetter(d, apt.key, from),
      });
  });
}

/** For the log: her letter at `position` when it is no longer `from`. */
function liftedLetter(d: Draft, position: Position, from: Aptitude) {
  const to = d.positionAptitude[position] as Aptitude;
  return to === from ? {} : { letter: { position, from, to } };
}

/**
 * ADR-0020: what the boxes' grandparents and skills give at the start. Each grandparent adds
 * `ancestorPm` ‰ of a parent's stat gain and lifts her position letter with that share of a
 * parent's chance, drawn from its own `Rng(`${seed}/ancestors`)` so no draw of the season moves;
 * every skill or unique skill in a parent's box knocks `skillDiscountPmPerStar` ‰ per star off its
 * price (a grandparent's, `ancestorPm` ‰ of that), up to `skillDiscountMaxPm`. With
 * `logAncestors` (v5) the entry records each one after the parents, as an inspiration week does.
 */
function applyAncestors(ctx: SimContext, d: Draft, parents: readonly BlackBox[]): void {
  const S = ctx.ruleset.season;
  const luck = S.inheritance?.luck;
  if (luck === undefined || parents.length === 0) return;
  const perStar = statConstants(ctx, d).statInheritPerStar;
  const rng = new Rng(`${d.seed}/ancestors`);
  const hints: Record<string, number> = {};
  const hint = (factors: BlackBox["factors"], pm: number) => {
    factors.skills.forEach((id, i) => {
      const stars = factors.skillStars?.[i] ?? 1;
      hints[id] = (hints[id] ?? 0) + Math.floor((stars * luck.skillDiscountPmPerStar * pm) / 1000);
    });
    const u = factors.unique;
    if (u !== undefined)
      hints[u.skill] =
        (hints[u.skill] ?? 0) + Math.floor((u.stars * luck.skillDiscountPmPerStar * pm) / 1000);
  };
  let parent = parents.length;
  for (const p of parents) {
    hint(p.factors, 1000);
    for (const a of p.ancestors ?? []) {
      hint(a.factors, luck.ancestorPm);
      const { stat, stars } = a.factors.stat;
      const before = d.stats[stat];
      d.stats[stat] = Math.min(
        statCap(ctx.ruleset, d),
        before + Math.floor((stars * perStar * luck.ancestorPm) / 1000),
      );
      const apt = a.factors.aptitude;
      const chance = Math.floor(
        ((S.aptitudeInheritChance[apt.stars - 1] ?? 300) * luck.ancestorPm) / 1000,
      );
      const from = d.positionAptitude[apt.key] as Aptitude;
      if (rng.chancePermille("training", chance))
        d.positionAptitude[apt.key] = upgradeAptitude(from);
      if (S.logAncestors)
        logInspiration(d, {
          parent,
          stars,
          inspired: true,
          stat,
          gain: d.stats[stat] - before,
          ...liftedLetter(d, apt.key, from),
        });
      parent += 1;
    }
  }
  const out: Record<string, number> = {};
  for (const [id, pm] of Object.entries(hints))
    if (pm > 0) out[id] = Math.min(luck.skillDiscountMaxPm, pm);
  if (Object.keys(out).length > 0) d.skillHints = out;
}

/**
 * ADR-0028 §8 (F-8): her kit's whites and their golds start with `kitHintPm` ‰ on top of the
 * boxes' hints, up to their cap. No draw; off (0) the state is the one of before.
 */
function applyKitHints(ctx: SimContext, d: Draft): void {
  const pm = kitOf(ctx).kitHintPm;
  if (pm <= 0) return;
  for (const white of kitWhitesOf(ctx, d)) {
    raiseHint(ctx, d, white, pm, "add");
    const gold = goldFor(ctx, white);
    if (gold !== undefined) raiseHint(ctx, d, gold, pm, "add");
  }
}

/** A distance a black box can lift: up to B, never to a specialist's A (owner 2026-11-09). */
const BOX_DISTANCE_CAP: Aptitude = "B";

/**
 * v3 (owner 2026-11-09): her letters per distance for a season, before it starts and with
 * no draw, so the pre-season screen can show them. Birth letters, then the first parent (input
 * order) whose box names a distance she has below B lifts that one letter one step (C → B, D → C):
 * at most one letter per season, never above B, so a box never turns a C into a specialist's A
 * and a B stays B. Undefined with the distance letters off (v1, v2, the flag off) or when the
 * Falconess has no letters.
 */
export function seasonDistanceAptitudes(
  ruleset: Ruleset,
  falconess: Falconess,
  parents: readonly BlackBox[],
): { letters: DistanceAptitudes; boost?: Distance } | undefined {
  const F = flightOf(ruleset);
  if (F === null || !F.distanceLetters || falconess.distanceAptitude === undefined)
    return undefined;
  const letters: DistanceAptitudes = { ...falconess.distanceAptitude };
  for (const p of parents) {
    const key = p.factors.distance?.key;
    if (key === undefined) continue;
    const cur = letters[key];
    if (aptitudeRank(cur) >= aptitudeRank(BOX_DISTANCE_CAP)) continue;
    letters[key] = upgradeAptitude(cur);
    return { letters, boost: key };
  }
  return { letters };
}

/** Her best birth distance letter (ties in `DISTANCES` order): the factor her black box passes on. */
export function boxDistanceFactor(
  falconess: Falconess,
): { key: Distance; letter: Aptitude } | undefined {
  const d = falconess.distanceAptitude;
  if (d === undefined) return undefined;
  let best: Distance | undefined;
  for (const k of DISTANCES)
    if (best === undefined || aptitudeRank(d[k]) > aptitudeRank(d[best])) best = k;
  return best === undefined ? undefined : { key: best, letter: d[best] };
}

/**
 * Build the turn-1 state from the `start` input. She starts on the first hangar wings whose
 * default position is her preferred one (ADR-0008; the first wings if none). Boneyard frames get
 * their quirks rolled here (stream `quirks`), durability starts full, and the first crew presence
 * is rolled so the player sees who is around before choosing.
 */
export function startSeason(ctx: SimContext, seed: string, input: StartInput): SeasonState {
  const falconess = ctx.content.getFalconess(input.falconessId);
  for (const f of input.hangar) ctx.content.getFrame(f);
  if (new Set(input.hangar).size !== input.hangar.length)
    throw new Error("hangar has duplicate frames");

  if (input.difficulty === "exigente" && ctx.ruleset.season.statCapByDifficulty === undefined)
    throw new Error(`ruleset ${ctx.ruleset.version} has no Exigente difficulty`);
  // ADR-0042: throws on a mark with none to read, or with a skill the ruleset retired
  const repertoire = startingRepertoire(ctx, input);
  if (repertoire === undefined && input.bondByPosition === true)
    throw new Error("bondByPosition needs the season's repertoire (ADR-0043)");
  statConstants(ctx, input); // ADR-0046: throws on a mark with no leaner stats to read
  optionalRacesOf(ctx, input); // ADR-0045: throws on a mark with no races to offer
  rivalHintOf(ctx, input); // ADR-0053: throws on a mark with no races to learn from
  if (input.wideRepertoire === true) widePm(ctx.ruleset, 0); // ADR-0054: throws where the ruleset has none
  checkCompanions(ctx, input, hangarManufacturers(ctx, input));
  const rng = rngForInput(seed, 0);
  const preferred = input.hangar.find(
    (f) => DEFAULT_POSITION[ctx.content.getFrame(f).style] === falconess.preferredPosition,
  );
  const equipped = preferred ?? input.hangar[0];
  if (!equipped) throw new Error("hangar is empty");

  // ADR-0028 (v5): a workshop that only teaches skills rolls no quirks (v1-v4 draw as before)
  const frameQuirks: Record<string, string[]> = {};
  if (ctx.ruleset.workshop?.skillsOnly !== true)
    for (const f of input.hangar) {
      const slots = ctx.content.getFrame(f).quirkSlots;
      if (slots > 0) frameQuirks[f] = rollQuirks(ctx, rng, slots);
    }
  const frameDurability: Record<string, number> = {};
  for (const f of input.hangar)
    frameDurability[f] = resolveFrameBuild(ctx.content, f, [], frameQuirks[f] ?? []).durabilityMax;

  const facilityUses = Object.fromEntries(TRAINING_KINDS.map((k) => [k, 0])) as Record<
    TrainingKind,
    number
  >;

  const d: Draft = {
    rulesetVersion: ctx.ruleset.version,
    seed,
    inputsApplied: 1,
    status: "active",
    turn: 1,
    falconessId: falconess.id,
    ...(input.difficulty === undefined ? {} : { difficulty: input.difficulty }),
    ...(repertoire === undefined ? {} : { repertoire: true as const }),
    ...(input.bondByPosition === undefined ? {} : { bondByPosition: true as const }),
    ...(input.optionalRaces === undefined ? {} : { optionalRaces: true as const }),
    ...(input.leanStats === undefined ? {} : { leanStats: true as const }),
    ...(input.companions === undefined ? {} : { companions: [...input.companions] }),
    ...(input.shortEvents === undefined ? {} : { shortEvents: true as const }),
    ...(input.rivalHints === undefined ? {} : { rivalHints: true as const }),
    ...(input.wideRepertoire === undefined ? {} : { wideRepertoire: true as const }),
    stats: { ...falconess.baseStats },
    positionAptitude: { ...falconess.positionAptitude },
    mood: 0,
    fatigue: 0,
    injuryTurns: 0,
    skillPoints: 0,
    learnedSkills: [
      ...uniqueSkillsOf(ctx, falconess),
      ...(repertoire === undefined ? [] : [repertoire.knows]),
    ],
    bond: {},
    hangar: [...input.hangar],
    equippedFrame: equipped,
    installedParts: [],
    frameQuirks,
    frameDurability,
    rerollsThisSeason: 0,
    wallet: { feathers: 0, scrap: 0 },
    facilityUses,
    crewPresence: {},
    eventHistory: {},
    raceResults: [],
    log: [],
  };
  applyInheritance(ctx, d, input.parents, rng);
  // ADR-0013: the parents come back at the inspiration weeks (no draw here); ADR-0020: their own
  // parents after them, worth half
  if (ctx.ruleset.season.inheritance !== undefined && input.parents.length > 0)
    d.inheritance = [
      ...input.parents.map((p) => ({ ...p.factors.stat })),
      ...(ctx.ruleset.season.inheritance.luck === undefined
        ? []
        : input.parents.flatMap((p) =>
            (p.ancestors ?? []).map((a) => ({ ...a.factors.stat, ancestor: true as const })),
          )),
    ];
  applyAncestors(ctx, d, input.parents);
  openInherited(ctx, d);
  applyKitHints(ctx, d);
  // v3: the distance letters (no draw: the training stream above is untouched)
  const dist = seasonDistanceAptitudes(ctx.ruleset, falconess, input.parents);
  if (dist !== undefined) {
    d.distanceAptitude = dist.letters;
    if (dist.boost !== undefined) d.distanceBoost = dist.boost;
  }
  rollCrewPresence(ctx, d, rng);
  note(d, "log.season.start");
  return d;
}
