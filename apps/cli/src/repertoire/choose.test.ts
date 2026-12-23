import { readFileSync } from "node:fs";
import { loadContent, loadSeasonContent } from "@falconess/content";
import type { Distance, Repertoire as Listed, Position } from "@falconess/schema";
import { getRuleset, newSeason, withRepertoire } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { seasonContext } from "../args.js";
import { REFERENCE_HANGAR } from "../policy.js";
import { mergeSums, type UniqueSums } from "../unique/measure.js";
import {
  chooseRepertoires,
  MAX_WHITES,
  MIN_WHITES,
  type Repertoire,
  type Runner,
  runnerOf,
  type White,
  whitesOf,
} from "./choose.js";

const RACES = 100;

/** `RACES` races of `id` at `p`, worth `mean` metres each and firing in a share `fires` of them. */
function worth(
  id: string,
  p: Position,
  mean: number,
  { fires = 0.8, spread = 0 }: { fires?: number; spread?: number } = {},
): UniqueSums {
  return {
    [`n|${id}|p:${p}`]: RACES,
    [`m|${id}|p:${p}`]: RACES * mean,
    [`m2|${id}|p:${p}`]: RACES * (mean * mean + spread * spread),
    [`act|${id}|p:${p}`]: RACES * fires,
  };
}
const sumsOf = (...parts: UniqueSums[]): UniqueSums =>
  parts.reduce((acc, p) => mergeSums(acc, p), {});

/** A position white (80), a distance white (80), a generic (100); `gold` names its gold. */
const ofPosition = (id: string, position: Position, gold?: string): White => ({
  id,
  price: 80,
  position,
  ...(gold === undefined ? {} : { gold }),
});
const ofDistance = (id: string, distance: Distance, gold?: string): White => ({
  id,
  price: 80,
  distance,
  ...(gold === undefined ? {} : { gold }),
});
const generic = (id: string, gold?: string): White => ({
  id,
  price: 100,
  ...(gold === undefined ? {} : { gold }),
});

const runner = (over: Partial<Runner> = {}): Runner => ({
  id: "ada",
  home: "lead",
  second: "stalk",
  distances: ["mile"],
  kit: [],
  ...over,
});

/** The repertoire of one runner alone. */
function choose(
  whites: readonly White[],
  sums: UniqueSums,
  over: Partial<Runner> = {},
): Repertoire {
  const r = runner(over);
  const out = chooseRepertoires([r], whites, { [r.id]: sums })[r.id];
  if (!out) throw new Error("no repertoire");
  return out;
}

describe("rule 1: a white serves", () => {
  const w = [ofPosition("a", "lead")];
  const why = (sums: UniqueSums) => choose(w, sums).reasons.a;

  it("at 0.25 m on average, over the noise, fired in a quarter of the races", () => {
    expect(why(worth("a", "lead", 0.25, { fires: 0.25 }))).toBe("own");
  });

  it("not under any of the three", () => {
    expect(why(worth("a", "lead", 0.24))).toBe("few-metres");
    expect(why(worth("a", "lead", 2, { fires: 0.24 }))).toBe("few-fires");
    // ± 1.96 × 2 / √100 = 0.39 m over a mean of 0.3
    expect(why(worth("a", "lead", 0.3, { spread: 2 }))).toBe("noise");
    expect(why({})).toBe("silent");
  });

  it("says why by the position it was made for", () => {
    const out = choose([ofPosition("b", "stalk")], worth("b", "stalk", 0.1));
    expect(out.whites).toEqual([]);
    expect(out.reasons.b).toBe("few-metres");
  });
});

