/**
 * The economy simulator's model (E0, docs/design/economia-e0.md): agents that play seasons with the
 * energy of `apps/web/src/game/energy.ts`, get paid by the account's rules (`paySeason`,
 * `dismantleValue`, ADR-0021) and pull the gacha (`rollGacha`, `sparkExchange`). Pure and seeded:
 * no clock and no Math.random, so the same parameters and seed give the same report.
 */
import { Rng } from "@falconess/rng";
import type { AccountEconomy, AccountState, Economy, GachaPool, Grade } from "@falconess/schema";
import {
  carrySpark,
  dismantleValue,
  NEW_ACCOUNT,
  paySeason,
  type RarityOf,
  rollGacha,
  sparkExchange,
} from "@falconess/sim";

export const GRADES: readonly Grade[] = ["G", "F", "E", "D", "C", "B", "A", "S", "SS"];

/** Grade counts per policy and Falconess, from a season batch (`grades-fixture.ts`). */
export type GradeFixture = {
  command: string;
  ruleset: string;
  runs: number;
  policies: Record<string, Record<string, Record<Grade, number>>>;
};

/** The energy rules, copied from `apps/web/src/game/energy.ts` (the sim never imports the web). */
export type EnergyParams = {
  readonly max: number;
  readonly seasonCost: number;
  readonly regenMinutes: number;
  readonly bottlePoints: number;
};
export const ENERGY: EnergyParams = {
  max: 100,
  seasonCost: 30,
  regenMinutes: 10,
  bottlePoints: 30,
};

/**
 * "until-featured": pull only until the banner's featured, or, on a banner without one (the even
 * pool, ADR-0026 §7), only until she owns every Falconess of the pool; "all": every feather, always.
 */
export type PullPolicy = "until-featured" | "all";

export type Profile = {
  readonly id: string;
  /** Minutes a day she gives to seasons; with the season's length, her daily cap of seasons. */
  readonly playMinutesPerDay: number;
  /** Times a day she opens the game, evenly spread over [dayStart, dayEnd) minutes of the day. */
  readonly checkInsPerDay: number;
  readonly dayStart: number;
  readonly dayEnd: number;
  /** Per-mille chance she plays on a given day. */
  readonly activeDaysPm: number;
  /** Per-mille of her seasons graded like the reference policy; the rest like `stat-baja`. */
  readonly attentivePm: number;
  /** Bottles she buys a day when she runs out (capped by `boughtBottlesPerDay`); 0 when free. */
  readonly bottlesBoughtPerDay: number;
  readonly pulls: PullPolicy;
  /** Per-mille weight in the population mix (Gini). */
  readonly mixPm: number;
};

export const PROFILES: readonly Profile[] = [
  {
    id: "gratis-casual",
    playMinutesPerDay: 45,
    checkInsPerDay: 1,
    dayStart: 1200,
    dayEnd: 1380,
    activeDaysPm: 700,
    attentivePm: 500,
    bottlesBoughtPerDay: 0,
    pulls: "until-featured",
    mixPm: 500,
  },
  {
    id: "gratis-activo",
    playMinutesPerDay: 120,
    checkInsPerDay: 3,
    dayStart: 480,
    dayEnd: 1440,
    activeDaysPm: 1000,
    attentivePm: 1000,
    bottlesBoughtPerDay: 0,
    pulls: "until-featured",
    mixPm: 300,
  },
  {
    id: "delfin",
    playMinutesPerDay: 150,
    checkInsPerDay: 3,
    dayStart: 480,
    dayEnd: 1440,
    activeDaysPm: 1000,
    attentivePm: 1000,
    bottlesBoughtPerDay: 1,
    pulls: "all",
    mixPm: 120,
  },
  {
    id: "ballena",
    playMinutesPerDay: 360,
    checkInsPerDay: 4,
    dayStart: 480,
    dayEnd: 1440,
    activeDaysPm: 1000,
    attentivePm: 1000,
    bottlesBoughtPerDay: 99,
    pulls: "all",
    mixPm: 30,
  },
  {
    id: "bot",
    playMinutesPerDay: 1440,
    checkInsPerDay: 48,
    dayStart: 0,
    dayEnd: 1440,
    activeDaysPm: 1000,
    attentivePm: 1000,
    bottlesBoughtPerDay: 0,
    pulls: "all",
    mixPm: 50,
  },
];

