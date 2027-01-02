import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, matchesGlob, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  RACE_ART_LIMIT_BYTES,
  RaceArtManifest,
  RaceArtSheets,
  type RaceArtState,
} from "@falconess/schema";

/**
 * The only module that may read a package that is still provisional: the race of the trial, which
 * opens with a button that says it is a test (owner, 2026-12-31; ADR-0057, «El botón de prueba»).
 * Letting another one read it needs the owner's yes.
 */
export const PROVISIONAL_ART_READER = "src/gm/carrera/pixelRace.tsx";
export const mayShip = (state: RaceArtState) => state === "approved";

export const WEB = fileURLToPath(new URL("../../../..", import.meta.url));
export const ART = join(WEB, "src/race/art");
/** The package of the Demo, copied as the factory exports it. */
export const PACKAGE = join(ART, "demo");

export const readPackage = (file: string): unknown =>
  JSON.parse(readFileSync(join(PACKAGE, file), "utf8"));

/** Every file of `dir` and its folders. */
export function filesOf(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name));
}

/** The size a lossless WebP says it has; null when it is not one. */
export function losslessSize(b: Uint8Array): { width: number; height: number } | null {
  const text = (at: number) => String.fromCharCode(...b.subarray(at, at + 4));
  if (b.length < 25 || text(0) !== "RIFF" || text(8) !== "WEBP" || text(12) !== "VP8L") return null;
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (view.getUint32(4, true) + 8 !== b.length || b[20] !== 0x2f) return null;
  const bits = view.getUint32(21, true);
  return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
}

/** The files with the bytes of one of the package, whatever their name. */
export function packageCopies(files: readonly string[]): string[] {
  const own = new Map(filesOf(PACKAGE).map((f) => [statSync(f).size, sha256(readFileSync(f))]));
  return files.filter((f) => {
    const hash = own.get(statSync(f).size);
    return hash !== undefined && hash === sha256(readFileSync(f));
  });
}

const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

/** What is wrong with the files of a package folder against its manifest. */
export function fileProblems(files: ReadonlyMap<string, Uint8Array>): string[] {
  const own = files.get("manifest.json");
  if (!own) return ["manifest.json: missing"];
  const manifest = RaceArtManifest.parse(JSON.parse(new TextDecoder().decode(own)));
  const out: string[] = [];
  for (const [name, said] of Object.entries(manifest.files)) {
    const bytes = files.get(name);
    if (!bytes) {
      out.push(`${name}: missing`);
      continue;
    }
    if (bytes.length !== said.bytes) out.push(`${name}: ${bytes.length} bytes, not ${said.bytes}`);
    if (sha256(bytes) !== said.sha256) out.push(`${name}: not the file of the manifest`);
    if (!("width" in said)) continue;
    const size = losslessSize(bytes);
    if (size?.width !== said.width || size.height !== said.height)
      out.push(`${name}: not a lossless WebP of ${said.width} × ${said.height}`);
  }
  for (const name of files.keys())
    if (name !== "manifest.json" && !Object.hasOwn(manifest.files, name))
      out.push(`${name}: not in the manifest`);
  const total = [...files.values()].reduce((n, b) => n + b.length, 0);
  if (total > RACE_ART_LIMIT_BYTES)
    out.push(`the package weighs ${total} bytes, over ${RACE_ART_LIMIT_BYTES}`);
  return out;
}

/**
 * The files of the package that a source file names in an import, a glob, a `new URL` or a style's
 * `url()`. It reads every quoted path instead of the import syntax: too strict rather than blind.
 */
export function packageFilesNamed(file: string, source: string, pack: readonly string[]): string[] {
  const named = [...source.matchAll(/(["'`])([^"'`\n]+)\1|url\(([^"')]+)\)/g)]
    .map((m) => (m[2] ?? m[3] ?? "").replace(/^!/, "").replace(/[?#].*$/, ""))
    .filter((p) => /^\.{0,2}\//.test(p));
  const paths = named.map((p) => (p.startsWith("/") ? join(WEB, p) : resolve(dirname(file), p)));
  return pack.filter((f) => paths.some((p) => p === f || (/[*{?[]/.test(p) && matchesGlob(f, p))));
}

/** Every source the builds can start from: not the tests nor these helpers, which never ship. */
export function appSources(): string[] {
  return [...filesOf(join(WEB, "src")), join(WEB, "index.html"), join(WEB, "vite.config.ts")]
    .filter((f) => /\.(?:tsx?|m?js|css|html)$/.test(f))
    .filter((f) => !/\.test\.tsx?$/.test(f) && !f.startsWith(`${ART}/testing/`) && existsSync(f));
}

export const shown = (file: string) => relative(WEB, file).replaceAll("\\", "/");

/**
 * Does a built file carry the package? By how each of its files starts in base64 (a file apart, or
 * inlined in the page) and by strings of the JSON, which an import turns into code. The builder
 * drops the sections nobody uses, so each of the large ones has its own: drawings, scenery, colours.
 */
export function carriesPackage(built: string): boolean {
  const starts = filesOf(PACKAGE).map((f) => readFileSync(f).subarray(0, 300).toString("base64"));
  const { palettes, frames, scenery } = RaceArtSheets.parse(readPackage("sheets.json"));
  const { provenance } = RaceArtManifest.parse(readPackage("manifest.json"));
  const names = [...Object.keys(frames), ...Object.keys(scenery).filter((k) => k.includes("|"))];
  const marks = [...starts, ...Object.values(palettes), ...names, provenance.sourceKey];
  return marks.some((s) => built.includes(s));
}
