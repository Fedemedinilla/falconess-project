/**
 * Draft rulesets the guardrails can measure before an ADR adopts them (`pnpm balance:barandas --
 * --draft <name>`): v3 with knobs that live outside the protected `rulesets/`. A job names one as
 * `v3+<name>`; the draft keeps version "v3", so seasons and content read v3's.
 * docs/design/stats-con-verbo.md.
 */
import {
  getRuleset,
  type Ruleset,
  type SeasonKnobs,
  type TechniqueKnobs,
  withSeasonKnobs,
  withTechnique,
} from "@falconess/sim";

export type Draft = {
  /** Another draft this one starts from. */
  readonly base?: string;
  readonly technique?: Partial<TechniqueKnobs>;
  readonly race?: Partial<Ruleset["race"]>;
  readonly season?: Partial<Ruleset["season"]>;
  readonly trainingSecondary?: Partial<Ruleset["trainingSecondary"]>;
  readonly seasonKnobs?: Partial<SeasonKnobs>;
  /** The attentive player's Technique and Courage shares (policy.ts `attentiveShares`). */
  readonly attentive?: { readonly technique?: number; readonly courage?: number };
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
  // round 1 of «la Técnica ejecuta»
  "tec-t1": TEC_T1,
  // the attentive player's Technique share on tec-t1 (v3: 550 ‰ of her Agility)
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
  if (depth > 4) throw new Error(`draft ${name}: base chain too long`);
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
  const attentive = { ...("attentive" in R ? attOf(R) : {}), ...d.attentive };
  if (Object.keys(attentive).length === 0) return out;
  const withAttentive = { ...out, attentive };
  return withAttentive;
}

const techOf = (R: Ruleset): Partial<TechniqueKnobs> =>
  "technique" in R && typeof R.technique === "object" && R.technique !== null
    ? { ...R.technique }
    : {};
const attOf = (R: Ruleset): Record<string, number> =>
  "attentive" in R && typeof R.attentive === "object" && R.attentive !== null
    ? { ...R.attentive }
    : {};
