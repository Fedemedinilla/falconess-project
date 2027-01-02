import { loadCatalogueCourses, loadContent } from "@falconess/content";
import { type Course, RaceGeometry } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import type { RaceCamera } from "./race-camera.js";
import {
  MATERIAL,
  POST_STRIDE,
  POSTS,
  STAND,
  standsOf,
  type TrackMesh,
  trackMesh,
  visibleStretches,
} from "./track-mesh.js";
import {
  DRAWN_SCALE,
  headingAt,
  RUN_IN,
  RUN_OUT,
  TRACK_FAR,
  TRACK_NEAR,
  type TrackPath,
  trackPath,
  trackPoint,
} from "./track-path.js";

/** The geometry the engine logs for a course; the marks of the race do not matter here. */
function geometryOf(course: Course): RaceGeometry {
  let at = 0;
  const segments = course.segments.map((s) => {
    const startMm = at;
    at += s.length * 1000;
    const param = "radius" in s ? s.radius : "grade" in s ? Math.round(s.grade * 1000) : 0;
    return { type: s.type, startMm, endMm: at, param };
  });
  return RaceGeometry.parse({
    lengthMm: at,
    startEndMm: 0,
    finalStartMm: at,
    hoverAttackMm: at,
    reserveAtMm: 0,
    denseFromMm: at,
    segments,
  });
}

/** A camera over the far verge at `s` that looks along the course, 12° down. */
function lookingAlong(path: TrackPath, s: number): RaceCamera {
  const from = trackPoint(path, s, 60, 30);
  const h = headingAt(path, s);
  const [c, d] = [Math.cos(0.2), Math.sin(0.2)];
  return {
    width: 234,
    height: 507,
    origin: [from.x, from.y, from.z],
    right: [Math.sin(h), -Math.cos(h), 0],
    up: [Math.cos(h) * d, Math.sin(h) * d, c],
    forward: [Math.cos(h) * c, Math.sin(h) * c, -d],
    focal: 350,
    shake: [0, 0],
    punch: false,
  };
}

/** The corners of the triangles from `start`, each with its place in the world, `uv` and material. */
function triangles(mesh: TrackMesh, start: number, count: number) {
  return Array.from({ length: count / 3 }, (_, t) =>
    [0, 1, 2].map((k) => {
      const i = mesh.indices[start + t * 3 + k] ?? 0;
      const [x = 0, y = 0, z = 0] = mesh.positions.subarray(i * 3, i * 3 + 3);
      const [along = 0, across = 0] = mesh.uvs.subarray(i * 2, i * 2 + 2);
      return { x, y, z, along, across, material: mesh.materials[i] ?? -1 };
    }),
  );
}

const courses = [...loadContent().courses.values(), ...loadCatalogueCourses()];