describe("rule 2: the kit", () => {
  const w = [
    ofPosition("kept", "lead", "kept-gold"),
    ofPosition("spent", "lead", "spent-gold"),
    ofDistance("mine", "mile", "mine-gold"),
    generic("wide", "wide-gold"),
    generic("plain"),
    generic("other"),
    generic("third"),
  ];
  // the three without a gold only bring her to five whites, clear of the minimum (rule 5)
  const served = sumsOf(
    worth("kept", "lead", 0.4),
    worth("spent", "lead", 0.1),
    ...["plain", "other", "third"].map((id) => worth(id, "lead", 9)),
  );

  it("keeps the approved whites that serve and swaps the one that does not", () => {
    const sums = sumsOf(served, worth("mine", "lead", 0.5), worth("wide", "lead", 3));
    const out = choose(w, sums, { kit: ["spent", "kept"] });
    // «wide» is worth more, but a family of her position or distance goes first
    expect(out.kit).toEqual(["kept", "mine"]);
    expect(out.reasons.kept).toBe("kit");
    expect(out.reasons.mine).toBe("kit-swap");
    expect(out.reasons.spent).toBe("few-metres");
  });

  it("takes any family with a gold when she has none of her own, the gold counted", () => {
    const whites = [...w, generic("rich", "rich-gold")];
    const sums = sumsOf(
      served,
      worth("wide", "lead", 1),
      worth("wide-gold", "lead", 1.5),
      worth("rich", "lead", 0.9),
      worth("rich-gold", "lead", 2),
    );
    expect(choose(whites, sums, { kit: ["kept", "spent"] }).kit).toEqual(["kept", "rich"]);
  });

  it("counts the gold between two families of her own too", () => {
    const whites = [...w, ofPosition("rare", "lead", "rare-gold")];
    const sums = sumsOf(
      served,
      worth("mine", "lead", 0.5),
      worth("rare", "lead", 0.4),
      worth("rare-gold", "lead", 1),
    );
    expect(choose(whites, sums, { kit: ["kept"] }).kit).toEqual(["kept", "rare"]);
  });

  it("counts a gold in her second position as 0.6 of its metres, and the white with it", () => {
    const family = (id: string, p: Position, white: number, gold: number) =>
      sumsOf(worth(id, p, white), worth(`${id}-gold`, p, gold));
    const swap = (...families: UniqueSums[]) =>
      choose(
        [...w, ...["one", "two"].map((id) => generic(id, `${id}-gold`))],
        sumsOf(served, ...families),
        { kit: ["kept"] },
      ).kit[1];
    // 0.6 × (0.5 + 2) = 1.5 m, over 0.6 × (0.9 + 1) = 1.14 and under 0.5 + 1.3 = 1.8 at home
    const one = family("one", "stalk", 0.5, 2);
    expect(swap(one, family("two", "stalk", 0.9, 1))).toBe("one");
    expect(swap(one, family("two", "lead", 0.5, 1.3))).toBe("two");
    // 2 + 1 = 3 m over 0.5 + 1.5 = 2: the better gold is not enough
    expect(swap(family("one", "lead", 0.5, 1.5), family("two", "lead", 2, 1))).toBe("two");
  });

  it("keeps a white that only serves in her second position", () => {
    const out = choose(w, worth("wide", "stalk", 0.5), { kit: ["wide"] });
    expect(out.kit).toEqual(["wide"]);
    expect(out.whites).toEqual(["wide"]);
  });
});

