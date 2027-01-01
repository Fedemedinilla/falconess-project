import { z } from "zod";
import { Slug, Style } from "./core.js";

/**
 * The race art package (ADR-0057): what the private art factory exports and the web's race view
 * reads. Two sheets of palette indices (lossless grey WebP, 0 = transparent), `sheets.json` (where
 * every drawing is, its colours and who wears what) and `manifest.json` (size, hashes, provenance
 * and approval). `packages/sim` never reads it. `raceArtProblems` checks what the shapes cannot.
 */
export const RACE_ART_FORMAT = 1;
/** The whole package, manifest included (ADR-0057, «Pesos»: the Demo). */
export const RACE_ART_LIMIT_BYTES = 1_200_000;
/** Colours a runner's palette may name, without the transparent index (ADR-0057, 2027-01-01). */
export const RACE_ART_MAX_COLORS = 128;
/** An index no drawing uses. */
export const RACE_ART_NO_COLOR = "ff00ff";

const Count = z.number().int().min(1);
const Whole = z.number().int().min(0);
const Num = z.number();
const Pair = z.tuple([Num, Num]);
const Sha256 = z.string().regex(/^[0-9a-f]{64}$/, "expected a SHA-256");
/** A colour without «#»: palettes are these, glued, one per index. */
const Hex = z.string().regex(/^[0-9a-f]{6}$/, "expected rrggbb");
const Palette = z.string().regex(/^(?:[0-9a-f]{6}){2,256}$/, "expected 2 to 256 glued rrggbb");
/** Scenery and palettes also use `|` and `/`: `banner|0|3`, `face/rival-beak/koryu`. */
const ArtKey = z.string().regex(/^[a-z0-9]+(?:[-|/][a-z0-9]+)*$/, "expected an art key");
/** x, y, width, height in a sheet. */
const Rect = z.tuple([Whole, Whole, Count, Count]);

export const RaceArtState = z.enum(["approved", "provisional"]);
export type RaceArtState = z.infer<typeof RaceArtState>;
export const RaceArtView = z.enum(["intro", "low", "mid", "under"]);
export type RaceArtView = z.infer<typeof RaceArtView>;

/** Pose groups: the run (contact and air of each foot), steps, burst, special, air, dive, landing. */
export const RaceArtPose = z.enum([
  ...["cL", "aL", "cR", "aR", "pR", "tL"],
  ...["ign", "dash", "settle", "dashLow", "dashWide", "finish"],
  ...["take", "low", "stoop", "pull"],
  ...["lunge", "stomp", "point", "skid"],
] as const);
export type RaceArtPose = z.infer<typeof RaceArtPose>;
const Landing = RaceArtPose.extract(["lunge", "stomp", "point", "skid"]);

/** ground, spine, ballL and ballR, in every drawing; its jets follow, as many as its wing has. */
export const RACE_ART_ANCHORS = 4;

/** `[x, y, width, height, …points]`: points from the corner of the drawing, times `points.scale`. */
export const RaceArtFrame = z.array(z.number().int()).min(4);
export type RaceArtFrame = z.infer<typeof RaceArtFrame>;

/** How a Falconess of the game looks. */
export const RaceArtLook = z.strictObject({
  body: Slug,
  wing: Slug,
  run: Slug,
  dive: Slug,
  fire: Slug,
  provisional: z.boolean(),
});
export type RaceArtLook = z.infer<typeof RaceArtLook>;

export const RaceArtDive = z.strictObject({
  landing: Landing,
  trail: z.strictObject({
    lines: Whole,
    gap: Num,
    width: Num,
    tones: z.array(Num).min(1),
    profile: z.array(Pair).min(1),
    period: Num,
    bend: Num,
    steps: z.array(Pair),
    converge: Num,
  }),
  impact: z.strictObject({
    burst: z.enum(["star", "anvil", "needle"]),
    size: Num,
    points: Whole,
    rays: Whole,
    ring: z.tuple([Num, Num, Num, Num]),
    chips: Num,
  }),
  dust: z.strictObject({ lobes: Whole, size: Num, spread: Num, height: Num }),
  ground: z.strictObject({
    mark: z.enum(["crater", "cracks", "cuts"]),
    lines: Whole,
    width: Num,
    light: Pair,
  }),
  surge: z.strictObject({
    length: Num,
    width: Num,
    bend: Num,
    flame: Num,
    kick: Num,
    full: Num,
    lag: Num,
  }),
  timing: z.strictObject({
    freeze: Whole,
    punch: Whole,
    hold: Num,
    fade: Num,
    end: z.enum(["shatter", "drain", "close"]),
    burst: Num,
    dim: Pair,
  }),
  /** Shapes drawn once in the factory, so the game needs no chance: angle and reach, and so on. */
  spikes: z.array(Pair),
  beams: z.array(z.tuple([Num, Num, Num])),
  lobes: z.tuple([z.array(Pair), z.array(Pair)]),
});
export type RaceArtDive = z.infer<typeof RaceArtDive>;

