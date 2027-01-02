import {
  contentLabels,
  flightAhead,
  flightModel,
  flightMoments,
  orderAt,
  skillMoments,
} from "@falconess/race-view";
import { describe, expect, it } from "vitest";
import { getContent } from "../../content/load";
import { sprintDemo } from "../../gm/demo";
import {
  DIVE_ROWS,
  divingAt,
  faceAt,
  geometry,
  named,
  namesOf,
  noticeAt,
  overlaysOf,
  placesOf,
  slotAt,
  snapRow,
} from "./model";

const { log, player } = sprintDemo();
const model = flightModel(log);
if (model === null) throw new Error("the demo is a race of flights");
const labels = contentLabels(getContent());
const places = placesOf(model);
const names = namesOf(log, labels);
const skills = skillMoments(log, labels.skillTier);
const overlaysFor = (lane: number) => overlaysOf(log, model, lane, skills, labels);
const lanes = model.tracks.map((t) => t.lane);

describe("the strip", () => {
  it("stands in the order of the race at every row", () => {
    for (let row = 0; row <= model.rows; row++)
      orderAt(model, row).forEach((lane, place) => {
        expect(places.at[lane]?.[row], `row ${row}`).toBe(place);
        // with reduced motion a face is always on its place
        expect(faceAt(model, places, lane, row, true).x).toBe(lanes.length - 1 - place);
      });
  });

  it("a pass takes a moment, and is halfway when it happens", () => {
    let seen = 0;
    for (const lane of lanes)
      for (let row = 6; row < model.rows - 6; row++) {
        const column = places.at[lane] ?? new Uint8Array();
        const before = column.slice(row - 5, row + 1);
        const after = column.slice(row + 1, row + 7);
        const [a, b] = [before[0] ?? 0, after[0] ?? 0];
        // one clean pass, with nothing else around it
        if (Math.abs(a - b) !== 1 || before.some((p) => p !== a) || after.some((p) => p !== b))
          continue;
        seen++;
        expect(slotAt(places, lane, row - 2.5)).toBeCloseTo(a, 5);
        expect(slotAt(places, lane, row + 0.5)).toBeCloseTo((a + b) / 2, 5);
        expect(slotAt(places, lane, row + 3.5)).toBeCloseTo(b, 5);
      }
    expect(seen).toBeGreaterThan(5);
  });

  it("no face jumps nor leaves the strip, and it rises with its runner", () => {
    for (const lane of lanes) {
      let last = faceAt(model, places, lane, 0, false);
      let high = 0;
      for (let row = 0.25; row <= model.rows; row += 0.25) {
        const at = faceAt(model, places, lane, row, false);
        expect(Math.abs(at.x - last.x)).toBeLessThan(0.5);
        expect(at.x).toBeGreaterThanOrEqual(0);
        expect(at.x).toBeLessThanOrEqual(lanes.length - 1);
        high = Math.max(high, at.up);
        last = at;
      }
      expect(high).toBeLessThanOrEqual(3);
    }
    expect(faceAt(model, places, player, 690, false).up).toBe(3);
    expect(faceAt(model, places, player, 100, false).up).toBe(0);
  });

  it.each([
    [375, 634, 3],
    [390, 844, 3],
    [360, 640, 3],
    [844, 390, 3],
    [1280, 800, 1],
  ])("a face is a thumb wide and crisp at %i × %i", (w, h, dpr) => {
    const g = geometry(w, h, dpr);
    expect(w / 8).toBeGreaterThanOrEqual(44);
    expect(g.strip).toBeGreaterThanOrEqual(44);
    // a drawn px is a whole number of the screen's
    expect(g.unit * dpr).toBeCloseTo(Math.round(g.unit * dpr), 9);
    // at the highest band her head still fits
    expect(17 + 3 * g.step + 28 * g.unit).toBeLessThanOrEqual(g.strip);
    expect(g.strip).toBeLessThan(h / 4);
  });
});

