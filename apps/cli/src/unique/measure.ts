/**
 * What an active skill is worth in a v3 race, measured paired (docs/design/medida-unica-heredada.md):
 * the same race of the barandas' equal field (ADR-0010, `balance/field.ts`), run once with no skill
 * and once with the skill on one runner, the subject; her finish time gives the metres the skill was
 * worth, her win share the points. Every unique (ADR-0020 §4) is measured next to its inherited
 * version (60 % of the effect) and the generic actives (the SR `last-gasp` and the R ones), so «what
 * a farmed unique is worth» reads against what the workshop sells. Pure: a job's sums depend only on
 * its JSON, and a skill that never fires leaves the race identical (its draws are pre-drawn), so
 * `stray` must stay 0.
 */
import type { RaceEntry, RaceSkill, Skill } from "@falconess/schema";
import {
  CURRENT_RULESET,
  flightOf,
  freezeSkill,
  getRuleset,
  skillAvailable,
  skillsForRace,
} from "@falconess/sim";

/** The ruleset the uniques are measured on: the one new seasons play (v4 once ADR-0027 moves it). */
export const UNIQUE_RULESET = CURRENT_RULESET.version;

import {
  content,
  courseLengthM,
  courseOf,
  entriesOf,
  equalRoles,
  POS,
  race,
  WINGS,
  winShares,
} from "../balance/field.js";

/** One shard of races of one cell (seed base, track, stat level), every skill of `ids` on it. */
export type UniqueJob = {
  readonly base: string;
  readonly track: string;
  readonly level: number;
  readonly k0: number;
  readonly k1: number;
  readonly ids: readonly string[];
  /**
   * The ruleset raced; absent = `UNIQUE_RULESET`. On one with skill conditions (v5, ADR-0028 §7)
   * the subject enters each skill as a race would (`skillsForRace`): it stays out where her
   * position or the course's distance does not match, and lasts × course length / 2000 m.
   */
  readonly ruleset?: string;
};

/** Sums by key, merged by addition over the shards of a cell: see `runUniqueJob` for the keys. */
export type UniqueSums = Record<string, number>;

/** A measured skill; an inherited version names the unique it comes from. */
export type Variant = {
  readonly id: string;
  readonly kind: "unique" | "inherited" | "generic";
  readonly of?: string;
  readonly owner?: string;
};

const byId = (a: Skill, b: Skill) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * The skills measured, in report order: each unique followed by its inherited version, then the
 * generic actives. A passive never enters a race (`freezeSkill`), so none is here; nor a skill the
 * ruleset does not have (its `rulesets`, or retired by the workshop: `skillAvailable`).
 */
export function variants(
  skills: Iterable<Skill> = content.skills.values(),
  ruleset: string = UNIQUE_RULESET,
): Variant[] {
  const ctx = { ruleset: getRuleset(ruleset), content };
  const all = [...skills]
    .filter((s) => s.kind === "active" && skillAvailable(ctx, s.id))
    .sort(byId);
  const out: Variant[] = [];
  for (const u of all) {
    const owner = u.uniqueTo;
    if (owner === undefined || u.inheritOf !== undefined) continue;
    out.push({ id: u.id, kind: "unique", owner });
    for (const h of all.filter((s) => s.inheritOf === u.id))
      out.push({ id: h.id, kind: "inherited", of: u.id, owner });
  }
  for (const g of all.filter((s) => s.uniqueTo === undefined))
    out.push({ id: g.id, kind: "generic" });
  return out;
}

/** The race seed of race `k` of a cell (its own stream: no barandas race is repeated). */
export const uniqueSeed = (job: Pick<UniqueJob, "base" | "track" | "level">, k: number): string =>
  `${job.base}/unique/${job.track}/${job.level}/${k}`;

/** The cuts every pair is summed under: the subject's position and her wings. */
export const POSITION_CUTS: readonly string[] = POS.map((p) => `p:${p}`);
export const WING_CUTS: readonly string[] = WINGS.map((w) => `w:${w}`);

/**
 * The sums of one job, per skill `v` of `job.ids` and cut `c` (`p:<position>`, `w:<wings>` of the
 * subject), keys `<stat>|<v>|<c>`: `n` paired races; `m` and `m2` the metres the skill gained, sum
 * and sum of squares ((t0 − t1) / t0 × L, the subject's finishes without and with it); `act` races
 * where it fired; `acts` activations; `dw` the change of her win share; `held` first activations
 * fired in the air and held to the touchdown (v3, L7) and `heldT` their ticks; `left` the metres
 * from the first activation to the finish. `dnf|<v>` counts pairs left out (the subject did not
 * finish one of the two races) and `stray|<v>` pairs where it never fired and the race still moved.
 * Race `k` is the equal field of matrix `k % 90` (`equalRoles`), its subject runner `k % 8`, so each
 * position is the subject in a quarter of the races.
 */