describe("rule 3: her own", () => {
  const six = ["a", "b", "c", "d", "e", "f"];

  it("takes the best five of her position and distances, her kit among them", () => {
    const whites = six.map((id, i) =>
      i % 2 === 0 ? ofPosition(id, "lead", `${id}-gold`) : ofDistance(id, "mile"),
    );
    // «a» is worth the least but is her kit; of the rest «b» is the one left out
    const sums = sumsOf(...six.map((id, i) => worth(id, "lead", 0.3 + i / 10)));
    const out = choose(whites, sums, { kit: ["a", "c"] });
    expect(out.whites).toEqual(["a", "c", "f", "e", "d"]);
    expect(out.reasons.b).toBe("own-full");
  });

  it("ranks them by their metres at home, though they give more in her second position", () => {
    const whites = [ofDistance("away", "mile"), ofDistance("here", "mile")];
    const sums = sumsOf(
      worth("away", "lead", 0.3),
      worth("away", "stalk", 2),
      worth("here", "lead", 0.5),
    );
    expect(choose(whites, sums).whites).toEqual(["here", "away"]);
  });

  it("then at most two that serve only in her second position", () => {
    const whites = [
      ofPosition("x", "stalk"),
      ofPosition("y", "stalk"),
      ofPosition("z", "stalk"),
      ofDistance("far", "long"),
    ];
    const sums = sumsOf(
      worth("x", "stalk", 0.3),
      worth("y", "stalk", 0.9),
      worth("z", "stalk", 0.6),
      worth("far", "stalk", 2),
    );
    const out = choose(whites, sums);
    expect(out.whites).toEqual(["y", "z"]);
    expect(out.reasons).toEqual({
      x: "second-full",
      y: "second",
      z: "second",
      far: "second-only",
    });
    // one of the two in her kit takes one of the two places
    expect(choose(whites, sums, { kit: ["x"] }).whites).toEqual(["x", "y"]);
  });

  it("never goes over eight with a kit of generics", () => {
    const own = ["a", "b", "c", "d", "e"];
    const whites = [
      generic("k1", "k1-gold"),
      generic("k2", "k2-gold"),
      ...own.map((id) => ofPosition(id, "lead")),
      ofPosition("x", "stalk"),
      ofPosition("y", "stalk"),
    ];
    const sums = sumsOf(
      ...["k1", "k2", ...own].map((id) => worth(id, "lead", 1)),
      worth("x", "stalk", 0.9),
      worth("y", "stalk", 0.8),
    );
    const out = choose(whites, sums, { kit: ["k1", "k2"] });
    expect(out.whites).toEqual(["k1", "k2", ...own, "x"]);
    // the list is full: she has only one of her second position
    expect(out.reasons.y).toBe("full");
  });
});

