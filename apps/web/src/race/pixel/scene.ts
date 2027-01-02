import {
  type Bolt,
  boltOn,
  boltsOf,
  drawnLateral,
  drawnMetres,
  drawRunners,
  type Impact,
  impactsOf,
  type Livery,
  lightAt,
  MATERIAL,
  POST_STRIDE,
  POSTS,
  project,
  type RaceCamera,
  type RunnerDraw,
  type RunnerDraws,
  type RunnersPlan,
  runnerDraws,
  type ShotPlan,
  type Spray,
  type Surface,
  standMesh,
  type TrackMesh,
  type TrackPath,
  trackMesh,
  trackPoint,
  visibleStretches,
} from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import {
  Buffer,
  BufferImageSource,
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
import type { RunnerLook } from "../art/look";
import { BLANK, type Gpu } from "./gpu";
import {
  addMark,
  addSpray,
  MARK_CORNERS,
  MARK_SIZE,
  MARK_STEPS,
  SPRAY_SIZE,
  SPRAYS,
} from "./impacts";
import { addRunners, Batch, PICTURE_SIZE, palettesOf, VEIL_SIZE } from "./runners";
import {
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  MAKERS,
  MARK_FRAGMENT,
  MARK_VERTEX,
  PICTURE,
  PICTURE_FRAGMENT,
  PICTURE_VERTEX,
  SKY_FRAGMENT,
  SKY_VERTEX,
  SPRAY_FRAGMENT,
  SPRAY_VERTEX,
  STAND_FRAGMENT,
  TWICE_FRAGMENT,
  VEIL_FRAGMENT,
  VEIL_VERTEX,
} from "./shaders";
import type { ArtSheet } from "./sheet";
import type { Spot } from "./spots";

/** Pictures that face the camera and veils over the ground that a frame can hold. */
const PICTURES = 1024;
const VEILS = 1536;
/** Impacts in the air at once, and marks on the turf of a whole race. */
const BURSTS = 3;
const MARKS = 24;
/** Rows of the race between a picture and the one its blur starts from, and how much it keeps. */
const BEFORE_ROWS = 0.5;
const SHUTTER = 0.6;
/** The crowd moves 30 times a second of the race, and a race is 15 rows a second. */
const CROWD_BEATS = 2;
/** Metres a picture stands in front of the ground under it, or its feet would sink. */
const STAND = 1;

const programs = {
  ground: () =>
    GlProgram.from({ name: "ground", vertex: GROUND_VERTEX, fragment: GROUND_FRAGMENT }),
  stand: () => GlProgram.from({ name: "stand", vertex: GROUND_VERTEX, fragment: STAND_FRAGMENT }),
  sky: () => GlProgram.from({ name: "sky", vertex: SKY_VERTEX, fragment: SKY_FRAGMENT }),
  picture: () =>
    GlProgram.from({ name: "picture", vertex: PICTURE_VERTEX, fragment: PICTURE_FRAGMENT }),
  veil: () => GlProgram.from({ name: "veil", vertex: VEIL_VERTEX, fragment: VEIL_FRAGMENT }),
  mark: () => GlProgram.from({ name: "mark", vertex: MARK_VERTEX, fragment: MARK_FRAGMENT }),
  spray: () => GlProgram.from({ name: "spray", vertex: SPRAY_VERTEX, fragment: SPRAY_FRAGMENT }),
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
/** Over what is already there, which hides it but is never hidden by it. */
const veiled = (): State => {
  const state = solid(true);
  state.depthMask = false;
  state.blend = true;
  return state;
};
const vertices = (data: Float32Array, moves = false): Buffer =>
  new Buffer({
    data,
    usage: BufferUsage.VERTEX | BufferUsage.COPY_DST | (moves ? 0 : BufferUsage.STATIC),
  });
/** Groups of four numbers per picture, one after the other in its buffer. */
const instanced = (buffer: Buffer, size: number, names: readonly string[]) =>
  Object.fromEntries(
    names.map((name, i) => [
      name,
      { buffer, format: "float32x4" as const, stride: size * 4, offset: i * 16, instance: true },
    ]),
  );
const colour = (hex: string): number => Number.parseInt(hex.replace("#", ""), 16);

/** The instant of the race: its row, and the seconds since it got to another one (below 0: not yet). */
export type Moment = {
  readonly row: number;
  readonly since: (row: number) => number;
  /** Reduced motion: an impact leaves its mark and its dust, and throws nothing. */
  readonly still: boolean;
};

/** The race drawn with the art of the package: its sheet on the video card, and who wears what. */
export type SceneArt = { readonly sheet: ArtSheet; readonly looks: readonly RunnerLook[] };

/**
 * The pixel race on the video card, for one race: the course of `trackMesh` in one draw, its
 * stands in another, the posts and the runners in a third, the sky behind. It knows no time: `draw` gets the camera and
 * the instant, and the same ones give the same picture.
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
  readonly #pictures = new Batch(PICTURES, PICTURE_SIZE);
  readonly #pictureBuffer = vertices(this.#pictures.data, true);
  readonly #pictureGeometry: Geometry;
  readonly #veils = new Batch(VEILS, VEIL_SIZE);
  readonly #veilBuffer = vertices(this.#veils.data, true);
  readonly #veilGeometry: Geometry;
  readonly #spray = new Batch(SPRAYS * BURSTS, SPRAY_SIZE);
  readonly #sprayBuffer = vertices(this.#spray.data, true);
  readonly #sprayGeometry: Geometry;
  readonly #marks = new Batch(MARK_CORNERS * MARKS, MARK_SIZE);
  readonly #markBuffer = vertices(this.#marks.data, true);
  readonly #markMesh: Mesh<Geometry, Shader> | null;
  readonly #pieces: Spray[] = [];
  /** How much light the scene keeps in the picture being drawn: 1, all. */
  #light = 1;
  readonly #art: SceneArt | null;
  readonly #palettes: BufferImageSource;
  /** Without art, the sheet of the runners is one px of nothing. */
  readonly #noSheet: BufferImageSource | null;
  readonly #liveries: readonly (readonly [number, number])[];
  readonly #twiceShader: Shader;
  #sheet: RenderTarget;
  #draws: {
    plan: RunnersPlan;
    out: RunnerDraws;
    impacts: readonly Impact[];
    bolts: readonly Bolt[];
  } | null = null;

  constructor(
    gpu: Gpu,
    log: RaceLog,
    path: TrackPath,
    liveries: readonly Livery[],
    art: SceneArt | null = null,
  ) {
    this.#gpu = gpu;
    this.#path = path;
    this.#mesh = trackMesh(log.geometry, path);
    this.#liveries = liveries.map((l) => [colour(l.primary), colour(l.secondary)]);
    this.#art = art;
    const colours = art && palettesOf(art.sheet.art.sheets, art.looks);
    this.#palettes = new BufferImageSource({
      resource: colours?.data ?? new Uint8Array(16),
      width: colours?.width ?? 4,
      height: colours?.height ?? 1,
      format: "rgba8unorm",
      alphaMode: "no-premultiply-alpha",
      scaleMode: "nearest",
    });
    this.#noSheet = art
      ? null
      : new BufferImageSource({
          resource: new Uint8Array(4),
          width: 4,
          height: 1,
          format: "r8unorm",
          alphaMode: "no-premultiply-alpha",
          scaleMode: "nearest",
        });
    // nobody asks where the pictures are: without this Pixi would measure them
    this.#root.boundsArea = new Rectangle(0, 0, 4096, 4096);
    this.#twice.boundsArea = this.#root.boundsArea;

    const stands = standMesh(path);
    const fence = ({ materials, uvs }: Surface, material: number) => {
      let top = 0;
      for (let i = 0; i < materials.length; i++)
        if (materials[i] === material) top = Math.max(top, uvs[i * 2 + 1] ?? 0);
      return top;
    };
    this.#ground.uniforms.uLine.set([
      path.length,
      fence(this.#mesh, MATERIAL.nearFence),
      fence(this.#mesh, MATERIAL.farFence),
      fence(stands, MATERIAL.standFront),
    ]);
    const solidOf = ({ positions, uvs, materials, indices }: Surface) =>
      new Geometry({
        attributes: {
          aPosition: { buffer: vertices(positions), format: "float32x3" },
          aPlace: { buffer: vertices(uvs), format: "float32x2" },
          aMaterial: { buffer: vertices(Float32Array.from(materials)), format: "float32" },
        },
        indexBuffer: indices,
      });
    const many = (buffer: Buffer, size: number, names: readonly string[]) =>
      new Geometry({
        attributes: {
          aCorner: {
            buffer: vertices(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1])),
            format: "float32x2",
          },
          ...instanced(buffer, size, names),
        },
        indexBuffer: new Uint16Array([0, 1, 2, 0, 2, 3]),
        instanceCount: 0,
      });
    this.#pictureGeometry = many(this.#pictureBuffer, PICTURE_SIZE, [
      ...["aBox", "aLook", "aNear", "aFar"],
    ]);
    this.#veilGeometry = many(this.#veilBuffer, VEIL_SIZE, [
      ...["aTop", "aBottom", "aDeep", "aTone"],
    ]);
    this.#sprayGeometry = many(this.#sprayBuffer, SPRAY_SIZE, ["aBox", "aLook"]);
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
    const drawings = {
      camera,
      uRunners: art?.sheet.source ?? (this.#noSheet as TextureSource),
      uPalettes: this.#palettes,
    };
    // what covers goes first, so that no px is painted twice: the sky only paints what nothing covers,
    // and the veils go over everything
    this.#add(this.#root, this.#pictureGeometry, programs.picture(), drawings, solid(true));
    const still = { camera, ground: this.#ground };
    this.#add(this.#root, solidOf(stands), programs.stand(), still, solid(true));
    this.#add(this.#root, solidOf(this.#mesh), programs.ground(), still, solid(true));
    this.#add(this.#root, cover(), programs.sky(), { camera }, solid(true));
    this.#markMesh = art ? this.#addMarks(camera) : null;
    if (art) this.#add(this.#root, this.#sprayGeometry, programs.spray(), { camera }, solid(true));
    if (art) this.#add(this.#root, this.#veilGeometry, programs.veil(), drawings, veiled());
    this.#sheet = sheetOf(2, 2);
    this.#twiceShader = this.#add(
      this.#twice,
      cover(),
      programs.twice(),
      { uSheet: this.#sheet.colorTexture },
      solid(false),
    );
  }

  #add(
    to: Container,
    geometry: Geometry,
    glProgram: GlProgram,
    resources: Record<string, UniformGroup | TextureSource>,
    state: State,
  ): Shader {
    const shader = new Shader({ glProgram, resources });
    const mesh = new Mesh({ geometry, shader, state });
    this.#parts.push(mesh);
    to.addChild(mesh);
    return shader;
  }

  /** The marks of the impacts, over the turf and under everything else. */
  #addMarks(camera: UniformGroup): Mesh<Geometry, Shader> {
    const buffer = this.#markBuffer;
    const stride = MARK_SIZE * 4;
    const index: number[] = [];
    for (let m = 0; m < MARKS; m++)
      for (let i = 0; i < MARK_STEPS; i++) {
        const k = m * MARK_CORNERS + i * 2;
        index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
      }
    const geometry = new Geometry({
      attributes: {
        aPosition: { buffer, format: "float32x3", stride, offset: 0 },
        aPlace: { buffer, format: "float32x2", stride, offset: 12 },
        aMark: { buffer, format: "float32x4", stride, offset: 20 },
      },
      indexBuffer: new Uint16Array(index),
    });
    // the shadows lie at its very depth: it keeps none, and they go over it
    const flat = solid(true);
    flat.depthMask = false;
    this.#add(this.#root, geometry, programs.mark(), { camera }, flat);
    return this.#parts.at(-1) as Mesh<Geometry, Shader>;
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

  /** The picture of an instant. With art it says how each runner was drawn, until the next one. */
  draw(
    plan: ShotPlan,
    cam: RaceCamera,
    moment: Moment,
    spots: readonly Spot[],
    crew: RunnersPlan | null = null,
  ): readonly RunnerDraw[] {
    const { row } = moment;
    const { renderer, gl } = this.#gpu;
    // drawing on a lost context only leaves half-made programs behind
    if (gl.isContextLost()) return [];
    const pictures = this.#pictures;
    const veils = this.#veils;
    pictures.count = 0;
    veils.count = 0;
    this.#spray.count = 0;
    this.#marks.count = 0;
    this.#light = 1;
    this.#posts(cam);
    if (crew === null) this.#pins(plan, cam, row, spots);
    this.#move(plan, row);
    if (cam.punch)
      for (let i = 0; i < pictures.count * PICTURE_SIZE; i += PICTURE_SIZE)
        for (let k = i; k < i + 4; k++) pictures.data[k] = Math.round((pictures.data[k] ?? 0) / 2);
    const drawn = crew === null ? [] : this.#runners(plan, cam, moment, crew);
    this.#pictureGeometry.instanceCount = pictures.count;
    this.#pictureBuffer.update(Math.max(1, pictures.count) * PICTURE_SIZE * 4);
    this.#veilGeometry.instanceCount = veils.count;
    this.#veilBuffer.update(Math.max(1, veils.count) * VEIL_SIZE * 4);
    // one of no size when there is none: a program is only ready once it has drawn, and `warm` counts on it
    if (this.#spray.count === 0) this.#spray.data.fill(0, 0, SPRAY_SIZE);
    this.#sprayGeometry.instanceCount = Math.max(1, this.#spray.count);
    this.#sprayBuffer.update(Math.max(1, this.#spray.count) * SPRAY_SIZE * 4);
    if (this.#markMesh) {
      this.#markMesh.visible = this.#marks.count > 0;
      const left = this.#marks.count * MARK_SIZE;
      this.#marks.data.fill(0, left);
      this.#markBuffer.update();
    }
    if (!cam.punch) {
      this.#look(cam, renderer.width, renderer.height, 1);
      renderer.render(this.#root);
      return drawn;
    }
    this.#look(cam, renderer.width / 2, renderer.height / 2, 2);
    renderer.render({ container: this.#root, target: this.#sheet });
    renderer.render(this.#twice);
    return drawn;
  }

  /** Both pictures once, the close-up too: making its programs at the impact would be a jolt. */
  warm(
    plan: ShotPlan,
    cam: RaceCamera,
    moment: Moment,
    spots: readonly Spot[],
    crew: RunnersPlan | null = null,
  ): void {
    // as if every impact had just been, so that what draws them is made now too
    const all = { ...moment, since: () => 0.1 };
    this.draw(plan, { ...cam, punch: true }, all, spots, crew);
    this.draw(plan, { ...cam, punch: false }, all, spots, crew);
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
    if (this.#art === null) {
      this.#sprayGeometry.destroy(true);
      this.#markBuffer.destroy();
      this.#veilGeometry.destroy(true);
      this.#noSheet?.destroy();
    }
    this.#palettes.destroy();
    dropSheet(this.#sheet);
    this.#root.destroy();
    this.#twice.destroy();
  }

  #look(cam: RaceCamera, width: number, height: number, shrink: number): void {
    const u = this.#camera.uniforms;
    u.uSize.set([width, height, cam.focal / shrink, 1 - this.#light]);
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
    this.#ground.uniforms.uMove.set([b.x - a.x, b.y - a.y, run, row * CROWD_BEATS]);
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
    const { renderer } = this.#gpu;
    if (x > renderer.width || y > renderer.height || x + width < 0 || y + height < 0) return;
    this.#pictures.add(x, y, width, height, depth, kind, a, b);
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

  /** The eight with their drawings. The close-up asks for them in its own px: half as many. */
  #runners(
    plan: ShotPlan,
    cam: RaceCamera,
    { row, since, still }: Moment,
    crew: RunnersPlan,
  ): readonly RunnerDraw[] {
    const art = this.#art;
    if (art === null) return [];
    if (this.#draws?.plan !== crew) {
      const dives = art.looks.map((look) => look.dive);
      const impacts = impactsOf(plan.stage, dives);
      const bolts = boltsOf(plan.stage, dives);
      this.#draws = { plan: crew, out: runnerDraws(crew), impacts, bolts };
    }
    const shrink = cam.punch ? 2 : 1;
    const seen = {
      ...cam,
      width: cam.width / shrink,
      height: cam.height / shrink,
      top: (cam.top ?? 0) / shrink,
      focal: cam.focal / shrink,
    };
    const { list } = drawRunners(crew, seen, row, this.#draws.out);
    const scene = { path: this.#path, stage: plan.stage, sheets: art.sheet.art.sheets };
    const shake = [Math.round(cam.shake[0] / shrink), Math.round(cam.shake[1] / shrink)] as const;
    const bolts = new Map<number, readonly [Bolt, number]>();
    for (const bolt of this.#draws.bolts) {
      const seconds = since(bolt.row);
      if (!boltOn(bolt, row, seconds)) continue;
      bolts.set(bolt.lane, [bolt, seconds]);
      // only her own dive darkens the picture: with a rival's it would say where to look
      if (bolt.lane === plan.stage.followed && !still)
        this.#light = Math.min(this.#light, lightAt(bolt, row, seconds));
    }
    addRunners(
      this.#pictures,
      this.#veils,
      { ...scene, followed: plan.stage.followed, bolts, still },
      seen,
      row,
      list,
      shake,
    );
    let marks = 0;
    for (const impact of this.#draws.impacts) {
      const seconds = since(impact.row);
      if (marks < MARKS && addMark(this.#marks, this.#path, plan.stage, impact, seconds, row))
        marks++;
      addSpray(this.#spray, this.#path, seen, impact, seconds, still, shake, this.#pieces);
    }
    return list;
  }

  /** The stand-ins, without art: a pin in her colours. */
  #pins(plan: ShotPlan, cam: RaceCamera, row: number, spots: readonly Spot[]): void {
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