describe("the drawn course", () => {
  it("covers every course of the content", () => {
    expect(courses.length).toBe(9);
  });

  for (const course of courses)
    describe(course.id, () => {
      const geometry = geometryOf(course);
      const path = trackPath(geometry);
      const mesh = trackMesh(geometry, path);

      it("measures three drawn metres per metre, along and across", () => {
        expect(path.length).toBe((geometry.lengthMm * DRAWN_SCALE) / 1000);
        for (let s = 0; s < path.length; s += 50) {
          const a = trackPoint(path, s, 0);
          const b = trackPoint(path, s + 1, 0);
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(1, 2);
          const near = trackPoint(path, s, -32);
          const far = trackPoint(path, s, 48);
          expect(Math.hypot(near.x - far.x, near.y - far.y)).toBeCloseTo(80, 6);
        }
      });

      it("never runs over itself", () => {
        for (let s = -RUN_IN; s < path.length + RUN_OUT; s += 45)
          for (let q = s + 900; q < path.length + RUN_OUT; q += 45) {
            const a = trackPoint(path, s, 0);
            const b = trackPoint(path, q, 0);
            expect(Math.hypot(a.x - b.x, a.y - b.y), `${s} and ${q}`).toBeGreaterThan(255);
          }
      });

      it("turns without a corner and climbs without a step", () => {
        for (let s = -RUN_IN; s < path.length + RUN_OUT; s += 3) {
          expect(Math.abs(headingAt(path, s + 3) - headingAt(path, s))).toBeLessThan(0.02);
          const rise = trackPoint(path, s + 3, 0).z - trackPoint(path, s, 0).z;
          expect(Math.abs(rise)).toBeLessThan(0.4);
        }
      });

      it("eases into a curve and a grade: neither changes by a step", () => {
        const bend = (s: number) => headingAt(path, s + 3) - headingAt(path, s);
        const rise = (s: number) => trackPoint(path, s + 3, 0).z - trackPoint(path, s, 0).z;
        for (let s = -RUN_IN; s < path.length + RUN_OUT - 6; s += 3) {
          expect(Math.abs(bend(s + 3) - bend(s)), `bend at ${s}`).toBeLessThan(0.002);
          expect(Math.abs(rise(s + 3) - rise(s)), `rise at ${s}`).toBeLessThan(0.05);
        }
      });

      it("opens the curves by 11/6, keeps 35 % of a grade and comes in out of a curve", () => {
        for (const g of geometry.segments) {
          const s = (((g.startMm + g.endMm) / 2) * DRAWN_SCALE) / 1000;
          if ((g.endMm - g.startMm) / 1000 < 40) continue;
          const turn = Math.abs(headingAt(path, s + 3) - headingAt(path, s)) / 3;
          const climb = (trackPoint(path, s + 3, 0).z - trackPoint(path, s, 0).z) / 3;
          if (g.type === "curves" && g.param > 0) expect(1 / turn).toBeCloseTo(g.param * 5.5, 3);
          if (g.type === "climb") expect(climb).toBeCloseTo((g.param / 1000) * 0.35, 6);
          if (g.type === "descent") expect(climb).toBeCloseTo((-g.param / 1000) * 0.35, 6);
        }
        expect(headingAt(path, -300) - headingAt(path, -1100)).toBeCloseTo(600 / 330, 2);
      });

      it("rises on a Colina, falls on a Bajada and is level elsewhere", () => {
        for (const g of geometry.segments) {
          const a = trackPoint(path, (g.startMm * 3) / 1000 + 30, 0).z;
          const b = trackPoint(path, (g.endMm * 3) / 1000 - 30, 0).z;
          const sign = g.type === "climb" ? 1 : g.type === "descent" ? -1 : 0;
          expect(Math.sign(Math.round((b - a) * 1000)), g.type).toBe(sign);
        }
      });

      it("has a mesh of finite numbers whose stretches cover it once", () => {
        const n = mesh.positions.length / 3;
        expect(mesh.positions.every(Number.isFinite)).toBe(true);
        expect(mesh.uvs.every(Number.isFinite)).toBe(true);
        expect(mesh.posts.every(Number.isFinite)).toBe(true);
        expect(mesh.uvs.length).toBe(n * 2);
        expect(mesh.materials.length).toBe(n);
        // an index of 16 bits is enough: any phone can draw it
        expect(n).toBeLessThan(65536);
        expect(mesh.indices.every((i) => i < n)).toBe(true);
        let index = mesh.valley.count;
        let post = 0;
        let at = -RUN_IN;
        for (const s of mesh.stretches) {
          expect([s.start, s.firstPost, s.from]).toEqual([index, post, at]);
          index += s.count;
          post += s.posts;
          at = s.to;
          for (let i = s.start; i < s.start + s.count; i++) {
            const v = (mesh.indices[i] ?? 0) * 3;
            const [x = 0, y = 0, z = 0] = mesh.positions.subarray(v, v + 3);
            const [cx, cy, cz] = s.centre;
            expect(Math.hypot(x - cx, y - cy, z - cz)).toBeLessThanOrEqual(s.radius);
          }
        }
        expect(index).toBe(mesh.indices.length);
        expect(post * POST_STRIDE).toBe(mesh.posts.length);
        expect(at).toBe(path.length + RUN_OUT);
      });

      it("says of each vertex what it is made of and where on it", () => {
        const { track, verge, nearFence, farFence, standFront } = MATERIAL;
        const seen = new Set<number>();
        for (const s of mesh.stretches)
          for (const corners of triangles(mesh, s.start, s.count)) {
            const [a, b, c] = corners;
            if (!a || !b || !c) throw new Error("no triangle");
            expect([b.material, c.material]).toEqual([a.material, a.material]);
            if (a.material >= standFront) continue;
            seen.add(a.material);
            const across = (a.across + b.across + c.across) / 3;
            const fence = a.material === nearFence || a.material === farFence;
            const onTrack = across > TRACK_NEAR && across < TRACK_FAR;
            if (!fence) expect(a.material, `at ${across}`).toBe(onTrack ? track : verge);
            for (const p of corners) {
              // on a fence the second number is its height, on the ground the place across
              const v = a.material === nearFence ? -38.5 : fence ? 54.4 : p.across;
              const q = trackPoint(path, p.along, v);
              expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(0.01);
              if (fence) expect(p.z - q.z).toBeCloseTo(p.across, 2);
              else if (onTrack) expect(p.z - q.z).toBeCloseTo(0, 2);
            }
          }
        expect([...seen].sort()).toEqual([track, verge, nearFence, farFence].sort());
      });

      it("puts the seats where the stands are: behind the fence, climbing, with gaps between", () => {
        const stands = standsOf(path.length);
        stands.forEach(([a, b], i) => {
          expect(b).toBeGreaterThan(a);
          expect(a).toBeGreaterThanOrEqual(stands[i - 1]?.[1] ?? -RUN_IN);
          expect(b).toBeLessThanOrEqual(path.length + RUN_OUT);
        });
        // the home straight is theirs: someone stands within 50 m of any place in it
        for (let s = path.length - 1400; s < path.length; s += 20)
          expect(stands.some(([a, b]) => s > a - 50 && s < b + 50)).toBe(true);
        let area = 0;
        for (const s of mesh.stretches)
          for (const corners of triangles(mesh, s.start, s.count)) {
            const [a, b, c] = corners;
            if (a?.material !== MATERIAL.seats || !b || !c) continue;
            const along = (a.along + b.along + c.along) / 3;
            expect(stands.some(([from, to]) => along > from && along < to)).toBe(true);
            area += Math.abs(
              (b.along - a.along) * (c.across - a.across) -
                (b.across - a.across) * (c.along - a.along),
            );
            for (const p of corners) {
              const q = trackPoint(path, p.along, STAND.v + p.across);
              expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(0.01);
              const climb = STAND.low + ((STAND.high - STAND.low) * p.across) / STAND.deep;
              expect(p.z - q.z).toBeCloseTo(climb, 2);
            }
          }
        // every stand once, none cut short at the end of a stretch
        const metres = stands.reduce((sum, [a, b]) => sum + b - a, 0);
        expect(area / 2 / STAND.deep).toBeCloseTo(metres, 1);
      });

      it("keeps every part of a stand between the far fence and the edge of the verge", () => {
        const { standFront, seats, standWall, standRoof, standBeam } = MATERIAL;
        const over = new Map<number, number[]>();
        for (const s of mesh.stretches)
          for (const corners of triangles(mesh, s.start, s.count))
            for (const p of corners) {
              if (p.material < standFront) continue;
              const q = trackPoint(path, p.along, 0);
              const across = Math.hypot(p.x - q.x, p.y - q.y);
              expect(across).toBeGreaterThan(54.5);
              expect(across).toBeLessThan(100);
              over.set(p.material, [...(over.get(p.material) ?? []), p.z - q.z]);
            }
        expect([...over.keys()].sort()).toEqual(
          [standFront, seats, standWall, standRoof, standBeam].sort(),
        );
        // the front hides no one, and the roof leaves the last row room to stand
        expect(Math.max(...(over.get(standFront) ?? []))).toBeLessThan(6);
        const top = Math.max(...(over.get(seats) ?? []));
        expect(Math.min(...(over.get(standBeam) ?? []))).toBeGreaterThan(top + 4);
        expect(Math.min(...(over.get(standRoof) ?? []))).toBeGreaterThan(top + 4);
      });

      it("closes each stand at both ends", () => {
        const ends: number[] = [];
        for (const s of mesh.stretches)
          for (const [a, b, c] of triangles(mesh, s.start, s.count))
            if (a?.material === MATERIAL.standWall && a.along === b?.along && a.along === c?.along)
              ends.push(a.along);
        expect(ends).toEqual(standsOf(path.length).flatMap(([a, b]) => [a, a, b, b]));
      });

      it("winds every triangle of the ground the same way: up", () => {
        const parts = [mesh.valley, ...mesh.stretches];
        for (const { start, count } of parts)
          for (const [a, b, c] of triangles(mesh, start, count)) {
            if (!a || !b || !c) throw new Error("no triangle");
            if (a.material >= MATERIAL.nearFence) continue;
            expect((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)).toBeGreaterThan(0);
          }
      });

      it("puts each post at its number, on the ground, as tall as its kind", () => {
        expect(mesh.posts.length).toBeGreaterThan(100 * POST_STRIDE);
        for (let i = 0; i < mesh.posts.length; i += POST_STRIDE) {
          const [x = 0, y = 0, z = 0, tall, row = -1, n = 0] = mesh.posts.subarray(i, i + 6);
          const post = POSTS[row];
          if (post === undefined) throw new Error(`post ${row}`);
          const p = trackPoint(path, n * post.every, post.v);
          expect(Math.hypot(x - p.x, y - p.y, z - p.z)).toBeLessThan(0.01);
          expect(tall).toBeCloseTo(post.height, 5);
        }
      });

      it("names the segment under the middle of each stretch", () => {
        for (const { from, to, segment } of mesh.stretches) {
          const mm = ((from + to) / 2 / DRAWN_SCALE) * 1000;
          const under = geometry.segments.find((g) => mm >= g.startMm && mm < g.endMm);
          expect(segment).toBe(under?.type ?? "flat");
        }
      });

      it("draws every stretch in the picture, and not the whole course", () => {
        for (let s = 0; s < path.length; s += 400) {
          const cam = lookingAlong(path, s);
          const drawn = visibleStretches(mesh, cam);
          expect(drawn.length).toBeGreaterThan(1);
          expect(drawn.length).toBeLessThan(mesh.stretches.length);
          for (const stretch of mesh.stretches) {
            const seen = triangles(mesh, stretch.start, stretch.count).some((corners) =>
              corners.some(({ x, y, z }) => {
                const q = [x - cam.origin[0], y - cam.origin[1], z - cam.origin[2]];
                const on = (a: readonly number[]) =>
                  q.reduce((sum, value, k) => sum + value * (a[k] ?? 0), 0);
                const depth = on(cam.forward);
                const [w, h] = [cam.width / 2 / cam.focal, cam.height / 2 / cam.focal];
                if (depth < 1 || depth > 4500) return false;
                return Math.abs(on(cam.right)) < w * depth && Math.abs(on(cam.up)) < h * depth;
              }),
            );
            if (seen) expect(drawn, `stretch ${stretch.from} from ${s}`).toContain(stretch);
          }
        }
      });

      it("keeps the valley under the track", () => {
        const { positions, materials } = mesh;
        for (let i = 0; i < materials.length; i++) {
          if (materials[i] !== MATERIAL.valley) continue;
          const [x = 0, y = 0, z = 0] = positions.subarray(i * 3, i * 3 + 3);
          for (let s = -RUN_IN; s < path.length + RUN_OUT; s += 45) {
            const p = trackPoint(path, s, 20);
            if (Math.hypot(p.x - x, p.y - y) < 90) expect(z).toBeLessThan(p.z - 2);
          }
        }
      });
    });
});