export const RaceArtSheets = z.strictObject({
  format: z.literal(RACE_ART_FORMAT),
  size: z.union([z.literal(56), z.literal(64)]),
  /** Drawn sizes, as parts of `size`, largest first. */
  tiers: z.array(z.number().positive().max(1)).min(1),
  views: z.record(RaceArtView, z.strictObject({ azimuth: Num, elevation: Num })),
  points: z.strictObject({
    scale: Count,
    /** The body's, then the jets of the wing that has most; a wing with fewer leaves the last out. */
    order: z.tuple(
      [z.literal("ground"), z.literal("spine"), z.literal("ballL"), z.literal("ballR")],
      z.string().regex(/^jet\d$/, "expected a jet"),
    ),
  }),
  looks: z.record(Slug, RaceArtLook),
  /** The common bodies, by drawn wing: rivals, and any Falconess without a look. */
  rivals: z.record(Slug, z.strictObject({ body: Slug, run: Slug })),
  makers: z.record(Slug, z.strictObject({ fire: Slug })),
  /** Which wing is drawn: by the frame's id, else by its style. */
  wings: z.strictObject({ frames: z.record(Slug, Slug), styles: z.record(Style, Slug) }),
  drawnWings: z.record(Slug, z.strictObject({ clearance: Num, flame: Pair, jets: Count })),
  bodies: z.record(
    Slug,
    z.strictObject({
      wing: Slug,
      run: Slug,
      tall: z.number().positive(),
      feet: z.array(Num).min(1),
      landing: Landing,
    }),
  ),
  runs: z.record(Slug, z.strictObject({ stride: z.number().positive() })),
  gait: z.strictObject({
    metresPerUnit: z.number().positive(),
    footLateral: Num,
    contacts: Count,
    airs: Count,
    strideMetres: z.strictObject({ base: Num, perMetrePerSecond: Num }),
  }),
  dives: z.record(Slug, RaceArtDive),
  fires: z.record(
    Slug,
    z.strictObject({
      tones: z.tuple([Hex, Hex, Hex, Hex]),
      trail: z.array(z.tuple([Hex, Num])).min(1),
    }),
  ),
  scenery: z.record(
    ArtKey,
    z.strictObject({
      width: Count,
      /** `[q, x, y, width, height]`: the piece at 1.09^q of its size. */
      steps: z.array(z.tuple([z.number().int(), Whole, Whole, Count, Count])).min(1),
    }),
  ),
  /** The heads of the ribbon, by body, in the scenery sheet. */
  faces: z.record(Slug, Rect),
  ground: z.record(z.enum(["trk", "mea", "soil", "sand", "riv", "road"]), z.array(Hex).length(11)),
  /** By body, `body/maker` for a common body, scenery piece, or `face/…` for the ribbon. */
  palettes: z.record(ArtKey, Palette),
  /** `body/view/tier` → pose → drawings. Null: `take` 0, which no camera shows. */
  frames: z.record(ArtKey, z.partialRecord(RaceArtPose, z.array(RaceArtFrame.nullable()).min(1))),
});
export type RaceArtSheets = z.infer<typeof RaceArtSheets>;

const Sheet = z.strictObject({
  sha256: Sha256,
  bytes: Count,
  width: Count,
  height: Count,
  /** SHA-256 of the decoded indices: the factory's checks read the pixels. */
  pixels: Sha256,
});

export const RaceArtManifest = z.strictObject({
  format: z.literal(RACE_ART_FORMAT),
  id: Slug,
  size: RaceArtSheets.shape.size,
  tiers: RaceArtSheets.shape.tiers,
  /** Provisional while one piece is: such a package stays out of the published pages. */
  state: RaceArtState,
  limitBytes: Count.max(RACE_ART_LIMIT_BYTES),
  files: z.strictObject({
    "runners.webp": Sheet,
    "scenery.webp": Sheet,
    "sheets.json": z.strictObject({ sha256: Sha256, bytes: Count }),
  }),
  /** Every body, and `scenery`. */
  pieces: z.record(Slug, z.strictObject({ state: RaceArtState, seal: Sha256 })),
  provenance: z.strictObject({
    method: z.string().min(1),
    tool: z.string().min(1),
    version: z.string().min(1),
    date: z.iso.date(),
    license: z.string().min(1),
    generativeAi: z.boolean(),
    sourceKey: Sha256,
  }),
});
export type RaceArtManifest = z.infer<typeof RaceArtManifest>;

