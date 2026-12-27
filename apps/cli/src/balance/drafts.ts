/**
 * Draft rulesets the guardrails can measure before an ADR adopts them (`pnpm balance:barandas --
 * --draft <name>`): v3 with knobs that live outside the protected `rulesets/`. A job names one as
 * `v3+<name>`; the draft keeps version "v3", so seasons and content read v3's.
 * docs/design/stats-con-verbo.md.
 */
import type { ContentIndex, Course, SeasonGoal } from "@falconess/schema";
import {
  type FlightConstants,
  getRuleset,
  LETTERS_UMA,
  type LetterKnobs,
  lettersOf,
  type Ruleset,
  type SeasonKnobs,
  type TechniqueKnobs,
  withLetters,
  withSeasonKnobs,
  withTechnique,
} from "@falconess/sim";
import { courseOf } from "./field.js";

export type Draft = {
  /** Another draft this one starts from. */
  readonly base?: string;
  readonly technique?: Partial<TechniqueKnobs>;
  readonly race?: Partial<Ruleset["race"]>;
  readonly season?: Partial<Ruleset["season"]>;
  readonly trainingSecondary?: Partial<Ruleset["trainingSecondary"]>;
  readonly seasonKnobs?: Partial<SeasonKnobs>;
  /** Distance letters like Umamusume (packages/sim/src/race/letters.ts). */
  readonly letters?: LetterKnobs;
  /** v3 flight constants the draft overrides (a ruleset without flight keeps none). */
  readonly flight?: Partial<FlightConstants>;
  /**
   * Goal patches per Falconess and turn (ADR-0014: a Falconess's own goals are her lever), applied
   * to the season content of the draft's jobs only (`draftContent`): the v3 calendar is untouched.
   */
  readonly goals?: Readonly<Record<string, GoalPatches>>;
  /** The attentive player's Technique and Courage shares (policy.ts `attentiveShares`). */
  readonly attentive?: { readonly technique?: number; readonly courage?: number };
  /**
   * ADR-0032: the draft's own version of some tracks, by id (a track the ruleset already races),
   * for its race jobs (`courseFor`) and its seasons (`draftContent`): the content is untouched.
   */
  readonly courses?: Readonly<Record<string, Course>>;
  /** v5 position knobs the draft overrides (ADR-0029; a ruleset without positions keeps none). */
  readonly positions?: Partial<NonNullable<Ruleset["positions"]>>;
  /** Its seasons (B4, E1) start with the new numbers (`new-numbers.ts`); its races are the same. */
  readonly newNumbers?: true;
};

export type GoalPatches = {
  readonly normal?: Readonly<Record<number, Partial<SeasonGoal>>>;
  readonly exigente?: Readonly<Record<number, Partial<SeasonGoal>>>;
  /**
   * ‰ on the field of every goal of the list (`fieldPm`, 1000 when absent, and `leanFieldPm`), after the turn
   * patches, kept in the schema's [500, 1500]; several drafts in a chain multiply.
   */
  readonly normalFieldScalePm?: number;
  readonly exigenteFieldScalePm?: number;
};

const TEC_T1: Draft = {
  technique: { curvesTechPm: 300, dashTechPm: 250 },
  race: { landBasePm: 830, landTechPm: 200 },
};

/** The training pairs of Umamusume on our stats (Speed = Agility, Power = Technique, Guts = Courage, Wit = Intelligence). */
const MIRROR_PAIRS: Draft["trainingSecondary"] = {
  "train:agility": "technique",
  "train:stamina": "courage",
  "train:technique": "stamina",
  "train:simulator": "agility",
};

/** The courage training as an ordinary one: no fixed failure, the usual vigor cost. */
const PLAIN_RISK: Draft["season"] = {
  riskFlightFail: 0,
  fatigueCost: { ...getRuleset("v3").season.fatigueCost, "train:risk-flight": 20 },
};

