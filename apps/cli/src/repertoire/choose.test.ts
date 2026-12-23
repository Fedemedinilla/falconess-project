import type { Distance, Position } from "@falconess/schema";
import { getRuleset } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { seasonContext } from "../args.js";
import { mergeSums, type UniqueSums } from "../unique/measure.js";
import {
  chooseRepertoires,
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
    // 0.3 m there are 0.18: under the 0.2 m floor of the average, so «away» goes last
    const sums = sumsOf(worth("away", "stalk", 0.3), worth("here", "lead", 0.7));
    expect(choose([generic("away"), generic("here")], sums).whites).toEqual(["here", "away"]);
  });

  it("stops at eight whites", () => {
    const whites = Array.from({ length: 9 }, (_, i) => generic(`g${i}`));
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
  });
});
