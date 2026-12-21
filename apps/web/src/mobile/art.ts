/**
 * Provisional art of the Falconess (AI-generated, declared as such on screen, T15): the
 * full-body splash of the week menu and the chibi of the training screen and the roster. The images
 * the owner drew with the v7.5 system (2026-12-02: body and chibi on a green key, cut out by
 * docs/design/arte/recorte.py; no wings until their own design), as WebP files Vite inlines in the
 * Artifact. The training scenes are older, from the approved phone prototype.
 */
import type { TrainingKind } from "@falconess/schema";
import alcotanaChibi from "./art/alcotana-chibi.webp";
import alcotanaSplash from "./art/alcotana-splash.webp";
import caracaraChibi from "./art/caracara-chibi.webp";
import caracaraSplash from "./art/caracara-splash.webp";
import cernicalaChibi from "./art/cernicala-chibi.webp";
import cernicalaSplash from "./art/cernicala-splash.webp";
import eleonoraChibi from "./art/eleonora-chibi.webp";
import eleonoraSplash from "./art/eleonora-splash.webp";
import peregrinaChibi from "./art/peregrina-chibi.webp";
import peregrinaSplash from "./art/peregrina-splash.webp";
import peregrinaTrainAgility from "./art/peregrina-train-agility.webp";
import peregrinaTrainRiskFlight from "./art/peregrina-train-risk-flight.webp";
import peregrinaTrainSimulator from "./art/peregrina-train-simulator.webp";
import peregrinaTrainStamina from "./art/peregrina-train-stamina.webp";
import peregrinaTrainTechnique from "./art/peregrina-train-technique.webp";
import alcotanaWallpaper from "./art/wallpapers/alcotana-dragonfly.webp";
import caracaraWallpaper from "./art/wallpapers/caracara-cold-one.webp";
import cernicalaWallpaper from "./art/wallpapers/cernicala-exact-coffee.webp";
import eleonoraWallpaper from "./art/wallpapers/eleonora-gala-back-door.webp";
import peregrinaWallpaper from "./art/wallpapers/peregrina-brain-freeze.webp";

/**
 * A training's illustration (owner 2026-11-11, Gemini from her splash): a 9:16 scene that fills
 * the training screen, placed so her face (`fx`, `fy`: fractions of the image) lands in the open
 * part of the screen between the top bar and the stats.
 */
export type TrainingArt = {
  readonly src: string;
  /** Natural size, px. */
  readonly w: number;
  readonly h: number;
  readonly fx: number;
  readonly fy: number;
};

export type RunnerArt = {
  readonly splash: string;
  /** Her chibi, if she has one yet: without it the screens that show it show her initial or nothing. */
  readonly chibi?: string;
  /** Framing of the splash: width/height, height of the face and horizontal axis (fractions). */
  readonly ar: number;
  readonly fy: number;
  readonly cx: number;
  /** Horizontal center of her face (fraction of the width), where it differs from `cx`. */
  readonly fx?: number;
  /**
   * Size of the splash in the menu, relative to the others (1 by default; owner 2026-12-03): a
   * slim Falconess with small folded wings is drawn larger so she fills the hero as much as one
   * with wide wings.
   */
  readonly scale?: number;
  /** Her training scenes, by training; a training without one shows the chibi. */
  readonly training?: Partial<Record<TrainingKind, TrainingArt>>;
};

const ART: Readonly<Record<string, RunnerArt>> = {
  /*
   * The splashes have no wings (owner 2026-12-05): the wings become a layer of the equipped frame
   * (docs/design/alas-y-arte.md, section 11). The originals are in docs/design/arte/splash/.
   * `fy`, `cx` and `fx` were measured on each image.
   */
  peregrina: {
    splash: peregrinaSplash,
    chibi: peregrinaChibi,
    ar: 0.472,
    fy: 0.1,
    cx: 0.5,
    fx: 0.52,
    training: {
      "train:agility": { src: peregrinaTrainAgility, w: 720, h: 1290, fx: 0.63, fy: 0.23 },
      "train:stamina": { src: peregrinaTrainStamina, w: 720, h: 1290, fx: 0.5, fy: 0.4 },
      "train:risk-flight": { src: peregrinaTrainRiskFlight, w: 720, h: 1290, fx: 0.56, fy: 0.33 },
      "train:technique": { src: peregrinaTrainTechnique, w: 720, h: 1290, fx: 0.47, fy: 0.35 },
      "train:simulator": { src: peregrinaTrainSimulator, w: 720, h: 1290, fx: 0.46, fy: 0.225 },
    },
  },
  cernicala: { splash: cernicalaSplash, chibi: cernicalaChibi, ar: 0.315, fy: 0.11, cx: 0.47 },
  caracara: {
    splash: caracaraSplash,
    chibi: caracaraChibi,
    ar: 0.457,
    fy: 0.15,
    cx: 0.38,
    fx: 0.43,
  },
  /** SR (owner 2026-12-02). */
  eleonora: { splash: eleonoraSplash, chibi: eleonoraChibi, ar: 0.337, fy: 0.11, cx: 0.49 },
  /** SR (owner 2026-12-05; chibi 2026-12-06, drawn against Peregrina's chibi as reference). */
  alcotana: {
    splash: alcotanaSplash,
    chibi: alcotanaChibi,
    ar: 0.538,
    fy: 0.12,
    cx: 0.46,
    fx: 0.45,
  },
};

/** Her art, if she has any yet. */
export function runnerArt(falconessId: string): RunnerArt | undefined {
  return ART[falconessId];
}

/**
 * Every image of the Falconess' art, in the order the screens need it: the splashes (the pick,
 * the week menu), the chibis (the boxes, training), then the training scenes (`preload.ts`).
 */
export function artUrls(): string[] {
  const all = Object.values(ART);
  return [
    ...all.map((a) => a.splash),
    ...all.flatMap((a) => (a.chibi ? [a.chibi] : [])),
    ...all.flatMap((a) => Object.values(a.training ?? {}).map((t) => t.src)),
  ];
}

/**
 * Her wallpaper (owner 2026-12-07, PR #97), the first reward of cosmetic level 2 (ADR-0026 §6):
 * «Colección» shows it in her sheet. Asked only when it is shown, never preloaded (`artUrls`).
 */
const WALLPAPERS: Readonly<Record<string, string>> = {
  alcotana: alcotanaWallpaper,
  caracara: caracaraWallpaper,
  cernicala: cernicalaWallpaper,
  eleonora: eleonoraWallpaper,
  peregrina: peregrinaWallpaper,
};

export function wallpaperOf(falconessId: string): string | undefined {
  return WALLPAPERS[falconessId];
}
