import type {
  AccountEconomy,
  AccountLevels,
  AccountState,
  BlackBox,
  Grade,
} from "@falconess/schema";

/**
 * The account's rules outside a season (ADR-0021), pure so the server can run the same ones
 * (docs/design/economia-roadmap.md, E3): what a finished season pays, and what dismantling a box
 * gives. The day is passed in (the sim has no clock).
 */
export const NEW_ACCOUNT: AccountState = {
  v: 1,
  feathers: 0,
  credited: [],
  firstGrade: [],
  owned: {},
};

const GRADES: readonly Grade[] = ["G", "F", "E", "D", "C", "B", "A", "S", "SS"];
const atLeast = (g: Grade, min: Grade) => GRADES.indexOf(g) >= GRADES.indexOf(min);

/** A finished principal's season, as the account sees it. */
export type FinishedSeason = {
  /** Its black box's id: the season's identity (seed and inputs). */
  readonly id: string;
  readonly falconessId: string;
  readonly grade: Grade;
  /** The feathers the season left in its wallet (its grade's reward and its events). */
  readonly feathers: number;
};

/** What paying a season did: the account after it and the bottles it earned. */
export type SeasonPay = {
  readonly account: AccountState;
  readonly bottles: number;
  /** False when the season was paid before: nothing changes. */
  readonly paid: boolean;
};

/**
 * Pay a finished season into the account on `day` (YYYY-MM-DD): its feathers, the day's bottle if
 * it is the first season that day, and the first-grade bottle the first time she reaches it. A
 * season already paid pays nothing.
 */
export function paySeason(
  econ: AccountEconomy,
  account: AccountState,
  season: FinishedSeason,
  day: string,
): SeasonPay {
  if (account.credited.includes(season.id)) return { account, bottles: 0, paid: false };
  let bottles = 0;
  let dailyDay = account.dailyDay;
  if (dailyDay !== day && econ.bottles.daily > 0) {
    bottles += econ.bottles.daily;
    dailyDay = day;
  }
  let firstGrade = account.firstGrade;
  if (
    econ.bottles.firstGradeBottles > 0 &&
    atLeast(season.grade, econ.bottles.firstGrade) &&
    !firstGrade.includes(season.falconessId)
  ) {
    bottles += econ.bottles.firstGradeBottles;
    firstGrade = [...firstGrade, season.falconessId];
  }
  const next: AccountState = {
    ...account,
    feathers: account.feathers + Math.max(0, season.feathers),
    credited: [season.id, ...account.credited].slice(0, 50),
    ...(dailyDay !== undefined ? { dailyDay } : {}),
    firstGrade,
  };
  return { account: next, bottles, paid: true };
}

/** The silver feathers dismantling `box` gives: its grade's rate for each charge it has left. */
export function dismantleValue(
  econ: AccountEconomy,
  box: Pick<BlackBox, "grade" | "charges">,
): number {
  // a box from before charges (ADR-0020) counts as new: two charges
  return (econ.dismantlePerCharge[box.grade] ?? 0) * (box.charges ?? 2);
}

/**
 * The account with one copy more of each Falconess pulled (ADR-0022 §4): the first copy is the
 * Falconess herself, the rest raise her level. A pull with no item adds nothing.
 */
export function grantPulls(
  account: AccountState,
  pulls: readonly { readonly itemId?: string }[],
): AccountState {
  const owned = { ...account.owned };
  for (const { itemId } of pulls)
    if (itemId !== undefined) owned[itemId] = (owned[itemId] ?? 0) + 1;
  return { ...account, owned };
}

/** The copies of `id` after the first: the ones that raise a cosmetic level. */
const extraCopies = (account: AccountState, id: string) =>
  Math.max(0, (account.owned[id] ?? 0) - 1);

/**
 * A Falconess's cosmetic level (ADR-0026 §6, the same for every one): 1 when owned, plus one for each `ssrExtraCopies` her copies
 * after the first reach; 0 when not owned. Cosmetics only, never power.
 */
export function ssrCosmeticLevel(levels: AccountLevels, account: AccountState, id: string): number {
  if ((account.owned[id] ?? 0) < 1) return 0;
  const extra = extraCopies(account, id);
  return 1 + levels.ssrExtraCopies.filter((c) => extra >= c).length;
}