describe("the notices", () => {
  const overlays = overlaysFor(player);
  const ahead = flightAhead(log, player);
  const at = (row: number) => noticeAt(overlays, ahead, model, player, row, names);

  it("counts down to her takeoff, and says it once", () => {
    const up = overlays.find((o) => o.id === "takeoff")?.t0 ?? 0;
    expect(at(up - 46)?.countdown ?? false).toBe(false);
    const counting = Array.from({ length: 40 }, (_, i) => at(up - 42 + i));
    expect(counting.every((n) => n?.countdown)).toBe(true);
    expect(new Set(counting.map((n) => n?.detail)).size).toBeGreaterThan(20);
    expect(new Set(counting.map((n) => n?.key)).size).toBe(1);
    expect(new Set(counting.map((n) => n?.spoken)).size).toBe(1);
    expect(counting[0]?.spoken).not.toMatch(/<|^$/);
  });

  it("the great dive keeps its name until her skill, and the impact takes it away", () => {
    const grand = overlays.find((o) => o.id === "grandDive");
    const hit = overlays.find((o) => o.id === "peak")?.t0 ?? 0;
    expect(grand).toBeDefined();
    for (let row = grand?.t0 ?? 0; row < (grand?.t1 ?? 0); row++) {
      const shown = at(row);
      if (row < hit) expect(["grand", "unique", "white", "gold"]).toContain(shown?.look);
      else expect(shown?.look, `row ${row}`).not.toBe("grand");
    }
    expect(at(708)?.look).toBe("unique");
  });

  it("a skill let go at the impact is said on the way down, and the passive waits for it", () => {
    const unique = overlays.find((o) => o.id === "skillUnique");
    // she folds her wings at 700, it fires at 701 and takes effect with the landing of 706
    expect(unique?.t0).toBe(701);
    expect(at(702)?.look).toBe("unique");
    // a white one is worth as much as what a passive of hers says of the dive
    const white = overlaysOf(
      log,
      model,
      player,
      skills.map((m) => ({ ...m, tier: "white" as const })),
      labels,
    );
    const own = white.find((o) => o.id === "skill" && o.t0 === 701);
    const passive = white.find((o) => o.id === "skillDive");
    expect(passive && own && passive.t0 > own.t0 && passive.t0 < own.t1).toBe(true);
    for (let row = own?.t0 ?? 0; row < (own?.t1 ?? 0); row++)
      expect(noticeAt(white, ahead, model, player, row, names)?.look, `row ${row}`).toBe("white");
  });

  it("the screen empties for the first two seconds of each dive and no more", () => {
    const from = overlays.find((o) => o.id === "grandDive")?.t0 ?? 0;
    expect(divingAt(overlays, from - 1)).toBe(false);
    expect(divingAt(overlays, from)).toBe(true);
    expect(divingAt(overlays, from + DIVE_ROWS - 1)).toBe(true);
    expect(divingAt(overlays, from + DIVE_ROWS)).toBe(false);
  });

  it("says names and never a lane, whoever is followed", () => {
    let said = 0;
    for (const lane of lanes) {
      const [over, next] = [overlaysFor(lane), flightAhead(log, lane)];
      for (let row = 0; row <= model.rows; row += 2) {
        const n = noticeAt(over, next, model, lane, row, names);
        if (n === null) continue;
        said++;
        expect(n.title + n.detail).not.toBe("");
        for (const text of [n.title, n.detail, n.caption, n.spoken])
          expect(text).not.toMatch(/(?<![\p{L}\d])C[1-8](?!\d)/u);
      }
    }
    expect(said).toBeGreaterThan(500);
    expect(named("pasa a C3 de lado, C12 no", names)).toBe(`pasa a ${names[2]} de lado, C12 no`);
  });
});

describe("the bar", () => {
  it("a finger falls into her moments and into nobody else's", () => {
    const moments = flightMoments(model);
    const hers = moments.filter((m) => m.lane === player);
    for (const m of hers) expect(snapRow(moments, player, m.tick)).toBe(m.tick);
    const first = hers[0]?.tick ?? 0;
    expect(snapRow(moments, player, first - 6)).toBe(first);
    expect(snapRow(moments, player, first - 8)).toBe(first - 8);
    expect(
      snapRow(
        moments.filter((m) => m.lane !== player),
        player,
        first,
      ),
    ).toBe(first);
  });
});