export const DRAFTS: Readonly<Record<string, Draft>> = {
  // F-10 paso 3a (ADR-0029 §P6): the v5 positions before s3, to measure the change on the same engine
  "v5-antes-s3": {
    positions: {
      pacePm: [
        [1000, 985, 975],
        [985, 995, 990],
        [965, 1000, 1000],
        [950, 1000, 1005],
      ],
      hold: { cruisePm: 935, depthPm: 140, hpPm: 600, windowLoPm: [0, 142, 428, 714] },
    },
  },
  // round 1 of «la Técnica ejecuta»
  "tec-t1": TEC_T1,
  // the attentive player's Technique share on tec-t1 (v3: 550 ‰ of her Agility), below and around it
  "tec-t1-a400": { base: "tec-t1", attentive: { technique: 400 } },
  "tec-t1-a475": { base: "tec-t1", attentive: { technique: 475 } },
  "tec-t1-a625": { base: "tec-t1", attentive: { technique: 625 } },
  "tec-t1-a700": { base: "tec-t1", attentive: { technique: 700 } },
  "tec-t1-a850": { base: "tec-t1", attentive: { technique: 850 } },
  "tec-t1-a1000": { base: "tec-t1", attentive: { technique: 1000 } },
  // training pairs (stats-con-verbo.md §5), on tec-t1 (the attentive share stays at 550: more Technique lost seasons, §4.5)
  "tp-minimo": {
    base: "tec-t1",
    season: {
      ...PLAIN_RISK,
      fatigueCost: { ...getRuleset("v3").season.fatigueCost, "train:risk-flight": 25 },
    },
  },
  "tp-espejo": {
    base: "tec-t1",
    trainingSecondary: MIRROR_PAIRS,
    season: { ...PLAIN_RISK, riskFlightCourage: 1000, riskFlightAgility: 200 },
    seasonKnobs: { tertiary: { "train:risk-flight": { technique: 200 } } },
  },
  "tp-rueda": {
    base: "tec-t1",
    trainingSecondary: {
      "train:agility": "technique",
      "train:technique": "intelligence",
      "train:simulator": "courage",
      "train:stamina": "agility",
    },
    season: { ...PLAIN_RISK, riskFlightCourage: 1000, riskFlightAgility: 0 },
    seasonKnobs: { tertiary: { "train:risk-flight": { stamina: 200 } } },
  },
  "tp-premio": {
    base: "tec-t1",
    trainingSecondary: MIRROR_PAIRS,
    season: {
      riskFlightFail: 60,
      fatigueCost: { ...getRuleset("v3").season.fatigueCost, "train:risk-flight": 25 },
      riskFlightCourage: 1400,
      riskFlightAgility: 300,
    },
    seasonKnobs: { tertiary: { "train:risk-flight": { technique: 300 } } },
  },
  "tp-garra": {
    base: "tec-t1",
    trainingSecondary: MIRROR_PAIRS,
    season: { ...PLAIN_RISK, riskFlightCourage: 1000, riskFlightAgility: 200 },
    seasonKnobs: { gritPm: 500, tertiary: { "train:risk-flight": { technique: 200 } } },
  },
  // tp-premio with each Falconess's own goals (ADR-0014): Caracara's long goals a little easier,
  // Peregrina's Exigente final (her Nemesis) a little harder
  "tp-premio-g1": {
    base: "tp-premio",
    goals: {
      caracara: { normal: { 36: { fieldPm: 950 }, 46: { fieldPm: 950 } } },
      peregrina: { exigente: { 48: { mirrorRival: { floorPm: 1000, excessPm: 900 } } } },
    },
  },
  "tp-premio-g2": {
    base: "tp-premio",
    goals: {
      caracara: {
        normal: {
          24: { fieldPm: 950 },
          36: { fieldPm: 950 },
          46: { fieldPm: 950, mirrorRival: { floorPm: 950, excessPm: 300 } },
        },
      },
      peregrina: { exigente: { 48: { mirrorRival: { floorPm: 1000, excessPm: 1000 } } } },
    },
  },
  "tp-premio-g3": {
    base: "tp-premio",
    goals: {
      caracara: {
        normal: { 24: { fieldPm: 900 }, 36: { fieldPm: 900 }, 46: { fieldPm: 900 } },
      },
      peregrina: {
        exigente: {
          40: { fieldPm: 900 },
          48: { mirrorRival: { floorPm: 1050, excessPm: 900 } },
        },
      },
    },
  },
  // distance letters like Umamusume (stats-con-verbo.md §5.3): the letter scales the agility of
  // the final third; v3's flight letters (distancePm) off, so only this rule reads the letter
  "uma-letras": {
    base: "tp-premio-g2",
    letters: LETTERS_UMA,
    flight: { distancePm: [0, 0, 0, 0, 0, 0, 0, 0] },
  },
  // option 2: the final third only, but a letter costs what it costs in Umamusume over the whole
  // race (C ≈ −21 % of agility against B): the gap to B × 3; D..G go on falling (owner's call)
  "uma-letras-x3": {
    base: "tp-premio-g2",
    letters: { finalAgiPm: [2000, 1700, 1000, 370, 150, 50, 10, 0] },
    flight: { distancePm: [0, 0, 0, 0, 0, 0, 0, 0] },
  },
  // option 2's goals (stats-con-verbo.md §5.5): every Falconess's field × k, Normal and the
  // Exigente of Cernícala and Caracara (Peregrina's Exigente final is her Nemesis: it stays)
  ...Object.fromEntries(
    [1050, 1100, 1150].map((k): [string, Draft] => [
      `ux3-k${k}`,
      {
        base: "uma-letras-x3",
        goals: {
          peregrina: { normalFieldScalePm: k },
          cernicala: { normalFieldScalePm: k, exigenteFieldScalePm: k },
          caracara: { normalFieldScalePm: k, exigenteFieldScalePm: k },
        },
      },
    ]),
  ),
  // the chosen goals of option 2: each Falconess and mode at the grid point nearest the target
  // (Normal ≈ 80 % ≥ B, Exigente in the middle of 55-85); Peregrina's Exigente stays
  "ux3-metas": {
    base: "uma-letras-x3",
    goals: {
      peregrina: { normalFieldScalePm: 1050 },
      cernicala: { normalFieldScalePm: 1050, exigenteFieldScalePm: 1100 },
      caracara: { normalFieldScalePm: 1050, exigenteFieldScalePm: 1050 },
    },
  },
  // F-2 (gacha-4, ADR-0014): the own goals of Alcotana and Eleonora on v4, Normal ≈ 80 % ≥ B and
  // Exigente in the middle of 55-85, like the three of B4. Alcotana runs the Mile, her A (Steps at
  // weeks 10 and 30, the final on the Overlook) with Peregrina's v4 field (×1.05); Eleonora's
  // Normal field ×0.94 and her Exigente final with a main Falconess's Nemesis (Caracara's), not the
  // SR one (100 % of the excess, ADR-0026 removed the SR). calendars/v4.json holds this chain.
  "v4-metas-ae": {
    base: "ux3-metas",
    goals: {
      alcotana: {
        normalFieldScalePm: 1050,
        normal: {
          10: { courseId: "steps" },
          30: { courseId: "steps" },
          48: { courseId: "overlook" },
        },
        exigente: {
          10: { courseId: "steps" },
          30: { courseId: "steps" },
          48: { courseId: "overlook" },
        },
      },
      eleonora: { normalFieldScalePm: 940, exigente: { 48: { mirrorRival: true } } },
    },
  },
  // the leaner stats and the two companions (ADR-0046, ADR-0047), as the game will start with them
  "numeros-nuevos": { newNumbers: true },
};