export type EconParams = {
  /** Minutes a season takes (not measured yet with a person: E0's open input). */
  readonly seasonMinutes: number;
  readonly days: number;
  /** A banner's length; half the spark passes to the next one (`carrySpark`, ADR-0022 §2). */
  readonly bannerDays: number;
  /** The daily cap of bought bottles (roadmap D2). */
  readonly boughtBottlesPerDay: number;
  readonly energy: EnergyParams;
  /** `pullCost`, `feathersByGrade` and `account` (dismantling, slots, bottles) are read. */
  readonly economy: Economy & { readonly account: AccountEconomy };
  /** The banner pulled with silver feathers. */
  readonly pool: GachaPool;
  /** Each item's rarity, from the content (ADR-0022: SSR and SR Falconess share the pool). */
  readonly rarityOf: RarityOf;
  readonly grades: GradeFixture;
  /** The principals played in turn. */
  readonly falconess: readonly string[];
  /** The starters (ADR-0026 §8): each agent owns one from day 1, drawn from `${seed}/starter`. */
  readonly starters: readonly string[];
  /** Extra copies for cosmetic levels 2, 3, 4… (`account.levels.ssrExtraCopies`, ADR-0026 §6). */
  readonly extraCopies: readonly number[];
};

export type AgentResult = {
  readonly profile: string;
  readonly seasons: number;
  readonly boxes: number;
  readonly dismantled: number;
  readonly bottlesEarned: number;
  readonly bottlesBought: number;
  readonly earnedSeasons: number;
  readonly earnedDismantle: number;
  readonly spent: number;
  readonly balance: number;
  readonly pulls: number;
  readonly sparkExchanges: number;
  /** Per banner: the day of the banner (1-based) she got its featured, or null. */
  readonly featuredDay: readonly (number | null)[];
  /** Per banner: the spark points she starts it with (half of the last banner's, ADR-0022 §2). */
  readonly sparkStart: readonly number[];
  /** Per banner: the spark points left when it ends. */
  readonly sparkEnd: readonly number[];
  /** Sum of the grade index (G = 0 … SS = 8) of every box she made. */
  readonly gradeSum: number;
  /** The starter she chose and her favorite of the pool (each from its own stream). */
  readonly starter: string;
  readonly favorite: string;
  /** Copies of each item of the pool at the end (the starter counts as one). */
  readonly copies: Readonly<Record<string, number>>;
  /** The day (1-based) she owned every item of the pool, or null. */
  readonly completeDay: number | null;
  /** Per cosmetic level 2, 3, 4…: the day (1-based) her favorite reached it, or null. */
  readonly levelDay: readonly (number | null)[];
  /** The boxes kept at the end, by grade index. */
  readonly kept: readonly number[];
  readonly minEnergy: number;
};

