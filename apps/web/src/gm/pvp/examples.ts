/**
 * The example tables of the PvP report (owner 2026-12-26, `docs/design/pvp-mesas.md`): the eight
 * of each one, bred by the same rules as the page. Every Falconess has the same training to spend
 * (`BUDGET`), so a table compares how it was spent, never how much.
 */
import type { BlackBox, FalconessStats, Position, StatName } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import { gmBox } from "../boxes";
import { type Creation, drawnLetters, finish, newDraft, problemsOf } from "./creation";

/** What a finished season's training leaves over the five stats (measured, `sim:season-batch`). */
export const BUDGET = 2800;
/** The same with the leaner stats (ADR-0046, `sim:season-batch -- --new-numbers`). */
export const LEAN_BUDGET = 2100;

type Stars = 1 | 2 | 3;
type BoxOrder = {
  readonly of: string;
  readonly stat: StatName;
  readonly stars?: Stars;
  readonly skills?: readonly string[];
};
export type Breed = {
  readonly name: string;
  readonly base: string;
  readonly boxes: readonly [BoxOrder, BoxOrder];
  /** Agility, Stamina, Technique, Courage, Intelligence. */
  readonly stats: readonly [number, number, number, number, number];
  readonly skills: readonly string[];
  readonly position?: Position;
  /** Raised with the leaner stats (`lean`). */
  readonly leanStats?: true;
};

const boxOf = (ctx: SimContext, o: BoxOrder, tag: string): BlackBox =>
  gmBox(ctx, {
    falconessId: o.of,
    grade: "A",
    stat: o.stat,
    stars: o.stars ?? 3,
    skills: (o.skills ?? []).map((id) => ({ id, stars: o.stars ?? 3 })),
    unique: false,
    grandparents: 0,
    charges: 2,
    tag,
  });

/** The breed as a Falconess of the page, with the letters her luck draws. */
export function breed(ctx: SimContext, b: Breed, seed = "mesa"): Creation {
  const [agility, stamina, technique, courage, intelligence] = b.stats;
  const stats: FalconessStats = { agility, stamina, technique, courage, intelligence };
  const first = newDraft(ctx, b.base, b.name, seed);
  const draft = {
    ...first,
    parents: [boxOf(ctx, b.boxes[0], "a"), boxOf(ctx, b.boxes[1], "b")] as const,
    stats,
    skills: [...new Set([...first.skills, ...b.skills])],
    position: b.position ?? first.position,
    ...(b.leanStats === undefined ? {} : { leanStats: b.leanStats }),
  };
  const made = finish(ctx, { ...draft, letters: drawnLetters(ctx, draft) });
  if (!made.ok) throw new Error(`${b.name}: ${JSON.stringify(problemsOf(ctx, draft))}`);
  return made.made;
}

/**
 * The same breed on the leaner season (ADR-0046): her training shrinks to `LEAN_BUDGET`, spent as
 * before. In tens, and what the rounding leaves goes to her highest stat, so all spend the same.
 */
export function lean(b: Breed): Breed {
  const share = (v: number) => Math.round((v * LEAN_BUDGET) / BUDGET / 10) * 10;
  const [agility, stamina, technique, courage, intelligence] = b.stats;
  const stats: [number, number, number, number, number] = [
    share(agility),
    share(stamina),
    share(technique),
    share(courage),
    share(intelligence),
  ];
  const top = b.stats.indexOf(Math.max(...b.stats));
  stats[top] = (stats[top] ?? 0) + LEAN_BUDGET - stats.reduce((a, v) => a + v, 0);
  return { ...b, stats, leanStats: true };
}

const FAST = ["clean-start-v5", "curve-breath", "second-wind"];
const LONG = ["long-reserve", "long-kick"];
const LEAD = ["clean-start-v5", "lead-breath", "lead-kick"];

/** (a): eight ways to raise a Peregrina. */
export const PEREGRINAS: readonly Breed[] = [
  {
    name: "De manual",
    base: "peregrina",
    boxes: [
      { of: "cernicala", stat: "agility" },
      { of: "caracara", stat: "agility" },
    ],
    stats: [870, 440, 520, 370, 600],
    skills: FAST,
  },
  {
    name: "Velocista",
    base: "peregrina",
    boxes: [
      { of: "cernicala", stat: "agility" },
      { of: "alcotana", stat: "agility" },
    ],
    stats: [1050, 400, 450, 400, 500],
    skills: FAST,
  },
  {
    name: "Fondista",
    base: "peregrina",
    boxes: [
      { of: "caracara", stat: "agility", skills: LONG },
      { of: "eleonora", stat: "agility" },
    ],
    stats: [800, 800, 350, 350, 500],
    skills: [...LONG, "second-wind"],
  },
  {
    name: "Técnica",
    base: "peregrina",
    boxes: [
      { of: "cernicala", stat: "technique" },
      { of: "caracara", stat: "technique" },
    ],
    stats: [700, 400, 900, 350, 450],
    skills: FAST,
  },
  {
    name: "Coraje",
    base: "peregrina",
    boxes: [
      { of: "cernicala", stat: "courage" },
      { of: "caracara", stat: "courage" },
    ],
    stats: [700, 400, 400, 850, 450],
    skills: FAST,
  },
  {
    name: "Cabeza",
    base: "peregrina",
    boxes: [
      { of: "cernicala", stat: "intelligence" },
      { of: "caracara", stat: "intelligence" },
    ],
    stats: [700, 400, 400, 350, 950],
    skills: FAST,
  },
  {
    name: "Punta veloz",
    base: "peregrina",
    boxes: [
      { of: "alcotana", stat: "agility" },
      { of: "caracara", stat: "agility" },
    ],
    stats: [870, 440, 520, 370, 600],
    skills: LEAD,
    position: "lead",
  },
  {
    name: "Punta de fondo",
    base: "peregrina",
    boxes: [
      { of: "alcotana", stat: "agility" },
      { of: "caracara", stat: "stamina" },
    ],
    stats: [800, 650, 450, 400, 500],
    skills: LEAD,
    position: "lead",
  },
];

/** (b): the three with a full story, each one raised for what she is. */
export const THREE: readonly Breed[] = [
  { ...(PEREGRINAS[0] as Breed), name: "Peregrina" },
  {
    name: "Cernícala",
    base: "cernicala",
    boxes: [
      { of: "peregrina", stat: "agility" },
      { of: "caracara", stat: "agility" },
    ],
    stats: [830, 560, 470, 340, 600],
    skills: ["stalk-breath", "stalk-kick", "second-wind"],
  },
  {
    name: "Caracara",
    base: "caracara",
    boxes: [
      { of: "peregrina", stat: "agility" },
      { of: "cernicala", stat: "agility" },
    ],
    stats: [800, 700, 420, 430, 450],
    skills: ["pack-breath", "clean-start-v5", "long-kick"],
  },
];

/** (e): the same Falconess on the same training, from two boxes of `stars`. */
export const heiress = (stars: Stars): Breed => {
  const [a, b] = (PEREGRINAS[0] as Breed).boxes;
  return {
    ...(PEREGRINAS[0] as Breed),
    name: `Cajas de ${stars}★`,
    boxes: [
      { ...a, stars },
      { ...b, stars },
    ],
  };
};
