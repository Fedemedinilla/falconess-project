import { loadCatalogueCourses, loadContent } from "@falconess/content";
import { type Course, RaceGeometry } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { MATERIAL, POST_STRIDE, trackMesh } from "./track-mesh.js";
import { DRAWN_SCALE, headingAt, RUN_IN, RUN_OUT, trackPath, trackPoint } from "./track-path.js";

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