/** The ruleset of a job: "v1", "v2", "v3" or a draft "v3+<name>". */
export function balanceRuleset(rs: string): Ruleset {
  const [base, name] = rs.split("+");
  const R = getRuleset(base ?? rs);
  return name === undefined ? R : draftRuleset(R, name, 0);
}

function draftRuleset(R0: Ruleset, name: string, depth: number): Ruleset {
  const d = DRAFTS[name];
  if (d === undefined) throw new Error(`unknown draft ${name} (${Object.keys(DRAFTS).join(", ")})`);
  if (depth > 6) throw new Error(`draft ${name}: base chain too long`);
  const R = d.base === undefined ? R0 : draftRuleset(R0, d.base, depth + 1);
  let out: Ruleset = {
    ...R,
    race: { ...R.race, ...d.race },
    season: { ...R.season, ...d.season },
    trainingSecondary: { ...R.trainingSecondary, ...d.trainingSecondary },
  };
  if (d.technique !== undefined || "technique" in R)
    out = withTechnique(out, { ...("technique" in R ? techOf(R) : {}), ...d.technique }, R.version);
  if (d.seasonKnobs !== undefined) out = withSeasonKnobs(out, d.seasonKnobs);
  if (d.flight !== undefined && out.flight !== undefined)
    out = { ...out, flight: { ...out.flight, ...d.flight } };
  if (d.positions !== undefined && out.positions !== undefined)
    out = { ...out, positions: { ...out.positions, ...d.positions } };
  if (d.letters !== undefined || "letters" in R) out = withLetters(out, d.letters ?? lettersOfR(R));
  const attentive = { ...("attentive" in R ? attOf(R) : {}), ...d.attentive };
  if (Object.keys(attentive).length === 0) return out;
  const withAttentive = { ...out, attentive };
  return withAttentive;
}

const lettersOfR = (R: Ruleset): LetterKnobs => {
  const K = lettersOf(R);
  if (K === null) throw new Error("no letters");
  return K;
};
const techOf = (R: Ruleset): Partial<TechniqueKnobs> =>
  "technique" in R && typeof R.technique === "object" && R.technique !== null
    ? { ...R.technique }
    : {};
const attOf = (R: Ruleset): Record<string, number> =>
  "attentive" in R && typeof R.attentive === "object" && R.attentive !== null
    ? { ...R.attentive }
    : {};

/** The drafts of a job's chain, its bases' first. */
function draftChain(rs: string, drafts: Readonly<Record<string, Draft>>): Draft[] {
  const name = rs.split("+")[1];
  const chain: Draft[] = [];
  for (let n = name, i = 0; n !== undefined && i < 8; i++) {
    const d = drafts[n];
    if (d === undefined) throw new Error(`unknown draft ${n}`);
    chain.unshift(d);
    n = d.base;
  }
  return chain;
}

