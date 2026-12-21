import type { AccountLevels, AccountState, Falconess } from "@falconess/schema";
import { ssrCosmeticLevel } from "@falconess/sim";

/** The distance groups of «Colección» (R4, mock B): where a Falconess has an A. */
export type DistanceGroup = "short" | "medium" | "long";
export const DISTANCE_GROUPS: readonly DistanceGroup[] = ["short", "medium", "long"];

/** The groups of `f`: sprint or mile A is short, medium A medium, long A long; none without letters. */
export function distanceGroups(f: Falconess): DistanceGroup[] {
  const a = f.distanceAptitude;
  const out: DistanceGroup[] = [];
  if (a?.sprint === "A" || a?.mile === "A") out.push("short");
  if (a?.medium === "A") out.push("medium");
  if (a?.long === "A") out.push("long");
  return out;
}

/**
 * The account as «Colección» counts it: the starters (`economy.account.starters`, ADR-0026 §8)
 * are hers from the first day, one copy each, until the gacha puts them in `owned`.
 */
export function withStarters(account: AccountState, starters: readonly string[]): AccountState {
  const owned = { ...account.owned };
  for (const id of starters) owned[id] = Math.max(owned[id] ?? 0, 1);
  return { ...account, owned };
}

/** A card of «Colección». */
export type CollectionCard = {
  readonly id: string;
  /** Her copies: 0 when not hers. */
  readonly copies: number;
  /** Her cosmetic level (`ssrCosmeticLevel`): 0 when not hers, 1 to 4. */
  readonly level: number;
  readonly groups: readonly DistanceGroup[];
};

export function collectionCards(
  roster: readonly Falconess[],
  account: AccountState,
  levels: AccountLevels,
): CollectionCard[] {
  return roster.map((f) => ({
    id: f.id,
    copies: account.owned[f.id] ?? 0,
    level: ssrCosmeticLevel(levels, account, f.id),
    groups: distanceGroups(f),
  }));
}

/** The highest cosmetic level: 1 plus one per threshold of `ssrExtraCopies`. */
export const maxLevel = (levels: AccountLevels) => 1 + levels.ssrExtraCopies.length;

/**
 * The level bar of her sheet (mock A): one segment per level, each with the total copies that
 * reach it (1, then 1 + each `ssrExtraCopies`), and how full it is (0 to 1): a reached level is
 * full, the next one fills with the copies on the way to it.
 */
export function levelBar(
  levels: AccountLevels,
  copies: number,
): { readonly at: number; readonly fill: number }[] {
  const at = [1, ...levels.ssrExtraCopies.map((c) => c + 1)];
  return at.map((need, i) => {
    if (copies >= need) return { at: need, fill: 1 };
    const prev = i === 0 ? 0 : (at[i - 1] ?? 0);
    const reachedPrev = copies >= prev;
    const fill = reachedPrev && i > 0 ? (copies - prev) / (need - prev) : 0;
    return { at: need, fill };
  });
}

/** The cosmetic level that first shows her wallpaper (ADR-0026 §6). */
export const WALLPAPER_LEVEL = 2;