describe("rule 4: the rest", () => {
  it("fills up to eight with the generics that beat the average of the ten", () => {
    // both are worth more metres to «ada» in «all», but it is worth the same to everyone
    const whites = [generic("all"), generic("hers")];
    const ada = sumsOf(worth("all", "lead", 2), worth("hers", "lead", 1));
    const bea = sumsOf(worth("all", "lead", 2), worth("hers", "lead", 0));
    const out = chooseRepertoires([runner(), runner({ id: "bea" })], whites, { ada, bea });
    expect(out.ada?.whites).toEqual(["hers", "all"]);
    expect(out.ada?.reasons).toEqual({ all: "fill", hers: "fill" });
  });

  it("counts a metre in her second position as 0.6", () => {
    // over the 0.2 m floor of the average, 0.3 m there are × 0.9 and 0.36 m are × 1.08; «here» is
    // the average itself, × 1
    const order = (away: number) => {
      const sums = sumsOf(worth("away", "stalk", away), worth("here", "lead", 0.7));
      return choose([generic("away"), generic("here")], sums).whites;
    };
    expect(order(0.3)).toEqual(["here", "away"]);
    expect(order(0.36)).toEqual(["away", "here"]);
  });

  /** The order in which «ada» takes «g» and «h», worth to each runner what `sums` says. */
  const taken = (sums: Record<string, UniqueSums>) =>
    chooseRepertoires(
      Object.keys(sums).map((id) => runner({ id })),
      [generic("g"), generic("h")],
      sums,
    ).ada?.whites;

  it("takes the average as 0.2 m at least, and no more", () => {
    const h = { ada: worth("h", "lead", 0.95), bea: worth("h", "lead", 0.05) }; // × 1.9
    // on average 0.21 m: × 2 as it is, × 1.87 with a floor of 0.225
    const g = { ada: worth("g", "lead", 0.42), bea: worth("g", "lead", 0) };
    expect(taken({ ada: sumsOf(g.ada, h.ada), bea: sumsOf(g.bea, h.bea) })).toEqual(["g", "h"]);
    // on average 0.15 m: × 2 as it is, × 1.5 with the floor
    const low = { ada: worth("g", "lead", 0.3), bea: worth("g", "lead", 0) };
    expect(taken({ ada: sumsOf(low.ada, h.ada), bea: sumsOf(low.bea, h.bea) })).toEqual(["h", "g"]);
  });

  it("averages what it gives at home, a loss as nothing", () => {
    // «g» averages 2 / 3 with the loss as 0 (× 1.5; 1 / 3 and × 3 with it); «h» 0.5 (× 2)
    expect(
      taken({
        ada: sumsOf(worth("g", "lead", 1), worth("h", "lead", 1)),
        bea: sumsOf(worth("g", "lead", 1), worth("h", "lead", 0.5)),
        cya: sumsOf(worth("g", "lead", -1), worth("h", "lead", 0)),
      }),
    ).toEqual(["h", "g"]);
    // «g» averages 0.5 (× 2): what it gives «bea» in her second position is not in the average
    expect(
      taken({
        ada: sumsOf(worth("g", "lead", 1), worth("h", "lead", 1)),
        bea: sumsOf(worth("g", "stalk", 3), worth("h", "lead", 0.8)),
      }),
    ).toEqual(["g", "h"]);
  });

  it("stops at eight whites", () => {
    const whites = Array.from({ length: 9 }, (_, i) => generic(`g${8 - i}`));
    const out = choose(whites, sumsOf(...whites.map((w) => worth(w.id, "lead", 1))));
    // all worth the same: the tie goes by id
    expect(out.whites).toEqual(["g0", "g1", "g2", "g3", "g4", "g5", "g6", "g7"]);
    expect(out.reasons.g8).toBe("full");
  });

  it("puts no generic in more than six repertoires, the ones where it stands out most", () => {
    const ids = ["r0", "r1", "r2", "r3", "r4", "r5", "r6"];
    const out = chooseRepertoires(
      ids.map((id) => runner({ id })),
      [generic("g")],
      Object.fromEntries(ids.map((id, i) => [id, worth("g", "lead", 1 + i / 10)])),
    );
    expect(ids.filter((id) => out[id]?.whites.includes("g"))).toEqual(ids.slice(1));
    expect(out.r0?.reasons.g).toBe("cap");
    // the same to all seven: the last by id goes without
    const even = chooseRepertoires(
      ids.map((id) => runner({ id })).reverse(),
      [generic("g")],
      Object.fromEntries(ids.map((id) => [id, worth("g", "lead", 1)])),
    );
    expect(ids.filter((id) => even[id]?.whites.includes("g"))).toEqual(ids.slice(0, 6));
  });
});

describe("rule 5: the minimum", () => {
  const whites = [
    ofPosition("k1", "lead", "k1-gold"),
    ofPosition("k2", "lead", "k2-gold"),
    ofDistance("m1", "mile"),
    ofDistance("m2", "mile"),
    generic("g1"),
    generic("g2"),
  ];
  const weakKit = sumsOf(worth("k1", "lead", 0.2), worth("k2", "lead", 0.2, { fires: 0.1 }));
  const three = sumsOf(weakKit, ...["m1", "m2", "g1"].map((id) => worth(id, "lead", 0.5)));

  it("gives a repertoire under five its approved kit back, though it does not serve", () => {
    const out = choose(whites, three, { kit: ["k1", "k2"] });
    expect(out.kit).toEqual(["k1", "k2"]);
    expect(out.whites).toEqual(["m1", "m2", "g1", "k1", "k2"]);
    expect(out.reasons).toMatchObject({ k1: "minimum", k2: "minimum", g2: "silent" });
  });

  it("counts four as short: both whites of the kit come back", () => {
    const sums = sumsOf(three, worth("g2", "lead", 0.5));
    expect(choose(whites, sums, { kit: ["k1", "k2"] }).whites).toHaveLength(6);
  });

  it("keeps the white that had taken the place of one of the kit, out of the kit", () => {
    const swap = [...whites, ofPosition("in", "lead", "in-gold")];
    const out = choose(swap, sumsOf(weakKit, worth("in", "lead", 0.5)), { kit: ["k1", "k2"] });
    expect(out.kit).toEqual(["k1", "k2"]);
    expect(out.whites).toEqual(["in", "k1", "k2"]);
    expect(out.reasons.in).toBe("own");
  });

  it("leaves the kit out when she gets to five without it", () => {
    const more = [...whites, generic("g3")];
    const sums = sumsOf(three, worth("g2", "lead", 0.5), worth("g3", "lead", 0.5));
    const out = choose(more, sums, { kit: ["k1", "k2"] });
    expect(out.kit).toEqual([]);
    expect(out.whites).toHaveLength(5);
    expect(out.reasons).toMatchObject({ k1: "few-metres", k2: "few-fires" });
  });
});