/** One player over `params.days` days. */
export function simulateAgent(params: EconParams, profile: Profile, seed: string): AgentResult {
  const { energy: E, economy, pool, seasonMinutes } = params;
  const acc = economy.account;
  const rng = new Rng(seed);
  const banners = Math.ceil(params.days / params.bannerDays);
  const featuredDay: (number | null)[] = Array.from({ length: banners }, () => null);
  const sparkStart: number[] = Array.from({ length: banners }, () => 0);
  const sparkEnd: number[] = Array.from({ length: banners }, () => 0);
  const boughtCap = Math.min(profile.bottlesBoughtPerDay, params.boughtBottlesPerDay);
  // own streams, so the draws of the seasons and the pulls stay where they were
  const starter = params.starters[
    new Rng(`${seed}/starter`).nextInt("events", params.starters.length)
  ] as string;
  const favorite = pool.items[
    new Rng(`${seed}/favorite`).nextInt("events", pool.items.length)
  ] as string;
  const copies: Record<string, number> = Object.fromEntries(pool.items.map((id) => [id, 0]));
  let completeDay: number | null = null;
  const levelDay: (number | null)[] = params.extraCopies.map(() => null);
  const even = pool.featured.length === 0;
  const missing = () => pool.items.find((id) => (copies[id] ?? 0) === 0);
  const gain = (id: string | undefined, day: number) => {
    if (id === undefined) return;
    copies[id] = (copies[id] ?? 0) + 1;
    if (completeDay === null && missing() === undefined) completeDay = day + 1;
    if (id === favorite)
      params.extraCopies.forEach((need, i) => {
        if (levelDay[i] === null && (copies[id] ?? 0) - 1 >= need) levelDay[i] = day + 1;
      });
  };
  if (starter in copies) gain(starter, 0);

  let points = E.max;
  let at = 0;
  let now = 0;
  let minEnergy = points;
  let bottles = 0;
  let account: AccountState = NEW_ACCOUNT;
  let spark = 0;
  let pullCalls = 0;
  const boxes: number[] = [];
  const r = {
    seasons: 0,
    dismantled: 0,
    bottlesEarned: 0,
    bottlesBought: 0,
    earnedSeasons: 0,
    earnedDismantle: 0,
    spent: 0,
    pulls: 0,
    sparkExchanges: 0,
    gradeSum: 0,
  };

  const regen = (t: number) => {
    if (points >= E.max || t <= at) {
      if (points >= E.max) at = t;
      return;
    }
    const gained = Math.floor((t - at) / E.regenMinutes);
    points = Math.min(E.max, points + gained);
    at = points >= E.max ? t : at + gained * E.regenMinutes;
  };
  const spend = (feathers: number) => {
    account = { ...account, feathers: account.feathers - feathers };
    r.spent += feathers;
  };
  const credit = (feathers: number) => {
    account = { ...account, feathers: account.feathers + feathers };
  };

  const pull = (day: number) => {
    const banner = Math.floor(day / params.bannerDays);
    const bannerDay = day - banner * params.bannerDays + 1;
    const got = () => (even ? missing() === undefined : featuredDay[banner] !== null);
    if (profile.pulls === "until-featured" && got()) return;
    const affordable = Math.floor(account.feathers / economy.pullCost);
    const n =
      profile.pulls === "until-featured" ? Math.min(affordable, pool.pity - spark) : affordable;
    if (n > 0) {
      const roll = rollGacha(pool, params.rarityOf, `${seed}/pull/${pullCalls}`, n, spark);
      pullCalls += 1;
      // the prefix of a seeded roll is the roll of fewer pulls: stop at the featured, or, on an
      // even banner, at the pull that completes her collection
      let taken = n;
      if (even) {
        for (let i = 0; i < n; i++) {
          gain(roll.results[i]?.itemId, day);
          if (profile.pulls === "until-featured" && got()) {
            taken = i + 1;
            break;
          }
        }
      } else {
        const first = roll.results.findIndex((x) => x.featured);
        if (profile.pulls === "until-featured" && first >= 0) taken = first + 1;
        for (let i = 0; i < taken; i++) gain(roll.results[i]?.itemId, day);
        if (first >= 0 && first < taken && featuredDay[banner] === null)
          featuredDay[banner] = bannerDay;
      }
      spark += taken;
      r.pulls += taken;
      spend(taken * economy.pullCost);
    }
    // the spark: for the banner's featured, or, on an even banner, the first one she lacks (her
    // favorite once she has all); a collector who owns them all keeps her points
    const choice = even
      ? (missing() ?? (profile.pulls === "all" ? favorite : undefined))
      : undefined;
    if (!got() || (even && choice !== undefined)) {
      const ex =
        even && choice === undefined
          ? undefined
          : sparkExchange(pool, spark, choice, params.rarityOf);
      if (ex) {
        spark = ex.spark;
        r.sparkExchanges += 1;
        gain(ex.itemId, day);
        if (!even && featuredDay[banner] === null) featuredDay[banner] = bannerDay;
      }
    }
  };

  const playSeason = (day: number) => {
    const falconessId = params.falconess[r.seasons % params.falconess.length] as string;
    const policy = rng.chancePermille("training", profile.attentivePm) ? "referencia" : "stat-baja";
    const counts = params.grades.policies[policy]?.[falconessId];
    if (!counts) throw new Error(`no grades for ${policy}/${falconessId}`);
    const gi = rng.pickWeighted(
      "training",
      GRADES.map((g) => counts[g] ?? 0),
    );
    const grade = GRADES[gi] as Grade;
    const feathers = economy.feathersByGrade[grade] ?? 0;
    const paid = paySeason(
      acc,
      account,
      { id: `${seed}/s${r.seasons}`, falconessId, grade, feathers },
      `d${day}`,
    );
    account = paid.account;
    bottles += paid.bottles;
    r.bottlesEarned += paid.bottles;
    r.earnedSeasons += feathers;
    r.seasons += 1;
    r.gradeSum += gi;
    boxes.push(gi);
    if (boxes.length > acc.boxSlots) {
      // the inventory is full: dismantle the worst box (the oldest of the worst)
      let worst = 0;
      for (let i = 1; i < boxes.length; i++) if ((boxes[i] ?? 0) < (boxes[worst] ?? 0)) worst = i;
      const [g] = boxes.splice(worst, 1);
      const value = dismantleValue(acc, { grade: GRADES[g ?? 0] as Grade, charges: 2 });
      credit(value);
      r.earnedDismantle += value;
      r.dismantled += 1;
    }
    pull(day);
  };

  for (let day = 0; day < params.days; day++) {
    if (day % params.bannerDays === 0 && day > 0) {
      const b = day / params.bannerDays;
      sparkEnd[b - 1] = spark;
      spark = carrySpark(spark);
      sparkStart[b] = spark;
    }
    const start = day * 1440;
    if (!rng.chancePermille("events", profile.activeDaysPm)) continue;
    let budget = profile.playMinutesPerDay;
    let bought = 0;
    const span = profile.dayEnd - profile.dayStart;
    for (let k = 0; k < profile.checkInsPerDay; k++) {
      let t = Math.max(
        now,
        start + profile.dayStart + Math.floor((k * span) / profile.checkInsPerDay),
      );
      if (t >= start + profile.dayEnd) break;
      regen(t);
      while (budget >= seasonMinutes) {
        if (points < E.seasonCost) {
          if (bottles > 0) bottles -= 1;
          else if (bought < boughtCap) {
            bought += 1;
            r.bottlesBought += 1;
          } else break;
          points += E.bottlePoints;
        }
        if (points >= E.max) at = t;
        points -= E.seasonCost;
        minEnergy = Math.min(minEnergy, points);
        t += seasonMinutes;
        budget -= seasonMinutes;
        playSeason(day);
        regen(t);
      }
      now = t;
    }
  }

  sparkEnd[banners - 1] = spark;
  return {
    profile: profile.id,
    ...r,
    boxes: r.seasons,
    balance: account.feathers,
    featuredDay,
    sparkStart,
    sparkEnd,
    kept: boxes,
    minEnergy,
    starter,
    favorite,
    copies,
    completeDay,
    levelDay,
  };
}

