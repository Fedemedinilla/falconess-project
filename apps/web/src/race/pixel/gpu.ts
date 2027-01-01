import "pixi.js/unsafe-eval";
import "pixi.js/mesh";
import { Ticker, WebGLRenderer } from "pixi.js";
import { startFlowTimer } from "../../ui/flowTimer";

/**
 * The video card of the pixel race (ADR-0056): one Pixi renderer and one canvas for the whole
 * session. A race puts the canvas in its page and takes it out; it never closes it, because WebKit
 * keeps counting a closed context and after some fifteen it takes another live one away.
 *
 * The context is made here and not by Pixi: it has to be WebGL 2 (Pixi would go on with WebGL 1
 * without a word) and alive. Without one, or when a lost one does not come back, the race falls back
 * to the drawn view. Two holes of Pixi 8.24.0 with a lost context are closed in
 * `patches/pixi.js@8.24.0.patch`.
 */
export type Gpu = {
  readonly renderer: WebGLRenderer;
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  /** Called when a lost context is back: what was on the canvas is gone. */
  onBack(listener: () => void): () => void;
  /** The picture comes out empty: start again on another canvas, or give up. */
  fail(): void;
};

/** What a page sees: still starting, ready, or no video card for this session. */
export type GpuState = Gpu | "starting" | "none";

/** The colour of a picture nothing was drawn on: no shader of ours ever writes it. */
export const BLANK = 0xff00ff;
/** A lost context has this long to come back, with the page on the screen. */
const BACK_MS = 3000;
/** Canvases a session may use: the first one and one more. */
const CANVASES = 2;
const OPTIONS: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: true,
  stencil: true,
  premultipliedAlpha: true,
  preserveDrawingBuffer: false,
  powerPreference: "high-performance",
  // drawn by the processor it would crawl: then the drawn view is the better one
  failIfMajorPerformanceCaveat: true,
};

let state: GpuState | undefined;
let used = 0;
const listeners = new Set<() => void>();
const tell = (next: GpuState) => {
  state = next;
  for (const listener of [...listeners]) listener();
};

async function open(): Promise<Gpu> {
  const canvas = document.createElement("canvas");
  canvas.style.display = "block";
  canvas.style.imageRendering = "pixelated";
  const gl = canvas.getContext("webgl2", OPTIONS);
  if (gl === null) throw new Error("no WebGL 2");
  // Safari may hand over a context that is already lost
  if (gl.isContextLost()) throw new Error("the context was born lost");
  const renderer = new WebGLRenderer();
  await renderer.init({
    canvas,
    context: gl,
    width: 2,
    height: 2,
    resolution: 1,
    antialias: false,
    depth: true,
    backgroundColor: BLANK,
    backgroundAlpha: 1,
    clearBeforeRender: true,
    // only what this folder imports
    skipExtensionImports: true,
    // the race frees what it loads; Pixi would unload what the impact uses once a minute
    gcActive: false,
  });
  if (gl.isContextLost()) throw new Error("the context was lost while it started");
  // Pixi leaves a clock running for its clean-ups, on every frame of the page: nobody needs it
  Ticker.system.autoStart = false;
  Ticker.system.stop();

  const back = new Set<() => void>();
  let stopWaiting: (() => void) | undefined;
  let over = false;
  const gpu: Gpu = {
    renderer,
    canvas,
    gl,
    onBack(listener) {
      back.add(listener);
      return () => {
        back.delete(listener);
      };
    },
    fail() {
      if (over) return;
      over = true;
      stopWaiting?.();
      canvas.remove();
      void start();
    },
  };
  // Pixi put its own listeners first: by now its half is done
  canvas.addEventListener("webglcontextlost", () => {
    stopWaiting?.();
    stopWaiting = startFlowTimer(BACK_MS, gpu.fail);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    if (over || gl.isContextLost()) return;
    stopWaiting?.();
    for (const listener of [...back]) listener();
  });
  return gpu;
}

async function start(): Promise<void> {
  tell("starting");
  while (used < CANVASES) {
    used++;
    try {
      tell(await open());
      return;
    } catch {
      // the next canvas, or the drawn view
    }
  }
  tell("none");
}

export function subscribeGpu(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The session's video card. The first one who asks starts it. */
export function gpuState(): GpuState {
  if (state === undefined) void start();
  return state ?? "starting";
}

// the next version of this module opens its own; this canvas would stay as a live context
import.meta.hot?.dispose(() => {
  if (state !== undefined && typeof state === "object") state.renderer.destroy(true);
});
