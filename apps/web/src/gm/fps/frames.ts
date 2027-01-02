/**
 * The sums of the frame meter (docs/design/medir-fluidez.md): from the time between one frame and
 * the next to what decides whether the race runs smoothly on a phone (D6 of
 * docs/design/carrera-grafica.md §9). It reads no clock and no page.
 */

/** Frames left out at the start: the race has just been put in place. */
export const WARM_FRAMES = 45;
/** A frame longer than this is a cut: the phone stopped the page, whether or not it said so. */
export const CUT_MS = 1500;
/** D6: the limits of the median and of the 95 %, and how much worse a later measurement may be. */
export const LIMITS = { median: 17, p95: 20, worse: 0.2 } as const;
/** Measurements in a row that D6 asks for. */
export const IN_A_ROW = 3;

/** The screens a phone has. 144 is only here so it is not taken for a 120 that loses none. */
const SCREENS = [144, 120, 90, 60] as const;
/** How far from a screen's frame another one is still that screen's: Safari tells whole ms. */
const NEAR_MS = 1.2;
/** The share of frames a screen needs to be the one: a few short ones follow any long frame. */
const ENOUGH = 0.1;
/** The most frames per second there is room for. */
const MOST_HZ = 240;

/** Where the race is: its two heaviest stretches have figures of their own. */
export const PART = { rest: 0, dive: 1, home: 2 } as const;
export type Part = (typeof PART)[keyof typeof PART];

/** The rate of the screen: the fastest one that enough of the frames belong to; 60 if none. */
export function refreshHz(ms: ArrayLike<number>): number {
  const votes = SCREENS.map(() => 0);
  for (let i = 0; i < ms.length; i++) {
    let best = -1;
    let off = NEAR_MS;
    SCREENS.forEach((hz, k) => {
      const d = Math.abs((ms[i] ?? 0) - 1000 / hz);
      if (d < off) [best, off] = [k, d];
    });
    if (best >= 0) votes[best] = (votes[best] ?? 0) + 1;
  }
  const k = votes.findIndex((n) => n > 0 && n >= ENOUGH * ms.length);
  return SCREENS[k] ?? 60;
}

export type Figures = {
  /** Frames counted. */
  readonly n: number;
  readonly median: number;
  readonly p95: number;
  readonly worst: number;
  /** Frames the screen could have shown and did not get. */
  readonly lost: number;
  /** Inside the limits of D6. */
  readonly ok: boolean;
};

export function figures(ms: ArrayLike<number>, hz: number): Figures {
  const n = ms.length;
  if (n === 0) return { n, median: 0, p95: 0, worst: 0, lost: 0, ok: false };
  const sorted = Float32Array.from(ms).sort();
  const at = (p: number) => sorted[Math.min(n - 1, Math.floor(p * n))] ?? 0;
  const median = at(0.5);
  const p95 = at(0.95);
  let lost = 0;
  for (const v of sorted) lost += Math.max(0, Math.round((v * hz) / 1000) - 1);
  return {
    n,
    median,
    p95,
    worst: at(1),
    lost,
    ok: median <= LIMITS.median && p95 <= LIMITS.p95,
  };
}

/** Why a measurement does not count. */
export type Bad =
  /** The page stopped for `ms`, and the browser did not say it. */
  | { readonly kind: "cut"; readonly ms: number }
  /** It was hidden (another app, a locked phone), and the browser said so. */
  | { readonly kind: "hidden" }
  | { readonly kind: "size" }
  | { readonly kind: "view" }
  /** The video card stopped drawing it, or another view took its place. */
  | { readonly kind: "drawer" }
  /** The race went out of sight, where the browser does not draw it. */
  | { readonly kind: "out" }
  /** The race did not move. */
  | { readonly kind: "still" };

export type Run = {
  /** What was measured (view, size): only equal ones are compared. */
  readonly key: string;
  /** When it ended, ms since 1970. */
  readonly at: number;
  readonly hz: number;
  readonly all: Figures;
  readonly dive: Figures;
  readonly home: Figures;
  readonly bad: Bad | null;
  /** Every frame at 30 per second: something outside the game holds it there. */
  readonly capped: boolean;
  /** It counts, and the whole and both stretches are inside the limits. */
  readonly pass: boolean;
};

/**
 * One measurement. Its two lists are made whole before the first frame, so a frame costs two writes
 * and nothing to collect afterwards.
 */
export class FrameLog {
  readonly #limit: number;
  readonly #ms: Float32Array;
  readonly #part: Uint8Array;
  #n = 0;
  #warm = WARM_FRAMES;
  #time = 0;
  #bad: Bad | null = null;

  constructor(limitMs: number) {
    this.#limit = limitMs;
    const room = Math.ceil((limitMs / 1000) * MOST_HZ) + 1;
    this.#ms = new Float32Array(room);
    this.#part = new Uint8Array(room);
  }

  /** Milliseconds measured so far. */
  get time(): number {
    return this.#time;
  }

  /** A frame that came `dt` ms after the one before. "cut": over, and it does not count. */
  add(dt: number, part: Part): "warm" | "run" | "done" | "cut" {
    if (dt > CUT_MS) this.spoil({ kind: "cut", ms: dt });
    if (this.#bad !== null) return "cut";
    if (this.#warm > 0) {
      this.#warm--;
      return "warm";
    }
    if (this.#n < this.#ms.length) {
      this.#ms[this.#n] = dt;
      this.#part[this.#n++] = part;
    }
    this.#time += dt;
    return this.#time >= this.#limit ? "done" : "run";
  }

  /** It does not count, and why; the first reason stays. */
  spoil(why: Bad): void {
    this.#bad ??= why;
  }

  result(key: string, at: number): Run {
    const ms = this.#ms.subarray(0, this.#n);
    const hz = refreshHz(ms);
    const of = (part: Part) =>
      figures(
        ms.filter((_, i) => this.#part[i] === part),
        hz,
      );
    const all = figures(ms, hz);
    const dive = of(PART.dive);
    const home = of(PART.home);
    return {
      key,
      at,
      hz,
      all,
      dive,
      home,
      bad: this.#bad,
      capped: all.median > 32 && all.median < 35 && all.p95 < 37,
      // a slow dive cannot hide behind the rest of the race
      pass: this.#bad === null && all.ok && [dive, home].every((f) => f.n === 0 || f.ok),
    };
  }
}

export type Trend = {
  /** Measurements that count, up to three. */
  readonly n: number;
  /** The worst change of a later one against the first, median or 95 %: 0.2 is 20 % slower. */
  readonly worse: number;
  readonly verdict: "pass" | "fail" | "missing";
};

/** D6 over the last three measurements of `key` that count. */
export function trend(runs: readonly Run[], key: string): Trend {
  const three = runs.filter((r) => r.key === key && r.bad === null).slice(-IN_A_ROW);
  const [first, ...later] = three;
  if (first === undefined) return { n: 0, worse: 0, verdict: "missing" };
  const changes = later.flatMap((r) => [
    r.all.median / first.all.median - 1,
    r.all.p95 / first.all.p95 - 1,
  ]);
  const worse = changes.length === 0 ? 0 : Math.max(...changes);
  const bad = worse > LIMITS.worse + 1e-6 || three.some((r) => !r.pass);
  return {
    n: three.length,
    worse,
    verdict: bad ? "fail" : three.length < IN_A_ROW ? "missing" : "pass",
  };
}
