import type { AccountState } from "@falconess/schema";

/**
 * The starter (ADR-0026 §8): the first time the game opens, the player picks one of the economy's
 * `starters`; the account keeps her and her first copy. It is chosen once and never changes.
 */
export function needsStarter(account: AccountState, starters: readonly string[]): boolean {
  return starters.length > 0 && account.starter === undefined;
}

/** The account with `id` as its starter and her first copy (a copy she has already stays). */
export function chooseStarter(
  account: AccountState,
  id: string,
  starters: readonly string[],
): AccountState {
  if (!starters.includes(id)) throw new Error(`chooseStarter: ${id} is not a starter`);
  if (account.starter !== undefined)
    throw new Error("chooseStarter: the starter is already chosen");
  return {
    ...account,
    starter: id,
    owned: { ...account.owned, [id]: Math.max(account.owned[id] ?? 0, 1) },
  };
}
