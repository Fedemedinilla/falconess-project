import {
  drawnLateral,
  drawnMetres,
  type Livery,
  MATERIAL,
  POST_STRIDE,
  POSTS,
  project,
  type RaceCamera,
  type ShotPlan,
  type TrackMesh,
  type TrackPath,
  trackMesh,
  trackPoint,
  visibleStretches,
} from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import {
  Buffer,
  BufferUsage,
  Container,
  Geometry,
  GlProgram,
  Mesh,
  Rectangle,
  RenderTarget,
  Shader,
  State,
  TextureSource,
  UniformGroup,
} from "pixi.js";
import { BLANK, type Gpu } from "./gpu";
import {
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  MAKERS,
  PICTURE,
  PICTURE_FRAGMENT,
  PICTURE_VERTEX,
  SKY_FRAGMENT,
  SKY_VERTEX,
  TWICE_FRAGMENT,
} from "./shaders";
import type { Spot } from "./spots";

/** Numbers per picture that faces the camera, and how many a frame can hold. */
const PICTURE_SIZE = 8;
const PICTURES = 1024;
/** Rows of the race between a picture and the one its blur starts from, and how much it keeps. */
const BEFORE_ROWS = 0.5;
const SHUTTER = 0.6;
/** Metres a picture stands in front of the ground under it, or its feet would sink. */
const STAND = 1;

const programs = {
  ground: () =>
    GlProgram.from({ name: "ground", vertex: GROUND_VERTEX, fragment: GROUND_FRAGMENT }),
  sky: () => GlProgram.from({ name: "sky", vertex: SKY_VERTEX, fragment: SKY_FRAGMENT }),
  picture: () =>
    GlProgram.from({ name: "picture", vertex: PICTURE_VERTEX, fragment: PICTURE_FRAGMENT }),
  twice: () => GlProgram.from({ name: "twice", vertex: SKY_VERTEX, fragment: TWICE_FRAGMENT }),
};

const vec4 = () => ({ value: new Float32Array(4), type: "vec4<f32>" as const });
const solid = (depth: boolean): State => {
  const state = new State();
  state.blend = false;
  state.culling = false;
  state.depthTest = depth;
  state.depthMask = depth;
  return state;
};
const vertices = (data: Float32Array, moves = false): Buffer =>
  new Buffer({
    data,
    usage: BufferUsage.VERTEX | BufferUsage.COPY_DST | (moves ? 0 : BufferUsage.STATIC),
  });
const colour = (hex: string): number => Number.parseInt(hex.replace("#", ""), 16);

/**
 * The pixel race on the video card, for one race: the course of `trackMesh` in one draw, the posts
 * and the runners in another, the sky behind. It knows no time: `draw` gets the camera and the row,
 * and the same ones give the same picture.
 */