describe("rule 6: the one she knows from the start", () => {
  const whites = [
    ofPosition("mine", "lead"),
    ofDistance("mile-a", "mile"),
    ofDistance("long-c", "long"),
    generic("g"),
  ];

  it("is the 80-point white of her position or an A distance closest to half a metre", () => {
    const sums = sumsOf(
      worth("mine", "lead", 0.9),
      worth("mile-a", "lead", 0.4),
      worth("long-c", "lead", 0.5), // not a distance of hers
      worth("g", "lead", 0.5), // a generic
    );
    expect(choose(whites, sums).knows).toEqual(["mile-a"]);
    // over 80 points it is not given away
    const dear = whites.map((w) => (w.id === "mile-a" ? { ...w, price: 100 } : w));
    expect(choose(dear, sums).knows).toEqual(["mine"]);
    // 0.06 m over is closer than 0.08 under
    const near = sumsOf(worth("mine", "lead", 0.56), worth("mile-a", "lead", 0.42));
    expect(choose(whites, near).knows).toEqual(["mine"]);
  });

  it("fires in half of the races", () => {
    const sums = sumsOf(
      worth("mine", "lead", 0.9, { fires: 0.5 }),
      worth("mile-a", "lead", 0.5, { fires: 0.49 }),
    );
    expect(choose(whites, sums).knows).toEqual(["mine"]);
  });

  it("is the one that fires the most when none gets there", () => {
    const sums = sumsOf(
      worth("mine", "lead", 0.9, { fires: 0.44 }),
      worth("mile-a", "lead", 0.5, { fires: 0.3 }),
    );
    expect(choose(whites, sums).knows).toEqual(["mine"]);
    expect(choose(whites, worth("mine", "stalk", 0.5)).knows).toEqual([]);
    // a tie goes by id, not by the place in the list
    const tie = sumsOf(
      worth("mine", "lead", 0.5, { fires: 0.3 }),
      worth("mile-a", "lead", 0.4, { fires: 0.3 }),
    );
    expect(choose(whites, tie).whites).toEqual(["mine", "mile-a"]);
    expect(choose(whites, tie).knows).toEqual(["mile-a"]);
  });
});

describe("what the rule reads from the content (v5)", () => {
  const ctx = seasonContext(getRuleset("v5"));

  it("prices the whites as the workshop does and names their golds", () => {
    const whites = new Map(whitesOf(ctx).map((w) => [w.id, w]));
    expect(whites.get("lead-kick")).toEqual({
      id: "lead-kick",
      price: 80,
      position: "lead",
      gold: "lead-kick-gold",
    });
    // sold at 80 by the v5's own table; its `cost` in the content is 70
    expect(whites.get("long-reserve")).toEqual({ id: "long-reserve", price: 80, distance: "long" });
    expect(whites.get("corner-carver")).toEqual({ id: "corner-carver", price: 100 });
    expect(whites.has("lead-kick-gold")).toBe(false);
    expect(whites.has("stoop-strike")).toBe(false);
    expect(whites.has("last-gasp")).toBe(false);
  });

  it("reads her positions, her A distances and her kit", () => {
    expect(runnerOf(ctx, "cernicala")).toMatchObject({
      id: "cernicala",
      home: "stalk",
      second: "lead",
      distances: ["medium"],
    });
    expect(runnerOf(ctx, "lanaria").second).toBeUndefined();
    // her repertoire's kit (ADR-0042), and her `skillKit` on a content without repertoires
    expect(runnerOf(ctx, "cernicala").kit).toEqual(["curve-breath", "medium-kick"]);
    const bare = { ...ctx, content: loadContent() };
    expect(runnerOf(bare, "cernicala").kit).toEqual(["stalk-break", "curve-breath"]);
  });
});

