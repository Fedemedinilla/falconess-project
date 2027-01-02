import {
  type CameraMode,
  type ClockState,
  clockStateAt,
  demoRace,
  drawnHeight,
  drawnLateral,
  drawnMetres,
  drawRunners,
  flightModel,
  footMetres,
  footRow,
  presentationClock,
  project,
  type RaceCamera,
  RUNNER_PX,
  type RunnerDraw,
  type RunnerKit,
  raceStage,
  runnerDraws,
  runnersPlan,
  shotCamera,
  shotPlan,
  trackPath,
  trackPoint,
} from "@falconess/race-view";
import { RaceArtSheets, type RaceEntry } from "@falconess/schema";
import {
  CURRENT_RULESET,
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  simulateRace,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { seasonContent } from "../../content/load";
import { sprintDemo } from "../../gm/demo";
import { runnerLook } from "./look";
import { readPackage } from "./testing/package";

const sheets = RaceArtSheets.parse(readPackage("sheets.json"));
const content = seasonContent(CURRENT_RULESET.version);
const engine = { generateField, freezeEntry, neutralFixtureEntry, simulateRace };
/** The phone upright and lying down. */
const TALL = { width: 234, height: 507, top: 44 };
const WIDE = { width: 609, height: 281, top: 30 };
/** The drawings of the package, counted in px per unit: 2.8 units stand up. */
const UNIT = 1 / 2.8;

const wears = ({ falconessId, frameId }: RaceEntry): RunnerKit => {
  const frame = content.frames.get(frameId);
  if (!frame) throw new Error(frameId);
  return runnerLook(sheets, { falconessId, frame });
};

function race(falconessId: string, course: string, n: number) {
  const ctx = { ruleset: CURRENT_RULESET, content };
  // Peregrina's in the Sprint are the Demo's: the recorded ones
  const { name, log, player } =
    falconessId === "peregrina" && course === "sprint"
      ? sprintDemo(n)
      : demoRace(engine, ctx, falconessId, course, n);
  const model = flightModel(log);
  if (!model) throw new Error(name);
  return { name, model, path: trackPath(log.geometry), player, kits: log.entries.map(wears) };
}
type Race = ReturnType<typeof race>;
const sprint = race("peregrina", "sprint", 7100);
const races = [
  sprint,
  race("peregrina", "sprint", 19028),
  race("caracara", "open-sky", 1),
  race("cernicala", "ridge", 2),
  race("peregrina", "canyon", 4),
];

type Shown = { followed?: number; mode?: CameraMode; size?: typeof TALL };
/** A race set to be drawn, with the kits, the package and the camera one wants. */
function film(r: Race, shown: Shown = {}, kits = r.kits, pack = sheets) {
  const { followed = r.player, mode = "follow", size = TALL } = shown;
  const stage = raceStage(r.model, r.path, r.player, followed);
  const shots = shotPlan(stage, mode);
  const plan = runnersPlan(stage, pack, kits, r.player);
  const clock = presentationClock(r.model, {
    ...{ lane: followed, playerLane: r.player, skills: [], pace: "normal", speed: 1 },
    ...{ slow: true, reduced: false },
  });
  const draws = runnerDraws(plan);
  const seen = (state: ClockState, out = draws) => {
    const cam = shotCamera(shots, state, size, size.width > size.height);
    return { row: state.row, cam, draws: drawRunners(plan, cam, state.row, out) };
  };
  const at = (t: number, out = draws) => seen(clockStateAt(clock, t), out);
  return { stage, plan, clock, at, size, rowAt: (row: number) => seen({ ...STILL, row }) };
}
/** The four pictures there are: two cameras, upright and lying down. */
const FOUR: readonly Shown[] = (["follow", "tv"] as const).flatMap((mode) =>
  [TALL, WIDE].map((size) => ({ mode, size })),
);
type Film = ReturnType<typeof film>;

/** Every `1 / rate` seconds of the race. */
function* frames(f: Film, rate = 10) {
  for (let i = 0; i / rate < f.clock.duration; i++) yield f.at(i / rate);
}
const copy = (list: readonly RunnerDraw[]) =>
  structuredClone(list.map((d) => ({ ...d, shadow: [...d.shadow] })));
const hers = (list: readonly RunnerDraw[], lane: number) => {
  const d = list.find((q) => q.lane === lane);
  if (!d) throw new Error(`no lane ${lane}`);
  return d;
};

/** Where footfall `d.step` is on the screen: the drawing must have its foot there. */
function footOnScreen(f: Film, cam: RaceCamera, row: number, d: RunnerDraw): [number, number] {
  const { stage } = f;
  const r = f.plan.runners[d.lane];
  if (!r) throw new Error("no runner");
  const here = trackPoint(
    stage.path,
    drawnMetres(stage, d.lane, row),
    drawnLateral(stage, d.lane, row),
  );
  const perMetre = cam.focal / project(cam, here.x, here.y, here.z)[2];
  const out = (sheets.gait.footLateral * d.size * r.tall * UNIT) / perMetre;
  const across = drawnLateral(stage, d.lane, footRow(r.gait, d.step)) - d.foot * out;
  const p = trackPoint(stage.path, footMetres(r.gait, d.step), across);
  const [x, y] = project(cam, p.x, p.y, p.z);
  return [x, y];
}

/** The package with every view in every size: the drawings repeat, only the sizes matter. */
function everySize() {
  const frames = { ...sheets.frames };
  for (const [key, any] of Object.entries(sheets.frames)) {
    const [body, view] = key.split("/");
    for (let t = 0; t < sheets.tiers.length; t++) frames[`${body}/${view}/${t}`] ??= any;
  }
  return { ...sheets, frames };
}

/** Px on the screen of a place `up` metres over hers, the soles of her flight by default. */
function spot(f: Film, cam: RaceCamera, lane: number, row: number, up?: number) {
  const { stage } = f;
  const [s, v] = [drawnMetres(stage, lane, row), drawnLateral(stage, lane, row)];
  const p = trackPoint(stage.path, s, v, up ?? drawnHeight(stage, lane, row));
  return project(cam, p.x, p.y, p.z);
}

describe("the runners of the pixel view", () => {
  it("the same instant gives the same list, played, sought or rewound, in a list used or new", () => {
    const f = film(sprint);
    const times = Array.from({ length: 140 }, (_, i) => (i * f.clock.duration) / 139);
    const played = times.map((t) => copy(f.at(t).draws.list));
    const missing = times.map((t) => f.at(t).draws.missing);
    const other = film(sprint);
    for (let i = 0; i < times.length; i++) {
      const k = (i * 89 + 31) % times.length;
      const t = times[k] ?? 0;
      expect(copy(other.at(t).draws.list)).toEqual(played[k]);
      expect(other.at(t).draws.missing).toBe(missing[k]);
      expect(copy(other.at(t, runnerDraws(other.plan)).draws.list)).toEqual(played[k]);
    }
  });

  it("writes in the list it is given, without making another", () => {
    const f = film(sprint);
    const out = runnerDraws(f.plan);
    const before = [...out.list].sort((a, b) => a.lane - b.lane);
    const shadows = before.map((d) => d.shadow);
    for (const t of [1, 20, 46, 60]) expect(f.at(t, out).draws).toBe(out);
    const after = [...out.list].sort((a, b) => a.lane - b.lane);
    after.forEach((d, i) => {
      expect(d).toBe(before[i]);
      expect(d.shadow).toBe(shadows[i]);
    });
  });

  it("every drawing is one of the package, and the farthest goes first", () => {
    for (const [i, r] of races.entries()) {
      const f = film(r, FOUR[i % 4]);
      for (const { row, draws } of frames(f, 15)) {
        const { list } = draws;
        expect(new Set(list.map((d) => d.lane)).size).toBe(8);
        list.forEach((d, i) => {
          const what = `${r.name} ${row} lane ${d.lane} ${d.pose}${d.index}`;
          if (i > 0 && d.depth > (list[i - 1]?.depth ?? 0)) expect.fail(`order: ${what}`);
          if (!d.shown) return;
          const body = sheets.frames[`${d.kit.body}/${d.view}/${d.tier}`];
          if (body?.[d.pose]?.[d.index] !== d.frame) expect.fail(what);
          if (!Number.isInteger(d.x) || !Number.isInteger(d.y)) expect.fail(`px: ${what}`);
        });
      }
    }
  });

  it("a foot on the ground stays where it fell", () => {
    let planted = 0;
    let worst = 0;
    for (const [i, r] of races.entries()) {
      const f = film(r, FOUR[i % 4]);
      for (const { row, cam, draws } of frames(f, 15))
        for (const d of draws.list) {
          if (!d.shown || d.foot === 0) continue;
          planted++;
          const [x, y] = footOnScreen(f, cam, row, d);
          const ball = d.foot < 0 ? 8 : 10;
          const dx = d.x + (d.frame[ball] ?? 0) / sheets.points.scale - x;
          const dy = d.y + (d.frame[ball + 1] ?? 0) / sheets.points.scale - y;
          worst = Math.max(worst, Math.sqrt(dx * dx + dy * dy));
        }
    }
    expect(planted).toBeGreaterThan(5000);
    // half a px each way: what rounding to whole px costs, and nothing else
    expect(worst).toBeLessThan(Math.SQRT1_2 + 1e-6);
  });

  it("her body goes with her, and does not jump when the pose changes", () => {
    const strides = new Map<string, Set<number>>();
    for (const r of [sprint, races[3]]) {
      if (!r) throw new Error("no race");
      const f = film(r);
      let was: { x: number; y: number; size: number; view: string; lands: boolean } | null = null;
      for (const { row, cam, draws } of frames(f, 60)) {
        const d = hers(draws.list, r.player);
        const [sx, sy] = spot(f, cam, r.player, row);
        const x = d.x + (d.frame[6] ?? 0) / sheets.points.scale - sx;
        const y = d.y + (d.frame[7] ?? 0) / sheets.points.scale - sy;
        const run = /^[ac][LR]$/.test(d.pose);
        // only into and out of a landing: there are no drawings between the two
        const lands = /^(stoop|pull|lunge|point)$/.test(d.pose);
        const now = { x, y, size: d.size, view: d.view, lands };
        const what: string = `${r.name} ${row} ${d.pose}${d.index}: ${x} ${y}`;
        if (Math.abs(x) > d.size / 2 || Math.abs(y) > d.size) expect.fail(what);
        if (was?.size === now.size && was.view === now.view) {
          const jump = Math.sqrt((x - was.x) ** 2 + (y - was.y) ** 2);
          if (jump > (lands || was.lands ? 14 : 8)) expect.fail(`${jump} px, ${what}`);
        }
        was = now;
        if (run) strides.set(d.pose, (strides.get(d.pose) ?? new Set()).add(d.index));
      }
    }
    // and her legs go through every drawing of the run
    expect(strides.get("aL")?.size).toBe(sheets.gait.airs);
    expect(strides.get("cR")?.size).toBe(sheets.gait.contacts);
  });

  it("the shadow is on the turf under her, smaller the higher she flies", () => {
    const f = film(sprint);
    const wide = new Map<boolean, number[]>([
      [true, []],
      [false, []],
    ]);
    for (const { row, cam, draws } of frames(f)) {
      const d = hers(draws.list, sprint.player);
      if (!d.shadowShown) continue;
      const q = d.shadow;
      const mean = (i: number) =>
        ((q[i] ?? 0) + (q[i + 2] ?? 0) + (q[i + 4] ?? 0) + (q[i + 6] ?? 0)) / 4;
      const [x, y, depth] = spot(f, cam, sprint.player, row, 0);
      expect(Math.abs(mean(0) - x), `row ${row}`).toBeLessThan(8);
      expect(Math.abs(mean(1) - y), `row ${row}`).toBeLessThan(5);
      const height = drawnHeight(f.stage, sprint.player, row);
      if (height > 0 && height < 40) continue;
      if (d.effect === "hop") continue;
      // along the track, against a metre of the track there and the size she is drawn
      const s = drawnMetres(f.stage, sprint.player, row) + 1;
      const p = trackPoint(f.stage.path, s, drawnLateral(f.stage, sprint.player, row));
      const [mx, my] = project(cam, p.x, p.y, p.z);
      const long = Math.hypot((q[2] ?? 0) - (q[0] ?? 0), (q[3] ?? 0) - (q[1] ?? 0));
      const metres = long / Math.hypot(mx - x, my - y);
      wide.get(height > 0)?.push((metres * cam.focal) / depth / d.size);
    }
    const middle = (high: boolean) => {
      const all = (wide.get(high) ?? []).sort((a, b) => a - b);
      expect(all.length).toBeGreaterThan(20);
      return all[all.length >> 1] ?? 0;
    };
    expect(middle(true) / middle(false)).toBeLessThan(0.85);
  });

  it("a hop is a low flight that goes forward, not a jump", () => {
    const f = film(sprint);
    const lane = sprint.player;
    const hops = sprint.model.tracks[lane]?.hops ?? [];
    expect(hops.length).toBe(4);
    for (const [from] of hops) {
      const seen: string[] = [];
      const flame: number[] = [];
      const high: number[] = [];
      for (let k = -0.5; k < 8.95; k += 0.1) {
        const row = from + k;
        const { cam, draws } = f.rowAt(row);
        const d = hers(draws.list, lane);
        seen.push(d.pose);
        if (k >= 0) expect(d.effect).toBe("hop");
        flame.push(d.flameLength / d.size);
        if (!d.pose.startsWith("dash")) continue;
        const p = trackPoint(
          f.stage.path,
          drawnMetres(f.stage, lane, row),
          drawnLateral(f.stage, lane, row),
        );
        const [, y] = project(cam, p.x, p.y, p.z);
        high.push((y - d.y - (d.frame[5] ?? 0) / sheets.points.scale) / d.size);
      }
      expect(seen[0]).toBe("pR");
      // a glow before the push, the flame right after it, and it dies out before she lands
      const full = Math.max(...flame);
      expect(flame[0]).toBeGreaterThan(0);
      expect(flame[0]).toBeLessThan(full / 5);
      expect(flame[20]).toBeGreaterThan(full / 2);
      expect(flame.at(-1)).toBeLessThan(full / 4);
      expect([...new Set(seen)].map((p) => p.replace(/^dash.*/, "dash"))).toEqual(
        expect.arrayContaining(["pR", "ign", "dash", "settle", "tL"]),
      );
      expect(high.length).toBeGreaterThan(40);
      // her soles, in parts of her height: a little over a third at most, and flat for most of the way
      expect(Math.max(...high)).toBeLessThan(0.37);
      expect(high.filter((h) => h > 0.14).length / high.length).toBeGreaterThan(0.8);
    }
  });

  const sizes = sheets.tiers.map((t) => t * sheets.size);
  const nearest = (px: number) =>
    sizes.reduce((a, b) => (Math.abs(Math.log(px / b)) < Math.abs(Math.log(px / a)) ? b : a));

  it("draws each one at the size of the approved videos for how close she is", () => {
    expect(RUNNER_PX.player).toEqual([24, 36, 38, 45, 58]);
    const between = (px: number, [a, b]: readonly number[], [p, q]: readonly number[]) =>
      (p ?? 0) + ((px - (a ?? 0)) / ((b ?? 0) - (a ?? 0))) * ((q ?? 0) - (p ?? 0));
    const seen = { player: new Set<number>(), rival: new Set<number>() };
    for (const shown of FOUR)
      for (const followed of [sprint.player, (sprint.player + 1) % 8]) {
        const f = film(sprint, { ...shown, followed }, sprint.kits, everySize());
        for (const { row, cam, draws } of frames(f, 4))
          for (const d of draws.list) {
            if (!d.shown) continue;
            const who = d.lane === sprint.player ? "player" : "rival";
            const { scale, [who]: px } = RUNNER_PX;
            // px that a drawn metre takes up where she is, inside the table
            const near = Math.min(Math.max(cam.focal / d.depth, scale[0]), scale[4]);
            const i = Math.max(0, scale.findIndex((s) => s >= near) - 1);
            const want = between(near, scale.slice(i, i + 2), px.slice(i, i + 2));
            if (d.size !== nearest(want)) expect.fail(`${row} ${d.lane}: ${d.size}, not ${want}`);
            seen[who].add(Math.round(d.size));
          }
      }
    expect([...seen.player].sort()).toEqual([30, 37, 45, 56]);
    expect([...seen.rival].sort()).toEqual([24, 30, 37, 45]);
  });

  it("whoever the player is, she is never smaller than a rival beside her, Peregrina included", () => {
    const peregrina = sprint.kits[sprint.player];
    if (!peregrina) throw new Error("no kit");
    for (const [i, id] of ["peregrina", "caracara", "cernicala"].entries()) {
      const r = race(id, "sprint", 7100);
      const rival = (r.player + 1) % 8;
      const kits = r.kits.map((k, l) => (l === rival ? peregrina : k));
      // Caracara and Cernícala lack sizes in the package of the Demo: here the rule is what matters
      const f = film(r, FOUR[i], kits, everySize());
      // the camera stops past the line and lets her go
      const line = r.model.tracks[r.player]?.events.find((e) => e.kind === "finish")?.tick ?? 0;
      for (const { row, draws } of frames(f)) {
        if (row > line) continue;
        const her = hers(draws.list, r.player);
        expect(her, `${id} ${row}`).toMatchObject({ shown: true, sizeMissing: false });
        expect(her.x, `${id} ${row}`).toBeGreaterThan(0);
        expect(her.x, `${id} ${row}`).toBeLessThan(f.size.width);
        for (const d of draws.list)
          if (d.depth > her.depth - 1 && d.size > her.size) expect.fail(`${id} ${row} ${d.lane}`);
      }
    }
  });

  it("gives way to the nearest size there is, and counts it", () => {
    const { frames: all, ...rest } = sheets;
    const without = Object.entries(all).filter(([k]) => !k.startsWith("peregrina/low/2"));
    const poor = { ...rest, frames: Object.fromEntries(without) };
    const full = film(sprint).at(10);
    expect(hers(full.draws.list, sprint.player)).toMatchObject({ tier: 2, sizeMissing: false });
    const less = film(sprint, {}, sprint.kits, poor).at(10);
    expect(hers(less.draws.list, sprint.player)).toMatchObject({ tier: 1, sizeMissing: true });
    expect(less.draws.missing).toBe(full.draws.missing + 1);
  });

  it("takes the sizes the package brings, not the ones of today", () => {
    // the real one lacks a few on purpose, one in twenty-five at most: with all, nobody goes without
    const whole = film(sprint, {}, sprint.kits, everySize());
    let missing = 0;
    for (const { draws } of frames(whole)) missing += draws.missing;
    expect(missing).toBe(0);
    for (const shown of FOUR)
      for (const r of races.slice(0, 2)) {
        let [lacked, drawn] = [0, 0];
        for (const { draws } of frames(film(r, shown))) {
          lacked += draws.missing;
          drawn += draws.list.filter((d) => d.shown).length;
        }
        expect(lacked / drawn, `${r.name} ${JSON.stringify(shown)}`).toBeLessThan(0.04);
      }

    // other sizes, without the 0.43 that no body brings, and a name of its own for each
    const keep = [0, 1, 2, 3];
    const fewer = Object.entries(sheets.frames).flatMap(([key, v]) => {
      const [body, view, tier] = key.split("/");
      const t = keep.indexOf(Number(tier));
      return t < 0 ? [] : [[`${body}/${view}/${t}`, v] as const];
    });
    const tiers = keep.map((t) => sheets.tiers[t] ?? 0);
    const pack = { ...sheets, tiers, frames: Object.fromEntries(fewer) };
    const a = film(sprint).at(40).draws.list;
    const b = film(sprint, {}, sprint.kits, pack).at(40).draws.list;
    expect(b.map((d) => d.size)).toEqual(a.map((d) => d.size));
    expect(b.map((d) => d.frame)).toEqual(a.map((d) => d.frame));
  });

  it("body, wing, run, dive, fire and palette come apart", () => {
    const lane = sprint.player;
    const mine = sprint.kits[lane];
    if (!mine) throw new Error("no kit");
    const dressed = (kit: Partial<RunnerKit>) => {
      const kits = sprint.kits.map((k, i) => (i === lane ? { ...mine, ...kit } : k));
      return film(sprint, { mode: "tv" }, kits);
    };
    // each body of the package lives through the whole race, in any wing, run and dive
    const ids = (table: object) => Object.keys(table);
    for (const [i, body] of ids(sheets.bodies).entries()) {
      const pick = (table: object) => ids(table)[i % ids(table).length] ?? "";
      const [wing, run, dive] = [pick(sheets.drawnWings), pick(sheets.runs), pick(sheets.dives)];
      const f = dressed({ body, wing, run, dive });
      for (const { draws } of frames(f, 4)) {
        const d = hers(draws.list, lane);
        if (d.shown) expect(d.frame.length).toBeGreaterThan(4);
      }
    }
    // the clothes never move her, and the paint changes nothing else
    const t = 46;
    const was = hers(dressed({}).at(t).draws.list, lane);
    const body = hers(dressed({ body: "caracara", run: "lope" }).at(t).draws.list, lane);
    expect([body.depth, body.effect]).toEqual([was.depth, was.effect]);
    expect(body.frame).not.toBe(was.frame);
    const paint = { palette: "caracara", fire: "verde" };
    const painted = hers(dressed(paint).at(t).draws.list, lane);
    expect(painted).toEqual({ ...was, kit: { ...mine, ...paint } });
  });

  it("each dive has its landing and its way out, on whoever wears it", () => {
    const burns: number[] = [];
    for (const [id, look] of Object.entries(sheets.looks)) {
      const kit = { ...look, palette: look.body };
      const kits = sprint.kits.map((k, i) => (i === sprint.player ? kit : k));
      const seen = new Set<string>();
      const long: number[] = [];
      for (const { draws } of frames(film(sprint, { mode: "tv" }, kits), 30)) {
        const d = hers(draws.list, sprint.player);
        if (d.effect === "dive") expect(d.tilt).toBeLessThan(0);
        if (d.effect === "surge") {
          expect(d.kit.dive).toBe(look.dive);
          long.push(d.flameLength / d.size / (sheets.drawnWings[look.wing]?.flame[0] ?? 1));
        }
        if (["lunge", "stomp", "point", "skid"].includes(d.pose)) seen.add(d.pose);
      }
      expect([...seen], id).toEqual([sheets.dives[look.dive]?.landing]);
      burns.push(Math.max(...long));
    }
    const [peregrina = 0, ...others] = burns;
    expect(others.length).toBe(2);
    expect(peregrina).toBeGreaterThan(Math.max(...others));
  });

  it("sees her from ahead in the close shots of the upright phone, and from under in the sky", () => {
    const views = new Map<string, Set<string>>();
    for (const shown of FOUR) {
      const seen = new Set<string>();
      for (const { draws } of frames(film(sprint, shown)))
        seen.add(hers(draws.list, sprint.player).view);
      views.set(`${shown.mode} ${shown.size === WIDE ? "wide" : "tall"}`, seen);
    }
    for (const [name, seen] of views) {
      expect(seen.has("low"), name).toBe(true);
      expect(seen.has("under"), name).toBe(true);
      expect(seen.has("front"), name).toBe(name.endsWith("tall"));
      expect(seen.has("mid"), name).toBe(name.startsWith("tv"));
    }
  });

  it("a wing that folds opens and closes by halves: in a flight, whatever the camera", () => {
    const running = /^(?:[ac][LR]|pR|tL)$/;
    let halves = 0;
    for (const [n, r] of races.entries()) {
      // the seven rivals with Shiden, the one wing that runs folded; the player keeps hers
      const kits = r.kits.map((k, i) =>
        i === r.player ? k : { ...k, body: "rival-mohawk", wing: "shiden" },
      );
      const was: string[] = [];
      for (const { row, draws } of frames(film(r, FOUR[n % 4], kits), 60))
        for (const d of draws.list) {
          const before = was[d.lane] ?? "";
          was[d.lane] = d.shown ? d.pose : "";
          if (!d.shown) continue;
          const what = `${r.name} ${row} lane ${d.lane}: ${before} to ${d.pose}`;
          if (d.pose === "low" && running.test(before)) expect.fail(what);
          if (before === "low" && running.test(d.pose)) expect.fail(what);
          if (d.pose === "take" && before !== "take") {
            // the other one is not in the package
            expect(d.index, what).toBe(1);
            halves++;
          }
        }
    }
    expect(halves).toBeGreaterThan(40);
  });

  it("who loses her nerve at the end of a dive dives too, without the push", () => {
    const r = race("peregrina", "sprint", 5);
    const events = r.model.tracks[r.player]?.events ?? [];
    const end = events.find((e) => e.kind === "touchdown" && e.cause === "nerve")?.tick ?? -1;
    const start = events.filter((e) => e.kind === "diveStart" && e.tick < end).at(-1);
    if (start?.kind !== "diveStart") throw new Error("nobody lost her nerve");
    expect([start.cause, start.fromBand >= 2]).toEqual(["plan", true]);
    const f = film(r);
    for (let row = start.tick + 1; row < end + 8; row += 0.5) {
      const d = hers(f.rowAt(row).draws.list, r.player);
      const dives = row < end + 1;
      expect(d.effect, `row ${row}`).toBe(dives ? "dive" : "none");
      if (dives) expect(["stoop", "pull"]).toContain(d.pose);
    }
  });

  it("who comes down from the lowest band does not dive", () => {
    const low = races[2];
    if (!low) throw new Error("no race");
    const events = low.model.tracks[low.player]?.events ?? [];
    expect(events.some((e) => e.kind === "touchdown" && e.cause === "plan")).toBe(true);
    expect(events.some((e) => e.kind === "dive")).toBe(false);
    for (const { draws } of frames(film(low), 30)) {
      const d = hers(draws.list, low.player);
      if (d.pose === "stoop" || d.effect === "dive" || d.effect === "surge") expect.fail(d.pose);
    }
  });

  it("says who is out of the picture, and draws nothing burning on who only runs", () => {
    const f = film(sprint);
    let out = 0;
    for (const { row, draws } of frames(f))
      for (const d of draws.list) {
        const [, , w = 0, h = 0] = d.frame;
        const inside = d.x < 234 && d.x + w > 0 && d.y < 507 && d.y + h > 0;
        if (d.shown) expect(inside).toBe(true);
        else out++;
        if (d.effect === "none") expect(d.flameLength).toBe(0);
        if (!d.shown || drawnHeight(f.stage, d.lane, row) > 0) continue;
        expect(["none", "hop", "surge"]).toContain(d.effect);
      }
    expect(out).toBeGreaterThan(50);
  });
});

/** An instant without pause nor shake. */
const STILL = { slow: false, skill: null, impact: false, shake: 0, shakeAmp: 0 };