const RUN = ["cL", "aL", "cR", "aR"] as const;
const FLIGHT = ["take", "low", "stoop", "pull"] as const;
/** What a view of a body needs, so that no event of a race is left without a drawing. */
const NEEDS: Record<RaceArtView, readonly RaceArtPose[]> = {
  low: [...RUN, ...FLIGHT, "pR", "tL", "ign", "dash", "settle"],
  mid: [...RUN, ...FLIGHT],
  intro: [...RUN, "take", "low"],
  under: FLIGHT,
};
/** The views no body goes without, and the ones where she lands. */
const ALWAYS: readonly RaceArtView[] = ["low", "mid"];
/** A Falconess with a look bursts and finishes in her own way. */
const SPECIAL: readonly RaceArtPose[] = ["dashLow", "dashWide", "finish"];
/** How far outside its drawing a point may fall, as a part of her height: the ground is below. */
const POINT_SLACK = 0.6;

/** The colours a palette names, without the transparent index and the unused ones. */
export function raceArtColors(palette: string): number {
  const colors = new Set(
    (palette.slice(6).match(/.{6}/g) ?? []).filter((c) => c !== RACE_ART_NO_COLOR),
  );
  return colors.size;
}

/** What is wrong inside a package whose files already have the right shape; empty when nothing. */
export function raceArtProblems(manifest: RaceArtManifest, sheets: RaceArtSheets): string[] {
  const out: string[] = [];
  const need = (table: object, id: string, what: string) => {
    if (!Object.hasOwn(table, id)) out.push(`${what}: "${id}" does not exist`);
  };
  const { bodies, drawnWings, runs, fires, dives, palettes } = sheets;

  if (manifest.size !== sheets.size) out.push("size: manifest and sheets differ");
  if (String(manifest.tiers) !== String(sheets.tiers))
    out.push("tiers: manifest and sheets differ");
  if (sheets.tiers.some((t, i) => i > 0 && t >= (sheets.tiers[i - 1] ?? 0)))
    out.push("tiers: not from largest to smallest");
  const jets = Math.max(...Object.values(drawnWings).map((w) => w.jets));
  const named = sheets.points.order.slice(RACE_ART_ANCHORS);
  if (String(named) !== String(Array.from({ length: jets }, (_, i) => `jet${i}`)))
    out.push(`points: names ${named.length} jets, and the wing with most has ${jets}`);

  // who wears what
  const wears = (what: string, bodyId: string, wing: string, run: string) => {
    need(drawnWings, wing, `${what} wing`);
    need(runs, run, `${what} run`);
    need(bodies, bodyId, `${what} body`);
    const body = bodies[bodyId];
    if (body && (body.wing !== wing || body.run !== run))
      out.push(`${what}: body "${bodyId}" is drawn with ${body.wing} and ${body.run}`);
  };
  for (const [id, look] of Object.entries(sheets.looks)) {
    wears(`look ${id}`, look.body, look.wing, look.run);
    need(dives, look.dive, `look ${id} dive`);
    need(fires, look.fire, `look ${id} fire`);
    const landing = dives[look.dive]?.landing;
    if (landing && bodies[look.body] && bodies[look.body]?.landing !== landing)
      out.push(`look ${id}: its dive lands in "${landing}" and its body does not`);
    if (look.provisional && manifest.pieces[look.body]?.state === "approved")
      out.push(`look ${id}: provisional with an approved piece`);
  }
  for (const [wing, r] of Object.entries(sheets.rivals))
    wears(`rival ${wing}`, r.body, wing, r.run);
  for (const [id, m] of Object.entries(sheets.makers)) need(fires, m.fire, `maker ${id} fire`);
  for (const [id, wing] of [
    ...Object.entries(sheets.wings.frames),
    ...Object.entries(sheets.wings.styles),
  ]) {
    need(drawnWings, wing, `wing of ${id}`);
    need(sheets.rivals, wing, `common body for the wing of ${id}`);
  }

  // colours: a common body has one palette per maker, all of the same length
  const common = new Set(Object.values(sheets.rivals).map((r) => r.body));
  for (const id of Object.keys(bodies)) {
    const makers = Object.keys(sheets.makers);
    const keys = common.has(id) ? makers.map((m) => `${id}/${m}`) : [id];
    for (const key of keys) {
      need(palettes, key, "palette");
      need(palettes, `face/${key}`, "palette");
      const n = raceArtColors(palettes[key] ?? "");
      if (n > RACE_ART_MAX_COLORS) out.push(`colors: ${key} has ${n}, over ${RACE_ART_MAX_COLORS}`);
    }
    for (const face of ["", "face/"])
      if (new Set(keys.map((k) => palettes[face + k]?.length)).size > 1)
        out.push(`palette: ${face}${id} changes length with its maker`);
    need(sheets.faces, id, "face");
  }

  // the drawings
  const inside = (file: "runners.webp" | "scenery.webp", what: string, rect: readonly number[]) => {
    const [x = -1, y = -1, w = 0, h = 0] = rect;
    const sheet = manifest.files[file];
    if (x < 0 || y < 0 || w < 1 || h < 1 || x + w > sheet.width || y + h > sheet.height)
      out.push(`${what}: outside ${file}`);
  };
  const counts = new Map<string, number>();
  for (const [key, poses] of Object.entries(sheets.frames)) {
    const [bodyId = "", view = "", tier = "", ...rest] = key.split("/");
    const body = bodies[bodyId];
    const part = /^\d$/.test(tier) ? sheets.tiers[Number(tier)] : undefined;
    if (!body || !Object.hasOwn(sheets.views, view) || part === undefined || rest.length > 0) {
      out.push(`frames ${key}: not a body/view/tier of the package`);
      continue;
    }
    const slack = POINT_SLACK * sheets.size * part * body.tall;
    const points = RACE_ART_ANCHORS + (drawnWings[body.wing]?.jets ?? 0);
    for (const [pose, frames] of Object.entries(poses)) {
      const what = `frames ${key} ${pose}`;
      const n = counts.get(`${bodyId} ${pose}`) ?? frames.length;
      counts.set(`${bodyId} ${pose}`, n);
      if (frames.length !== n) out.push(`${what}: ${frames.length} drawings, ${n} elsewhere`);
      frames.forEach((f, i) => {
        if (f === null) {
          if (pose !== "take" || i !== 0) out.push(`${what} ${i}: missing drawing`);
          return;
        }
        if (f.length !== 4 + 2 * points)
          out.push(`${what} ${i}: ${(f.length - 4) / 2} anchors, expected ${points}`);
        inside("runners.webp", `${what} ${i}`, f);
        const [, , w = 0, h = 0, ...at] = f;
        const far = at.some((v, k) => {
          const px = v / sheets.points.scale;
          return px < -slack || px > (k % 2 === 0 ? w : h) + slack;
        });
        if (far) out.push(`${what} ${i}: an anchor far from the drawing`);
      });
    }
  }
  const looking = new Set(Object.values(sheets.looks).map((l) => l.body));
  for (const [id, body] of Object.entries(bodies)) {
    for (const view of RaceArtView.options) {
      const drawn = Object.keys(sheets.frames).filter((k) => k.startsWith(`${id}/${view}/`));
      const always = ALWAYS.includes(view);
      if (always && drawn.length === 0) out.push(`body ${id}: no drawing in view ${view}`);
      const needed = [...NEEDS[view], ...(always ? [body.landing] : [])];
      if (view === "low" && looking.has(id)) needed.push(...SPECIAL);
      for (const key of drawn)
        for (const pose of needed)
          if (!sheets.frames[key]?.[pose]) out.push(`frames ${key}: no "${pose}"`);
    }
    if (body.feet.length !== sheets.gait.contacts)
      out.push(`body ${id}: feet are not the contacts`);
    for (const pose of RUN) {
      const n = pose.startsWith("c") ? sheets.gait.contacts : sheets.gait.airs;
      if ((counts.get(`${id} ${pose}`) ?? n) !== n)
        out.push(`body ${id}: ${pose} is not ${n} long`);
    }
  }
  for (const [id, piece] of Object.entries(sheets.scenery)) {
    need(palettes, id, "palette");
    for (const [q, ...rect] of piece.steps) inside("scenery.webp", `scenery ${id} ${q}`, rect);
  }
  for (const [id, rect] of Object.entries(sheets.faces)) {
    need(bodies, id, "body of a face");
    inside("scenery.webp", `face ${id}`, rect);
  }

  // approval
  const pieces = [...Object.keys(bodies), "scenery"];
  for (const id of pieces) need(manifest.pieces, id, "piece");
  for (const id of Object.keys(manifest.pieces))
    if (!pieces.includes(id)) out.push(`piece: "${id}" is not in the sheets`);
  const waiting = Object.values(manifest.pieces).some((p) => p.state === "provisional");
  if ((manifest.state === "provisional") !== waiting)
    out.push(`state: ${manifest.state}, but its pieces say otherwise`);
  return out;
}