/** The goal patches of a job's draft, its bases' first (a later draft wins on the same goal). */
function draftGoals(
  rs: string,
  drafts: Readonly<Record<string, Draft>>,
): Record<string, GoalPatches[]> {
  const out: Record<string, GoalPatches[]> = {};
  for (const d of draftChain(rs, drafts))
    for (const [f, p] of Object.entries(d.goals ?? {})) out[f] = [...(out[f] ?? []), p];
  return out;
}

/** Whether the seasons of a job start with the new numbers: a draft of its chain says so. */
export function draftNewNumbers(rs: string): boolean {
  return draftChain(rs, DRAFTS).some((d) => d.newNumbers === true);
}

/** The own tracks of a job's draft (ADR-0032), a later draft winning; each must be a known track. */
function draftCourses(rs: string, drafts: Readonly<Record<string, Draft>>): Map<string, Course> {
  const out = new Map<string, Course>();
  for (const d of draftChain(rs, drafts))
    for (const [id, c] of Object.entries(d.courses ?? {})) {
      courseOf(id, rs.split("+")[0]); // throws on a track the ruleset does not race
      out.set(id, c);
    }
  return out;
}

/**
 * The track a race job of `rs` runs on (ADR-0032): its draft's version, else the ruleset's own
 * (its calendar's), else the shared one.
 */
export function courseFor(
  rs: string,
  id: string,
  drafts: Readonly<Record<string, Draft>> = DRAFTS,
): Course {
  return draftCourses(rs, drafts).get(id) ?? courseOf(id, rs.split("+")[0]);
}

function patchGoals(
  goals: readonly SeasonGoal[],
  patches: readonly (Readonly<Record<number, Partial<SeasonGoal>>> | undefined)[],
  scales: readonly (number | undefined)[],
): SeasonGoal[] {
  return goals.map((g) => {
    let out = g;
    for (const p of patches) {
      const patch = p?.[g.turn];
      if (patch !== undefined) out = { ...out, ...patch };
    }
    for (const k of scales)
      if (k !== undefined) {
        const scaled = (pm: number) => Math.min(1500, Math.max(500, Math.round((pm * k) / 1000)));
        out = {
          ...out,
          fieldPm: scaled(out.fieldPm ?? 1000),
          // ADR-0048: a season with the leaner stats reads this one instead
          ...(out.leanFieldPm === undefined ? {} : { leanFieldPm: scaled(out.leanFieldPm) }),
        };
      }
    return out;
  });
}

/**
 * The season content a job of `rs` plays: `content` itself, or with the draft's own tracks
 * (ADR-0032) and its goal patches on `getFalconess` (a patch names an existing goal by its turn;
 * one for a missing turn throws).
 */
export function draftContent(
  rs: string,
  content0: ContentIndex,
  drafts: Readonly<Record<string, Draft>> = DRAFTS,
): ContentIndex {
  const own = draftCourses(rs, drafts);
  const content = own.size === 0 ? content0 : withCourses(content0, own);
  const goals = draftGoals(rs, drafts);
  if (Object.keys(goals).length === 0) return content;
  for (const [f, ps] of Object.entries(goals)) {
    const F = content.getFalconess(f);
    for (const p of ps)
      for (const [list, turns] of [
        [F.seasonGoals, p.normal],
        [F.exigenteGoals ?? [], p.exigente],
      ] as const)
        for (const t of Object.keys(turns ?? {}))
          if (!list.some((g) => g.turn === Number(t)))
            throw new Error(`draft ${rs}: ${f} has no goal at turn ${t}`);
  }
  return {
    ...content,
    getFalconess: (id: string) => {
      const F = content.getFalconess(id);
      const ps = goals[id];
      if (ps === undefined) return F;
      return {
        ...F,
        seasonGoals: patchGoals(
          F.seasonGoals,
          ps.map((p) => p.normal),
          ps.map((p) => p.normalFieldScalePm),
        ),
        ...(F.exigenteGoals === undefined
          ? {}
          : {
              exigenteGoals: patchGoals(
                F.exigenteGoals,
                ps.map((p) => p.exigente),
                ps.map((p) => p.exigenteFieldScalePm),
              ),
            }),
      };
    },
  };
}

/** `content` with some tracks replaced (ADR-0032). */
function withCourses(content: ContentIndex, own: ReadonlyMap<string, Course>): ContentIndex {
  const courses = new Map(content.courses);
  for (const [id, c] of own) courses.set(id, c);
  return {
    ...content,
    courses,
    getCourse: (id: string) => own.get(id) ?? content.getCourse(id),
  };
}
