import { ImageSource, type TextureSource } from "pixi.js";
import type { RaceArt } from "../art/look";
import type { Gpu } from "./gpu";

/** The sheet of the runners on the video card, px by px the one of the package. */
export type ArtSheet = { readonly art: RaceArt; readonly source: TextureSource };

const RUNNERS = "runners.webp";
/** Rows read back at a time: the whole sheet at once would be 21 MB. */
const ROWS = 128;

const opened = new WeakMap<Gpu, Map<RaceArt, Promise<ArtSheet | null>>>();

/**
 * Puts the sheet on the video card, once per canvas, and reads it back: its px are indices of a
 * palette, and a browser that touches their colours on the way (a profile, an alpha) would draw
 * nonsense. Null when it is not the one of the manifest: the race goes to the drawn view (ADR-0057).
 */
export function openArt(gpu: Gpu, art: RaceArt): Promise<ArtSheet | null> {
  const sheets = opened.get(gpu) ?? new Map<RaceArt, Promise<ArtSheet | null>>();
  opened.set(gpu, sheets);
  let sheet = sheets.get(art);
  if (sheet === undefined) {
    sheet = open(gpu, art).catch(() => null);
    sheets.set(art, sheet);
  }
  return sheet;
}

async function open(gpu: Gpu, art: RaceArt): Promise<ArtSheet | null> {
  const said = art.manifest.files[RUNNERS];
  // a width that is not a multiple of 4 comes out black: the rows of a texture go by four bytes
  if (said === undefined || !("pixels" in said) || said.width % 4 !== 0) return null;
  const image = new Image();
  image.src = art.runners;
  await image.decode();
  if (image.naturalWidth !== said.width || image.naturalHeight !== said.height) return null;
  const source = new ImageSource({
    resource: image,
    format: "r8unorm",
    alphaMode: "no-premultiply-alpha",
    scaleMode: "nearest",
    autoGenerateMipmaps: false,
  });
  const px = readBack(gpu, source, said.width, said.height);
  if (px !== null && (await pixelsHash(px, said.width, said.height)) === said.pixels)
    return { art, source };
  source.destroy();
  return null;
}

/** What the video card has, one byte a px from the top. Null when it cannot say. */
function readBack(
  { renderer, gl }: Gpu,
  source: TextureSource,
  width: number,
  height: number,
): Uint8Array | null {
  renderer.texture.initSource(source);
  const { texture } = renderer.texture.getGlSource(source);
  const frame = gl.createFramebuffer();
  const out = new Uint8Array(width * height);
  const some = new Uint8Array(width * ROWS * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  const whole = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  for (let y = 0; whole && y < height; y += ROWS) {
    const rows = Math.min(ROWS, height - y);
    gl.readPixels(0, y, width, rows, gl.RGBA, gl.UNSIGNED_BYTE, some);
    for (let i = 0; i < width * rows; i++) out[y * width + i] = some[i * 4] ?? 0;
  }
  gl.deleteFramebuffer(frame);
  // Pixi remembers what was bound, and this went behind its back
  renderer.resetState();
  return whole && !gl.isContextLost() ? out : null;
}

/** The hash the factory writes: «(height, width)» and then the indices. */
async function pixelsHash(px: Uint8Array, width: number, height: number): Promise<string> {
  const size = new TextEncoder().encode(`(${height}, ${width})`);
  const all = new Uint8Array(size.length + px.length);
  all.set(size);
  all.set(px, size.length);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", all));
  return Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
}
