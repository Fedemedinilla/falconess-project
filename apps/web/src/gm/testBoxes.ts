import type { BlackBox } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import { gmBox } from "./boxes";

/**
 * The test boxes (owner 2026-12-03): six black boxes of Agility ★★★, two of each main Falconess.
 * A player with two boxes never runs a season on her base stats again, so tests run with two of
 * these as parents; two of each lets any of the three pick two of other, different Falconess
 * (ADR-0022 §5). The game-master build puts them in the inventory in place of what it held.
 */
export const TEST_BOX_FALCONESS = [
  "peregrina",
  "peregrina",
  "cernicala",
  "cernicala",
  "caracara",
  "caracara",
] as const;

export function testBoxes(ctx: SimContext): BlackBox[] {
  return TEST_BOX_FALCONESS.map((falconessId, i) =>
    gmBox(ctx, {
      falconessId,
      grade: "A",
      stat: "agility",
      stars: 3,
      skills: [],
      unique: false,
      grandparents: 0,
      charges: 2,
      tag: `prueba-${i + 1}`,
    }),
  );
}

/** Two test boxes that may be parents of `falconessId`: of two other Falconess, one of each. */
export function testParents(ctx: SimContext, falconessId: string): BlackBox[] {
  const picked: BlackBox[] = [];
  for (const box of testBoxes(ctx))
    if (box.falconessId !== falconessId && picked.every((p) => p.falconessId !== box.falconessId))
      picked.push(box);
  return picked.slice(0, 2);
}