export function runUniqueJob(job: UniqueJob): UniqueSums {
  const R = getRuleset(job.ruleset ?? UNIQUE_RULESET);
  const letter = flightOf(R)?.distanceLetters ? "B" : undefined;
  const course = courseOf(job.track);
  const L = courseLengthM(course);
  const lengthMm = course.segments.reduce((a, sg) => a + sg.length, 0) * 1000;
  const frozen = new Map<string, RaceSkill>(job.ids.map((id) => [id, freezeSkill(content, id)]));
  const acc: UniqueSums = {};
  const add = (k: string, v: number) => {
    acc[k] = (acc[k] ?? 0) + v;
  };
  for (let k = job.k0; k < job.k1; k++) {
    const roles = equalRoles(k);
    const subject = k % roles.length;
    const me = `r${subject}`;
    const role = roles[subject];
    if (!role) throw new Error(`no role ${subject}`);
    const seed = uniqueSeed(job, k);
    const plain = entriesOf(roles, job.level, k, letter);
    const lane = plain.find((e) => e.runnerId === me)?.laneIndex;
    const base = race(R, course, plain, seed);
    const q0 = base.results.findIndex((r) => r.runnerId === me);
    const r0 = base.results[q0];
    const w0 = winShares(base)[q0] ?? 0;
    for (const id of job.ids) {
      const sk = frozen.get(id);
      if (!sk) throw new Error(`skill ${id} not frozen`);
      const own = skillsForRace(R, content, [sk], role.p, lengthMm);
      const entries: RaceEntry[] = plain.map((e) =>
        e.runnerId === me ? { ...e, skills: own } : e,
      );
      // a skill her position or the distance keeps out is the race without it: no need to run it
      const log = own.length === 0 ? base : race(R, course, entries, seed, "full");
      const q = log.results.findIndex((r) => r.runnerId === me);
      const r1 = log.results[q];
      if (!r0 || !r1 || r0.finishMilli === null || r1.finishMilli === null) {
        add(`dnf|${id}`, 1);
        continue;
      }
      const m = ((r0.finishMilli - r1.finishMilli) / r0.finishMilli) * L;
      const acts = r1.ledger.skillsActivated.filter((s) => s === id).length;
      if (acts === 0 && r1.finishMilli !== r0.finishMilli) add(`stray|${id}`, 1);
      const first = log.events?.find(
        (e) => e.kind === "skill" && e.lane === lane && e.skillId === id,
      );
      const heldT = first?.kind === "skill" ? (first.heldTicks ?? 0) : 0;
      const dw = (winShares(log)[q] ?? 0) - w0;
      for (const cut of [`p:${role.p}`, `w:${role.w}`]) {
        add(`n|${id}|${cut}`, 1);
        add(`m|${id}|${cut}`, m);
        add(`m2|${id}|${cut}`, m * m);
        add(`dw|${id}|${cut}`, dw);
        if (acts === 0) continue;
        add(`act|${id}|${cut}`, 1);
        add(`acts|${id}|${cut}`, acts);
        if (first) add(`left|${id}|${cut}`, L - first.posMm / 1000);
        if (heldT > 0) {
          add(`held|${id}|${cut}`, 1);
          add(`heldT|${id}|${cut}`, heldT);
        }
      }
    }
  }
  return acc;
}

/** Adds `b` into `a` (the shards of one cell, or cells into a total). */
export function mergeSums(a: UniqueSums, b: UniqueSums): UniqueSums {
  for (const [k, v] of Object.entries(b)) a[k] = (a[k] ?? 0) + v;
  return a;
}

/** A mean with its 95 % half-width (normal approximation over the pairs) and the pairs. */
export type Mean = { readonly mean: number; readonly half: number; readonly n: number };

/** The mean metres of skill `id` over the cuts given (sums of one cell or of several). */
export function metres(sums: UniqueSums, id: string, cuts: readonly string[]): Mean {
  let n = 0;
  let s = 0;
  let s2 = 0;
  for (const cut of cuts) {
    n += sums[`n|${id}|${cut}`] ?? 0;
    s += sums[`m|${id}|${cut}`] ?? 0;
    s2 += sums[`m2|${id}|${cut}`] ?? 0;
  }
  if (n === 0) return { mean: 0, half: 0, n: 0 };
  const mean = s / n;
  const v = n > 1 ? Math.max(0, (s2 - n * mean * mean) / (n - 1)) : 0;
  return { mean, half: 1.959964 * Math.sqrt(v / n), n };
}

/** Sum of `stat` of skill `id` over the cuts given. */
export function total(sums: UniqueSums, stat: string, id: string, cuts: readonly string[]): number {
  return cuts.reduce((q, cut) => q + (sums[`${stat}|${id}|${cut}`] ?? 0), 0);
}

/** `stat` per paired race (`act`, `dw`) or per race where it fired (`held`, `left`, …: `per: "act"`). */
export function rate(
  sums: UniqueSums,
  stat: string,
  id: string,
  cuts: readonly string[],
  per: "n" | "act" = "n",
): number {
  const d = total(sums, per, id, cuts);
  return d === 0 ? 0 : total(sums, stat, id, cuts) / d;
}