describe("the rule on the measure of 2026-12-23", () => {
  // [races, metres, squared metres, races fired] by Falconess, position and skill
  type Row = [number, number, number, number];
  const measure = JSON.parse(
    readFileSync(new URL("./__fixtures__/measure-v5.json", import.meta.url), "utf8"),
  ) as {
    runners: Runner[];
    whites: White[];
    sums: Record<string, Record<string, Record<string, Row>>>;
  };
  const sums = Object.fromEntries(
    Object.entries(measure.sums).map(([falconess, positions]) => {
      const out: UniqueSums = {};
      for (const [p, skills] of Object.entries(positions))
        for (const [id, [n, m, m2, act]] of Object.entries(skills))
          Object.assign(out, {
            [`n|${id}|p:${p}`]: n,
            [`m|${id}|p:${p}`]: m,
            [`m2|${id}|p:${p}`]: m2,
            [`act|${id}|p:${p}`]: act,
          });
      return [falconess, out];
    }),
  );
  const chosen = chooseRepertoires(measure.runners, measure.whites, sums);

  // the lists the owner approved: the known white, the kit, the rest
  it.each([
    [
      "alcotana",
      "lead-kick",
      ["lead-kick", "clean-start-v5"],
      ["lead-breath", "mile-kick", "stalk-breath", "stalk-kick", "hill-lungs", "gravity-friend"],
    ],
    [
      "azora",
      "medium-kick",
      ["closer-breath", "medium-kick"],
      ["closer-kick", "mile-kick", "stalk-breath", "stalk-kick", "second-wind", "water-skimmer"],
    ],
    [
      "caracara",
      "long-reserve",
      ["pack-breath", "curve-breath"],
      ["long-kick", "long-reserve", "lead-kick", "lead-breath", "clean-start-v5", "corner-carver"],
    ],
    [
      "cernicala",
      "medium-kick",
      ["curve-breath", "medium-kick"],
      ["stalk-breath", "stalk-kick", "mile-kick", "lead-breath", "lead-kick", "second-wind"],
    ],
    [
      "chimanga",
      "long-reserve",
      ["clean-start-v5", "curve-breath"],
      [
        "long-kick",
        "long-reserve",
        "corner-carver",
        "water-skimmer",
        "hill-lungs",
        "gravity-friend",
      ],
    ],
    [
      "eleonora",
      "long-kick",
      ["lead-kick", "curve-breath"],
      [
        "long-reserve",
        "lead-breath",
        "long-kick",
        "canyon-sense",
        "clean-start-v5",
        "water-skimmer",
      ],
    ],
    [
      "lanaria",
      "sprint-kick",
      ["closer-kick", "closer-breath"],
      ["mile-kick", "sprint-kick", "second-wind"],
    ],
    [
      "mixta",
      "medium-kick",
      ["medium-kick", "curve-breath"],
      [
        "pack-breath",
        "stalk-breath",
        "stalk-kick",
        "gravity-friend",
        "corner-carver",
        "hill-lungs",
      ],
    ],
    [
      "peregrina",
      "sprint-kick",
      ["clean-start-v5", "curve-breath"],
      ["mile-kick", "sprint-kick", "lead-kick", "lead-breath", "second-wind", "gravity-friend"],
    ],
    [
      "primilla",
      "medium-kick",
      ["medium-kick", "clean-start-v5"],
      ["stalk-breath", "stalk-kick", "mile-kick", "gravity-friend", "second-wind", "water-skimmer"],
    ],
  ])("gives %s the approved list", (id, known, kit, rest) => {
    const r = chosen[id];
    expect(r?.knows).toEqual([known]);
    expect([...(r?.kit ?? [])].sort()).toEqual([...kit].sort());
    expect([...(r?.whites ?? [])].sort()).toEqual([...kit, ...rest].sort());
  });

  it("gives every white of the workshop a reason, in or out", () => {
    expect(Object.keys(chosen)).toHaveLength(10);
    const inside = new Set(["kit", "kit-swap", "own", "second", "fill", "minimum"]);
    for (const { whites, reasons } of Object.values(chosen)) {
      expect(whites.length).toBeGreaterThanOrEqual(MIN_WHITES);
      expect(whites.length).toBeLessThanOrEqual(MAX_WHITES);
      expect(Object.keys(reasons).sort()).toEqual(measure.whites.map((w) => w.id).sort());
      expect([...whites].sort()).toEqual(
        Object.keys(reasons)
          .filter((id) => inside.has(reasons[id] ?? ""))
          .sort(),
      );
    }
  });

  it("does not depend on the order the Falconess or the whites come in", () => {
    const back = chooseRepertoires(
      [...measure.runners].reverse(),
      [...measure.whites].reverse(),
      sums,
    );
    expect(back).toEqual(chosen);
  });

  // ADR-0042: the lists the game plays. The order of the whites matters (which gold a bond teaches),
  // and the calendar puts the kit first; the rule leaves it last when it comes back by its point 5
  const kitFirst = (r: { kit: readonly string[]; whites: readonly string[] }) => [
    ...r.kit,
    ...r.whites.filter((w) => !r.kit.includes(w)),
  ];
  const v5 = seasonContext(getRuleset("v5"));
  const listed = (id: string): Listed | undefined => v5.content.getFalconess(id).repertoire;
  const TEN = [...v5.content.falconess.keys()].sort();

  it("is what the v5 calendar plays, every Falconess and white in its place", () => {
    expect(TEN).toEqual(Object.keys(chosen).sort());
    for (const id of TEN) {
      const r = chosen[id];
      if (!r) throw new Error(`no list for ${id}`);
      expect(listed(id), id).toEqual({ knows: r.knows[0], kit: r.kit, whites: kitFirst(r) });
    }
  });

  it("gives the same lists with the new kits as the approved ones", () => {
    const now = measure.runners.map((r) => runnerOf(v5, r.id));
    expect(now.map((r) => r.kit)).toEqual(measure.runners.map((r) => listed(r.id)?.kit));
    // four of them had another kit when they were measured
    expect(now.filter((r, i) => `${r.kit}` !== `${measure.runners[i]?.kit}`)).toHaveLength(4);
    const again = chooseRepertoires(now, measure.whites, sums);
    for (const id of TEN)
      for (const part of ["knows", "kit", "whites"] as const)
        expect(again[id]?.[part], `${id} ${part}`).toEqual(chosen[id]?.[part]);
  });

  it("is in the v5 only: v1 to v4 have no repertoire", () => {
    for (const v of ["v1", "v2", "v3", "v4"])
      for (const f of loadSeasonContent(v).falconess.values())
        expect(f.repertoire, `${v} ${f.id}`).toBeUndefined();
  });

  it("starts a season with the mark for each of the ten", () => {
    // `startSeason` rejects a list with a skill the ruleset retired
    for (const falconessId of TEN) {
      const start = withRepertoire(v5, {
        kind: "start",
        falconessId,
        hangar: [...REFERENCE_HANGAR],
        parents: [],
      });
      const s = newSeason(v5, `list-${falconessId}`, start);
      expect(s.repertoire, falconessId).toBe(true);
      expect(s.learnedSkills, falconessId).toContain(listed(falconessId)?.knows);
    }
  });

  it("is the copy the sim's repertoire tests play", () => {
    const copy = JSON.parse(
      readFileSync(
        new URL(
          "../../../../packages/sim/src/season/__fixtures__/repertoires.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as Record<string, Listed>;
    expect(Object.keys(copy).sort()).toEqual(TEN);
    for (const [id, r] of Object.entries(copy))
      expect({ ...r, whites: kitFirst(r) }, id).toEqual(listed(id));
  });
});
