import {
  boltsOf,
  drawRunners,
  flightModel,
  raceStage,
  runnerDraws,
  runnersPlan,
  shotCamera,
  shotPlan,
  trackPath,
} from "@falconess/race-view";
import { RaceArtSheets } from "@falconess/schema";
import { CURRENT_RULESET } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { simContext } from "../../content/load";
import { looksOf } from "../art/look";
import { readPackage } from "../art/testing/package";
import { DEMO_RACES } from "../demo";
import { addRunners, Batch, PALETTE, PICTURE_SIZE, palettesOf, VEIL_SIZE } from "./runners";
import { PICTURE } from "./shaders";

const sheets = RaceArtSheets.parse(readPackage("sheets.json"));
const ctx = simContext(CURRENT_RULESET.version);
const { log, player } = DEMO_RACES[7100]();
const model = flightModel(log);
if (model === null) throw new Error("no flights");
const path = trackPath(log.geometry);
const stage = raceStage(model, path, player);
const looks = looksOf(sheets, log, ctx.content.frames);
const crew = runnersPlan(stage, sheets, looks, player);
const shots = shotPlan(stage, "tv");
const SIZE = { width: 234, height: 507, top: 44 };
const ROOM = { pictures: 1024, veils: 768 };

const pictures = new Batch(ROOM.pictures, PICTURE_SIZE);
const veils = new Batch(ROOM.veils, VEIL_SIZE);
const draws = runnerDraws(crew);
const STILL = { slow: false, skill: null, impact: false, shake: 0, shakeAmp: 0 };

function at(row: number, shake: readonly [number, number] = [0, 0]) {
  const cam = shotCamera(shots, { row, ...STILL }, SIZE, false);
  const { list } = drawRunners(crew, cam, row, draws);
  pictures.count = 0;
  veils.count = 0;
  addRunners(pictures, veils, { path, stage, sheets, followed: player }, cam, row, list, shake);
  const all = Array.from({ length: pictures.count }, (_, i) =>
    Array.from(pictures.data.subarray(i * PICTURE_SIZE, (i + 1) * PICTURE_SIZE)),
  );
  const of = (kind: number) => all.filter((p) => p[5] === kind);
  return {
    list,
    all,
    drawings: of(PICTURE.drawing),
    rims: of(PICTURE.rim),
    flames: of(PICTURE.flame),
  };
}
const rows = Array.from({ length: Math.floor(model.rows / 3) }, (_, i) => i * 3);

describe("the runners in the lists of the video card", () => {
  it("every one in the picture is a drawing of the sheet, never stretched, nearest in front", () => {
    for (const row of rows) {
      const { list, drawings } = at(row);
      const shown = list.filter((d) => d.shown);
      expect(drawings, `row ${row}`).toHaveLength(shown.length);
      let depth = Number.POSITIVE_INFINITY;
      shown.forEach((d, i) => {
        const [x, y, w, h, z = 0, , , palette, nx, ny, place = 0, size = 0] = drawings[i] ?? [];
        expect([x, y, w, h, palette]).toEqual([
          d.x + 0,
          d.y + 0,
          d.frame[2],
          d.frame[3],
          d.lane * 2,
        ]);
        expect([nx, ny]).toEqual([x, y]);
        expect([place % 4096, Math.floor(place / 4096)]).toEqual(d.frame.slice(0, 2));
        expect([size % 256, Math.floor(size / 256)]).toEqual(d.frame.slice(2, 4));
        expect(z).toBeLessThan(depth);
        depth = z;
      });
    }
  });

  it("all of it fits with room to spare, and no number is broken", () => {
    const most = { pictures: 0, veils: 0 };
    for (const row of rows) {
      at(row);
      most.pictures = Math.max(most.pictures, pictures.count);
      most.veils = Math.max(most.veils, veils.count);
      expect(pictures.data.subarray(0, pictures.count * PICTURE_SIZE).every(Number.isFinite)).toBe(
        true,
      );
      expect(veils.data.subarray(0, veils.count * VEIL_SIZE).every(Number.isFinite)).toBe(true);
    }
    expect(most.pictures).toBeGreaterThan(8);
    expect(most.pictures).toBeLessThan(ROOM.pictures / 4);
    expect(most.veils).toBeLessThan(ROOM.veils);
  });

  it("a light edge goes only where two drawings touch, in front of the nearer one", () => {
    let seen = 0;
    for (const row of rows) {
      const { rims, drawings } = at(row);
      for (const [
        x = 0,
        y = 0,
        w = 0,
        h = 0,
        z,
        ,
        ,
        ,
        nx,
        ny,
        ,
        ,
        fx = 0,
        fy = 0,
        ,
        size = 0,
      ] of rims) {
        seen++;
        const near = drawings.find((d) => d[0] === nx && d[1] === ny);
        expect(z).toBeLessThan(near?.[4] ?? 0);
        // inside the farther one: nothing else gets an edge
        expect(x).toBeGreaterThanOrEqual(fx);
        expect(y).toBeGreaterThanOrEqual(fy);
        expect(x + w).toBeLessThanOrEqual(fx + (size % 256));
        expect(y + h).toBeLessThanOrEqual(fy + Math.floor(size / 256));
      }
    }
    expect(seen).toBeGreaterThan(50);
  });

  it("a flame holds its whole length, goes against her and burns only with heat", () => {
    let seen = 0;
    for (const row of rows) {
      const { flames, list } = at(row);
      for (const [x = 0, y = 0, w = 0, h = 0, , , , palette = 0, ...jet] of flames) {
        seen++;
        const [jx = 0, jy = 0, dx = 0, dy = 0, long = 0, , beat, heat = 0] = jet;
        const d = list.find((one) => one.lane === (palette - 1) / 2);
        expect(heat).toBeCloseTo(d?.heat ?? -1, 5);
        expect(beat).toBe(Math.floor(row * 2));
        expect(Math.hypot(dx, dy)).toBeCloseTo(1, 5);
        for (const [px, py] of [
          [jx, jy],
          [jx + dx * long, jy + dy * long],
        ] as const) {
          expect(px > x && px < x + w && py > y && py < y + h).toBe(true);
        }
        const tilt = ((d?.tilt ?? 0) * Math.PI) / 180;
        expect(dx * Math.cos(tilt) - dy * Math.sin(tilt)).toBeCloseTo(-1, 4);
      }
    }
    expect(seen).toBeGreaterThan(100);
  });

  it("the impact moves everything by whole px, and the same row is the same list", () => {
    const still = at(700).drawings.map((p) => [p[0], p[1]]);
    const before = pictures.data.slice(0, pictures.count * PICTURE_SIZE);
    expect(at(700, [3, -2]).drawings.map((p) => [p[0], p[1]])).toEqual(
      still.map(([x = 0, y = 0]) => [x + 3, y - 2]),
    );
    at(300);
    at(700);
    expect(pictures.data.slice(0, pictures.count * PICTURE_SIZE)).toEqual(before);
  });
});

