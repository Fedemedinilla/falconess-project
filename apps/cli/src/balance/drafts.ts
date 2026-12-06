/**
 * Draft rulesets the guardrails can measure before an ADR adopts them (`pnpm balance:barandas --
 * --draft <name>`): v3 with knobs that live outside the protected `rulesets/`. A job names one as
 * `v3+<name>`; the draft keeps version "v3", so seasons and content read v3's.
 */
import { getRuleset, type Ruleset, type TechniqueKnobs, withTechnique } from "@falconess/sim";

type Draft = {
  technique: Partial<TechniqueKnobs>;
  race: { landBasePm?: number; landTechPm?: number };
};

/** «La Técnica ejecuta» (docs/design/stats-con-verbo.md): candidates of its round 1. */
export const DRAFTS: Readonly<Record<string, Draft>> = {
  "tec-t1": {
    technique: { curvesTechPm: 300, dashTechPm: 250 },
    race: { landBasePm: 830, landTechPm: 200 },
  },
};

/** The ruleset of a job: "v1", "v2", "v3" or a draft "v3+<name>". */
export function balanceRuleset(rs: string): Ruleset {
  const [base, name] = rs.split("+");
  const R = getRuleset(base ?? rs);
  if (name === undefined) return R;
  const d = DRAFTS[name];
  if (d === undefined) throw new Error(`unknown draft ${name} (${Object.keys(DRAFTS).join(", ")})`);
  return withTechnique({ ...R, race: { ...R.race, ...d.race } }, d.technique, R.version);
}