export class TrackScene {
  readonly #gpu: Gpu;
  readonly #path: TrackPath;
  readonly #mesh: TrackMesh;
  readonly #root = new Container();
  readonly #twice = new Container();
  readonly #parts: Mesh<Geometry, Shader>[] = [];
  readonly #camera = new UniformGroup({
    uSize: vec4(),
    uCentre: vec4(),
    uO: vec4(),
    uR: vec4(),
    uU: vec4(),
    uF: vec4(),
  });
  readonly #ground = new UniformGroup({ uMove: vec4(), uLine: vec4() });
  readonly #pictures = new Float32Array(PICTURES * PICTURE_SIZE);
  readonly #pictureBuffer = vertices(this.#pictures, true);
  readonly #pictureGeometry: Geometry;
  readonly #liveries: readonly (readonly [number, number])[];
  readonly #twiceShader: Shader;
  #sheet: RenderTarget;
  #count = 0;

  constructor(gpu: Gpu, log: RaceLog, path: TrackPath, liveries: readonly Livery[]) {
    this.#gpu = gpu;
    this.#path = path;
    this.#mesh = trackMesh(log.geometry, path);
    this.#liveries = liveries.map((l) => [colour(l.primary), colour(l.secondary)]);
    // nobody asks where the pictures are: without this Pixi would measure them
    this.#root.boundsArea = new Rectangle(0, 0, 4096, 4096);
    this.#twice.boundsArea = this.#root.boundsArea;

    const { positions, uvs, materials, indices } = this.#mesh;
    const fence = (material: number) => {
      let top = 0;
      for (let i = 0; i < materials.length; i++)
        if (materials[i] === material) top = Math.max(top, uvs[i * 2 + 1] ?? 0);
      return top;
    };
    this.#ground.uniforms.uLine.set([
      path.length,
      fence(MATERIAL.nearFence),
      fence(MATERIAL.farFence),
      0,
    ]);
    const ground = new Geometry({
      attributes: {
        aPosition: { buffer: vertices(positions), format: "float32x3" },
        aPlace: { buffer: vertices(uvs), format: "float32x2" },
        aMaterial: { buffer: vertices(Float32Array.from(materials)), format: "float32" },
      },
      indexBuffer: indices,
    });
    this.#pictureGeometry = new Geometry({
      attributes: {
        aCorner: {
          buffer: vertices(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1])),
          format: "float32x2",
        },
        aBox: {
          buffer: this.#pictureBuffer,
          format: "float32x4",
          stride: PICTURE_SIZE * 4,
          offset: 0,
          instance: true,
        },
        aLook: {
          buffer: this.#pictureBuffer,
          format: "float32x4",
          stride: PICTURE_SIZE * 4,
          offset: 16,
          instance: true,
        },
      },
      indexBuffer: new Uint16Array([0, 1, 2, 0, 2, 3]),
      instanceCount: 0,
    });
    const cover = () =>
      new Geometry({
        attributes: {
          aCorner: {
            buffer: vertices(new Float32Array([-1, -1, 3, -1, -1, 3])),
            format: "float32x2",
          },
        },
      });
    const camera = this.#camera;
    // the sky goes last: it only paints what nothing covers
    this.#add(this.#root, this.#pictureGeometry, programs.picture(), { camera }, true);
    this.#add(this.#root, ground, programs.ground(), { camera, ground: this.#ground }, true);
    this.#add(this.#root, cover(), programs.sky(), { camera }, true);
    this.#sheet = sheetOf(2, 2);
    this.#twiceShader = this.#add(
      this.#twice,
      cover(),
      programs.twice(),
      { uSheet: this.#sheet.colorTexture },
      false,
    );
  }

  #add(
    to: Container,
    geometry: Geometry,
    glProgram: GlProgram,
    resources: Record<string, UniformGroup | TextureSource>,
    depth: boolean,
  ): Shader {
    const shader = new Shader({ glProgram, resources });
    const mesh = new Mesh({ geometry, shader, state: solid(depth) });
    this.#parts.push(mesh);
    to.addChild(mesh);
    return shader;
  }

  /** The canvas in px of the picture: even, so that the close-up fits twice. */
  resize(width: number, height: number): void {
    const { renderer } = this.#gpu;
    if (renderer.width === width && renderer.height === height) return;
    renderer.resize(width, height);
    const old = this.#sheet;
    this.#sheet = sheetOf(width / 2, height / 2);
    this.#twiceShader.resources.uSheet = this.#sheet.colorTexture;
    dropSheet(old);
  }

  draw(plan: ShotPlan, cam: RaceCamera, row: number, spots: readonly Spot[]): void {
    const { renderer, gl } = this.#gpu;
    // drawing on a lost context only leaves half-made programs behind
    if (gl.isContextLost()) return;
    this.#count = 0;
    this.#posts(cam);
    this.#runners(plan, cam, row, spots);
    this.#move(plan, row);
    this.#pictureGeometry.instanceCount = this.#count;
    this.#pictureBuffer.update(Math.max(1, this.#count) * PICTURE_SIZE * 4);
    if (!cam.punch) {
      this.#look(cam, renderer.width, renderer.height, 1);
      renderer.render(this.#root);
      return;
    }
    for (let i = 0; i < this.#count * PICTURE_SIZE; i += PICTURE_SIZE)
      for (let k = i; k < i + 4; k++) this.#pictures[k] = Math.round((this.#pictures[k] ?? 0) / 2);
    this.#look(cam, renderer.width / 2, renderer.height / 2, 2);
    renderer.render({ container: this.#root, target: this.#sheet });
    renderer.render(this.#twice);
  }

  /** Both pictures once, the close-up too: making its programs at the impact would be a jolt. */
  warm(plan: ShotPlan, cam: RaceCamera, row: number, spots: readonly Spot[]): void {
    this.draw(plan, { ...cam, punch: true }, row, spots);
    this.draw(plan, { ...cam, punch: false }, row, spots);
  }

  /** Nothing was drawn: one px of the sky still has the colour it is cleared with. Right after `draw`. */
  blank(): boolean {
    const { gl, renderer } = this.#gpu;
    if (gl.isContextLost()) return false;
    const px = new Uint8Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(renderer.width - 1, renderer.height - 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return (((px[0] ?? 0) << 16) | ((px[1] ?? 0) << 8) | (px[2] ?? 0)) === BLANK;
  }

  destroy(): void {
    for (const part of this.#parts) {
      const { geometry, shader } = part;
      part.destroy();
      geometry.destroy(true);
      shader?.destroy();
    }
    dropSheet(this.#sheet);
    this.#root.destroy();
    this.#twice.destroy();
  }

  #look(cam: RaceCamera, width: number, height: number, shrink: number): void {
    const u = this.#camera.uniforms;
    u.uSize.set([width, height, cam.focal / shrink, 0]);
    u.uCentre.set([
      cam.width / 2 / shrink,
      cam.height / 2 / shrink,
      cam.shake[0] / shrink,
      cam.shake[1] / shrink,
    ]);
    u.uO.set(cam.origin);
    u.uR.set(cam.right);
    u.uU.set(cam.up);
    u.uF.set(cam.forward);
    this.#camera.update();
  }

  /** The blur of the ground: what she runs while the shutter is open. Cuts do not show in it. */
  #move(plan: ShotPlan, row: number): void {
    const { stage } = plan;
    const at = drawnMetres(stage, stage.followed, row);
    const before = drawnMetres(stage, stage.followed, Math.max(0, row - BEFORE_ROWS));
    // past the line the camera stops, and the ground with it
    const run = at > this.#path.length ? 0 : (before - at) * SHUTTER;
    const a = trackPoint(this.#path, at, 0);
    const b = trackPoint(this.#path, at + run, 0);
    this.#ground.uniforms.uMove.set([b.x - a.x, b.y - a.y, run, 0]);
    this.#ground.update();
  }

  #put(
    x: number,
    y: number,
    width: number,
    height: number,
    depth: number,
    kind: number,
    a: number,
    b: number,
  ): void {
    if (this.#count >= PICTURES) return;
    const { renderer } = this.#gpu;
    if (x > renderer.width || y > renderer.height || x + width < 0 || y + height < 0) return;
    this.#pictures.set([x, y, width, height, depth, kind, a, b], this.#count * PICTURE_SIZE);
    this.#count++;
  }

  #posts(cam: RaceCamera): void {
    const { posts } = this.#mesh;
    const at: [number, number, number] = [0, 0, 0];
    for (const stretch of visibleStretches(this.#mesh, cam))
      for (let n = stretch.firstPost; n < stretch.firstPost + stretch.posts; n++) {
        const i = n * POST_STRIDE;
        project(cam, posts[i] ?? 0, posts[i + 1] ?? 0, posts[i + 2] ?? 0, at);
        const depth = at[2];
        const tall = ((posts[i + 3] ?? 0) * cam.focal) / depth;
        // one shorter than two px only flickers
        if (depth < 4 || tall < 2) continue;
        const kind = POSTS[posts[i + 4] ?? 0]?.kind ?? "cone";
        const maker = MAKERS[(posts[i + 5] ?? 0) & 3] ?? MAKERS[0];
        const h = Math.round(tall);
        const w = Math.max(1, Math.round(tall * WIDTH[kind]));
        // a cone and a mast stand on their middle, a banner hangs from its pole
        const x = Math.round(at[0] + cam.shake[0] - (kind === "banner" ? 0 : w / 2));
        const y = Math.round(at[1] + cam.shake[1]) - h;
        const [a, b] = kind === "banner" ? [colour(maker[0]), colour(maker[1])] : [0xe8602c, 0];
        this.#put(x, y, w, h, depth - STAND, PICTURE[kind], a, b);
      }
  }

  #runners(plan: ShotPlan, cam: RaceCamera, row: number, spots: readonly Spot[]): void {
    for (const { lane, x, y, r, depth } of spots) {
      const [a, b] = this.#liveries[lane] ?? [0x8ea0cf, 0x14193a];
      const w = Math.max(4, Math.round(r * 1.4));
      const h = Math.round(r * 4.3);
      const left = Math.round(x + cam.shake[0] - w / 2);
      this.#put(left, Math.round(y + cam.shake[1]) - h, w, h, depth - STAND, PICTURE.runner, a, b);
      // her shadow stays on the ground under her
      const along = drawnMetres(plan.stage, lane, row);
      const p = trackPoint(this.#path, along, drawnLateral(plan.stage, lane, row));
      const [sx, sy, far] = project(cam, p.x, p.y, p.z);
      if (far < 4) continue;
      const wide = Math.max(4, Math.round((r * 2.2 * depth) / far));
      const flat = Math.max(2, Math.round(wide * 0.3));
      this.#put(
        Math.round(sx + cam.shake[0] - wide / 2),
        Math.round(sy + cam.shake[1] - flat / 2),
        wide,
        flat,
        far - STAND / 2,
        PICTURE.shadow,
        0,
        0,
      );
    }
  }
}

/** How wide each post is for its height. */
const WIDTH = { cone: 0.7, banner: 0.45, mast: 0.04 } as const;

const sheetOf = (width: number, height: number): RenderTarget =>
  new RenderTarget({
    colorTextures: [
      new TextureSource({ width, height, format: "rgba8unorm", scaleMode: "nearest" }),
    ],
    depth: true,
  });
const dropSheet = (sheet: RenderTarget): void => {
  const texture = sheet.colorTexture;
  sheet.destroy();
  texture.destroy();
};