describe("the lists", () => {
  it("leave out what does not fit, and keep nothing of the last frame", () => {
    const batch = new Batch(2, 4);
    batch.add(1, 2, 3, 4);
    batch.add(5, 6, 7, 8);
    batch.add(9);
    expect([batch.count, ...batch.data]).toEqual([2, 1, 2, 3, 4, 5, 6, 7, 8]);
    batch.count = 0;
    batch.add(9);
    expect([...batch.data.subarray(0, 4)]).toEqual([9, 0, 0, 0]);
  });

  it("each lane has her colours in one row and her fire's in the next", () => {
    const { data, width, height } = palettesOf(sheets, looks);
    expect([width, height]).toEqual([PALETTE, looks.length * 2]);
    const hex = (row: number, i: number) =>
      Buffer.from(data.subarray((row * PALETTE + i) * 4, (row * PALETTE + i) * 4 + 3)).toString(
        "hex",
      );
    looks.forEach((look, lane) => {
      const own = sheets.palettes[look.palette] ?? "";
      const fire = sheets.fires[look.fire];
      expect(hex(lane * 2, 5)).toBe(own.slice(30, 36));
      expect([0, 1, 2, 3].map((i) => hex(lane * 2 + 1, i))).toEqual(fire?.tones);
      expect(fire?.trail.map(([tone]) => tone)).toContain(hex(lane * 2 + 1, 4));
      expect(hex(lane * 2 + 1, 6)).toBe("ffffff");
    });
  });

  it("her dive has a bolt in the tones of her fire instead of her trail, and it all fits", () => {
    const dives = looks.map((l) => l.dive);
    const bolt = boltsOf(stage, dives).find((b) => b.lane === player);
    if (bolt === undefined) throw new Error("no bolt");
    const count = (row: number, on: boolean, still = false) => {
      const cam = shotCamera(shots, { row, ...STILL }, SIZE, false);
      const { list } = drawRunners(crew, cam, row, draws);
      const seconds = row < bolt.row ? -1 : (row - bolt.row) / 15;
      const bolts = new Map(on ? [[player, [bolt, seconds] as const]] : []);
      veils.count = 0;
      const scene = { path, stage, sheets, followed: player, bolts, still };
      addRunners(pictures, veils, scene, cam, row, list, [0, 0]);
      const fire = Array.from({ length: veils.count }, (_, i) =>
        veils.data.subarray(i * VEIL_SIZE, (i + 1) * VEIL_SIZE),
      ).filter((v) => v[12] === player * 2 + 1);
      expect(veils.count).toBeLessThan(ROOM.veils);
      return { trail: fire.filter((v) => (v[13] ?? 0) >= 4).length, all: fire.length };
    };
    const { row } = bolt;
    expect(count(row - 2, false).trail).toBeGreaterThan(0);
    for (const at of [row - 2, row, row + 2]) {
      const { trail, all } = count(at, true);
      expect(trail).toBe(0);
      expect(all).toBeGreaterThan(8);
    }
    // reduced motion: the bolt without the star or the rings
    expect(count(row, true, true).all).toBeLessThan(count(row, true).all - 60);
    // out of the picture, with a rival followed, her bolt is still in it
    const cam = shotCamera(shots, { row, ...STILL }, SIZE, false);
    const { list } = drawRunners(crew, cam, row, draws);
    const gone = list.map((d) =>
      d.lane === player ? { ...d, shown: false, shadowShown: false } : d,
    );
    veils.count = 0;
    const bolts = new Map([[player, [bolt, 0] as const]]);
    const scene = { path, stage, sheets, followed: player, bolts };
    addRunners(pictures, veils, scene, cam, row, gone, [0, 0]);
    expect(veils.count).toBeGreaterThan(80);
  });
});