/** Nearest-rank percentile of `xs` (q in per-mille); null counts as above every number. */
export function percentile(xs: readonly (number | null)[], qPm: number): number | null {
  if (xs.length === 0) return null;
  const sorted = [...xs].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
  const i = Math.max(0, Math.ceil((qPm * sorted.length) / 1000) - 1);
  return sorted[i] ?? null;
}

/** Gini coefficient of `xs`, each with weight `ws` (mean absolute difference over twice the mean). */
export function gini(xs: readonly number[], ws: readonly number[]): number {
  let w = 0;
  let sum = 0;
  for (let i = 0; i < xs.length; i++) {
    w += ws[i] ?? 0;
    sum += (ws[i] ?? 0) * (xs[i] ?? 0);
  }
  if (w === 0 || sum === 0) return 0;
  const mean = sum / w;
  let d = 0;
  for (let i = 0; i < xs.length; i++)
    for (let j = 0; j < xs.length; j++)
      d += (ws[i] ?? 0) * (ws[j] ?? 0) * Math.abs((xs[i] ?? 0) - (xs[j] ?? 0));
  return d / (2 * w * w * mean);
}

/** Pearson correlation of two series (0 when one of them does not vary). */
export function pearson(xs: readonly number[], ys: readonly number[]): number {
  const n = xs.length;
  if (n === 0) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = (xs[i] ?? 0) - mx;
    const dy = (ys[i] ?? 0) - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  return sxx === 0 || syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
}

export type ProfileSummary = {
  profile: string;
  agents: number;
  seasonsPerDay: number;
  boxesPerWeek: number;
  earnedPerWeek: number;
  dismantlePerWeek: number;
  spentPerWeek: number;
  /** Spent over earned (seasons and dismantling). */
  sinkFaucet: number;
  bottlesBoughtPerDay: number;
  /** Over every agent and banner: the banner day she got the featured (null: not in it). */
  featuredMedian: number | null;
  featuredP90: number | null;
  /** Per-mille of the agent-banners that got the featured within the banner. */
  featuredWithinPm: number;
  /** Mean grade index (G = 0 … SS = 8) of the boxes she made, and of the ones she kept. */
  gradePerBox: number;
  keptGrade: number;
  /** Per-mille of the kept boxes graded S or better. */
  keptSOrBetterPm: number;
  minEnergy: number;
  /** The day she owned every item of the pool: median, p90 (null: not by then) and the share. */
  completeMedian: number | null;
  completeP90: number | null;
  completePm: number;
  /** Per cosmetic level 2, 3, 4…: the day her favorite reached it (median, p90) and the share. */
  levels: { median: number | null; p90: number | null; pm: number }[];
  /** Spark exchanges per agent over the whole run. */
  sparkPerAgent: number;
};

export function summarize(params: EconParams, rs: readonly AgentResult[]): ProfileSummary {
  const n = rs.length;
  const weeks = params.days / 7;
  const sum = (f: (a: AgentResult) => number) => rs.reduce((a, x) => a + f(x), 0);
  const days = rs.flatMap((x) => x.featuredDay);
  const kept = rs.flatMap((x) => x.kept);
  const earned = sum((x) => x.earnedSeasons + x.earnedDismantle);
  const complete = rs.map((x) => x.completeDay);
  return {
    profile: rs[0]?.profile ?? "",
    agents: n,
    seasonsPerDay: sum((x) => x.seasons) / n / params.days,
    boxesPerWeek: sum((x) => x.boxes) / n / weeks,
    earnedPerWeek: earned / n / weeks,
    dismantlePerWeek: sum((x) => x.earnedDismantle) / n / weeks,
    spentPerWeek: sum((x) => x.spent) / n / weeks,
    sinkFaucet: earned === 0 ? 0 : sum((x) => x.spent) / earned,
    bottlesBoughtPerDay: sum((x) => x.bottlesBought) / n / params.days,
    featuredMedian: percentile(days, 500),
    featuredP90: percentile(days, 900),
    featuredWithinPm: Math.round((1000 * days.filter((d) => d !== null).length) / days.length),
    gradePerBox:
      sum((x) => x.gradeSum) /
      Math.max(
        1,
        sum((x) => x.boxes),
      ),
    keptGrade: kept.reduce((a, b) => a + b, 0) / Math.max(1, kept.length),
    keptSOrBetterPm: Math.round(
      (1000 * kept.filter((g) => g >= GRADES.indexOf("S")).length) / Math.max(1, kept.length),
    ),
    minEnergy: Math.min(...rs.map((x) => x.minEnergy)),
    completeMedian: percentile(complete, 500),
    completeP90: percentile(complete, 900),
    completePm: share(complete),
    levels: params.extraCopies.map((_, i) => {
      const d = rs.map((x) => x.levelDay[i] ?? null);
      return { median: percentile(d, 500), p90: percentile(d, 900), pm: share(d) };
    }),
    sparkPerAgent: sum((x) => x.sparkExchanges) / Math.max(1, n),
  };
}

const share = (d: readonly (number | null)[]) =>
  Math.round((1000 * d.filter((x) => x !== null).length) / Math.max(1, d.length));

export type PopulationReport = {
  seasonMinutes: number;
  profiles: ProfileSummary[];
  /** Gini of the silver feathers earned, and of the final balances, over the population mix. */
  giniEarned: number;
  giniBalance: number;
  /** Silver feathers spent over earned, over the population mix (each agent weighted by `mixPm`). */
  sinkFaucetMix: number;
  /**
   * Over the agents of the most attentive profiles (the same skill, so the grades compare): bought
   * bottles against boxes made, mean box grade and mean kept grade.
   */
  corrMoneyBoxes: number;
  corrMoneyGrade: number;
  corrMoneyKept: number;
};

/** `agents` players of every profile, seeds `${seed}/${profile}/${i}`. */
export function runPopulation(
  params: EconParams,
  profiles: readonly Profile[],
  agents: number,
  seed: string,
): PopulationReport {
  const all: AgentResult[][] = profiles.map((p) =>
    Array.from({ length: agents }, (_, i) => simulateAgent(params, p, `${seed}/${p.id}/${i}`)),
  );
  const flat = all.flat();
  const weights = profiles.flatMap((p) => Array.from({ length: agents }, () => p.mixPm));
  const keptMean = (x: AgentResult) =>
    x.kept.length === 0 ? 0 : x.kept.reduce((a, b) => a + b, 0) / x.kept.length;
  const skill = Math.max(...profiles.map((p) => p.attentivePm));
  const same = all.filter((_, i) => profiles[i]?.attentivePm === skill).flat();
  const money = same.map((x) => x.bottlesBought);
  return {
    seasonMinutes: params.seasonMinutes,
    profiles: all.map((rs) => summarize(params, rs)),
    sinkFaucetMix:
      flat.reduce((a, x, i) => a + (weights[i] ?? 0) * x.spent, 0) /
      Math.max(
        1,
        flat.reduce((a, x, i) => a + (weights[i] ?? 0) * (x.earnedSeasons + x.earnedDismantle), 0),
      ),
    giniEarned: gini(
      flat.map((x) => x.earnedSeasons + x.earnedDismantle),
      weights,
    ),
    giniBalance: gini(
      flat.map((x) => x.balance),
      weights,
    ),
    corrMoneyBoxes: pearson(
      money,
      same.map((x) => x.boxes),
    ),
    corrMoneyGrade: pearson(
      money,
      same.map((x) => x.gradeSum / Math.max(1, x.boxes)),
    ),
    corrMoneyKept: pearson(money, same.map(keptMean)),
  };
}
