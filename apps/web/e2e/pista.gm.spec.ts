import type { Page } from "@playwright/test";
import { expect, GM_PREFIX, stubFonts, test } from "./fixtures";
import { stopRace } from "./full-race";

/**
 * The pixel track (ADR-0056) on `#carrera`, in Chromium's software WebGL 2: the same instant is the
 * same picture, a lost context comes back or gives way to the drawn view, and opening it many times
 * never uses more than one context.
 */

type Picture = { row: number; hash: string; colors: number; doubled: boolean };
type Probe = Window & {
  /** Every picture drawn, newest last. */
  pictures: Picture[];
  /** The WebGL contexts the page asked for, in order. */
  contexts: WebGL2RenderingContext[];
  lost: WEBGL_lose_context | null;
};
type Trouble = { bornLost?: number; noWebgl?: boolean; slow?: boolean; lostAtDraw?: boolean };

/** Reads each picture in the task that drew it: afterwards its buffer is gone. */
const watch = (page: Page, trouble: Trouble = {}) =>
  page.addInitScript((wrong) => {
    const w = window as unknown as Probe;
    w.pictures = [];
    w.contexts = [];
    w.lost = null;
    const real = HTMLCanvasElement.prototype.getContext as (
      this: HTMLCanvasElement,
      ...args: unknown[]
    ) => RenderingContext | null;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args) {
      const kind = String(args[0]);
      if (kind.startsWith("webgl") && wrong.noWebgl) return null;
      // a browser without a video card says no to who asks for one
      const options = args[1] as WebGLContextAttributes | undefined;
      if (kind === "webgl2" && wrong.slow && options?.failIfMajorPerformanceCaveat) return null;
      const made = real.apply(this, args);
      if (kind !== "webgl2" || w.contexts.includes(made as WebGL2RenderingContext)) return made;
      const gl = made as WebGL2RenderingContext;
      w.contexts.push(gl);
      w.lost = gl.getExtension("WEBGL_lose_context");
      if (w.contexts.length <= (wrong.bornLost ?? 0)) w.lost?.loseContext();
      if (wrong.lostAtDraw) {
        // in the middle of the first picture, with its programs half made
        const link = gl.linkProgram.bind(gl);
        let links = 0;
        gl.linkProgram = (program) => {
          link(program);
          if (++links === 2) {
            w.lost?.loseContext();
            setTimeout(() => w.lost?.restoreContext(), 300);
          }
        };
      }
      return made;
    } as typeof HTMLCanvasElement.prototype.getContext;
    new MutationObserver((changes) => {
      // the race itself says its row too
      const canvas = changes.map((c) => c.target).find((t) => t instanceof HTMLCanvasElement);
      if (canvas === undefined) return;
      const gl = w.contexts.find((c) => c.canvas === canvas);
      if (gl === undefined || gl.isContextLost()) return;
      const { width, height } = canvas;
      const px = new Uint32Array(width * height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer));
      let hash = 2166136261;
      let doubled = true;
      for (let i = 0; i < px.length; i++) {
        hash = Math.imul(hash ^ (px[i] ?? 0), 16777619);
        const x = i % width;
        if (x % 2 === 1 && px[i] !== px[i - 1]) doubled = false;
      }
      w.pictures.push({
        row: Number(canvas.dataset.row),
        hash: `${width}×${height} ${hash >>> 0}`,
        colors: new Set(px).size,
        doubled,
      });
    }).observe(document, { subtree: true, attributeFilter: ["data-row"] });
  }, trouble);

const pixi = (page: Page) => page.locator("#c7-pista [data-pista=pixi] canvas");
/** The drawn view, without a video card. */
const drawn = (page: Page) => page.locator("#c7-pista canvas[data-pista=pista-simple]");
const contexts = (page: Page) => page.evaluate(() => (window as unknown as Probe).contexts.length);
const last = (page: Page) =>
  page.evaluate(() => (window as unknown as Probe).pictures.at(-1) ?? null);
const lose = (page: Page) => page.evaluate(() => (window as unknown as Probe).lost?.loseContext());
const giveBack = (page: Page) =>
  page.evaluate(() => (window as unknown as Probe).lost?.restoreContext());

const open = async (page: Page, url = "./#carrera") => {
  await page.setViewportSize({ width: 375, height: 634 });
  await page.goto(url);
};
/** The private page, with the runners' art (ADR-0057 §6). */
const ART = process.env.E2E_ART_URL ?? "";
const startPaused = async (page: Page) => {
  await page.click("#c7-vuelo-salida");
  await page.click("#c7-pausa");
  await expect(page.locator("#c7-vuelo")).toHaveAttribute("data-playing", "false");
};
/** The picture of a row, with the race stopped. */
const at = async (page: Page, row: number): Promise<Picture> => {
  await page.locator("#c7-tiempo").evaluate((bar: HTMLInputElement, to) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    // by way of another row: the bar says nothing if it is moved to where it already is, and a
    // race stopped between two rows would stay there
    for (const value of [to + 1, to]) {
      set?.call(bar, String(value));
      bar.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, row);
  await expect.poll(async () => (await last(page))?.row).toBe(row);
  // the last one of that row, once the page has nothing more to draw
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60))));
  const shown = await last(page);
  if (shown === null) throw new Error("nothing drawn");
  return shown;
};

test("the same instant is the same picture: by the bar, backwards and after playing", async ({
  page,
}) => {
  await watch(page);
  await open(page);
  await startPaused(page);
  const first = [];
  // the row it stopped on, too: it stops between two
  const stopped = (await last(page))?.row ?? 0;
  for (const row of [stopped, 300, 706, 900]) first.push(await at(page, row));
  expect(new Set(first.map((p) => p.hash)).size).toBe(4);
  for (const p of first) expect(p.colors).toBeGreaterThan(40);
  // from far before the end: it may run for a while before it is stopped
  await at(page, 300);
  await page.click("#c7-reproducir");
  await page.waitForTimeout(700);
  await stopRace(page);
  expect((await last(page))?.row).toBeGreaterThan(300);
  for (const p of [...first].reverse()) expect(await at(page, p.row)).toEqual(p);
});

test("the television doubles the pixels at the impact", async ({ page }) => {
  await watch(page);
  await open(page);
  await startPaused(page);
  await page.click("#c7-camara-televisiva");
  expect((await at(page, 700)).doubled).toBe(false);
  await page.click("#c7-reproducir");
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Probe).pictures.some((p) => p.doubled)))
    .toBe(true);
  // and they come back to their size
  await expect.poll(async () => (await last(page))?.doubled).toBe(false);
});

test("a context lost in the race comes back with the same picture", async ({ page }) => {
  await watch(page);
  await open(page);
  await startPaused(page);
  const before = await at(page, 300);
  for (let i = 0; i < 2; i++) {
    await lose(page);
    await page.waitForTimeout(200);
    await giveBack(page);
    await page.waitForTimeout(200);
    expect(await at(page, 300)).toEqual(before);
  }
  expect(await contexts(page)).toBe(1);
  await expect(pixi(page)).toBeVisible();
});

test("a context lost in the middle of the first picture comes back with it whole", async ({
  browser,
}) => {
  const shown: Picture[] = [];
  for (const lostAtDraw of [false, true]) {
    // pages of their own: Pixi says in the console what the loss left half made
    const page = await browser.newPage();
    await stubFonts(page);
    await watch(page, { lostAtDraw });
    await open(page);
    await startPaused(page);
    await page.waitForTimeout(600);
    shown.push(await at(page, 300));
    expect(await contexts(page)).toBe(1);
    await page.close();
  }
  expect(shown[1]).toEqual(shown[0]);
});

test("one that does not come back: another canvas, and then the drawn view", async ({ page }) => {
  await watch(page);
  await open(page);
  await startPaused(page);
  await at(page, 300);
  await lose(page);
  await expect.poll(() => contexts(page), { timeout: 6000 }).toBe(2);
  await expect(pixi(page)).toBeVisible();
  expect((await at(page, 306)).colors).toBeGreaterThan(40);
  await lose(page);
  await expect(drawn(page)).toBeVisible({ timeout: 6000 });
  await expect(pixi(page)).toHaveCount(0);
  await expect(drawn(page)).toHaveAttribute("data-row", "306");
});

test("born lost: the second canvas draws", async ({ page }) => {
  await watch(page, { bornLost: 1 });
  await open(page);
  await startPaused(page);
  await expect(pixi(page)).toBeVisible();
  expect((await at(page, 300)).colors).toBeGreaterThan(40);
});

for (const [name, trouble] of [
  ["born lost twice", { bornLost: 2 }],
  ["without WebGL", { noWebgl: true }],
  ["with WebGL drawn by the processor", { slow: true }],
] as const)
  test(`${name}: the drawn view, and the race goes on`, async ({ page }) => {
    await watch(page, trouble);
    await open(page);
    await page.click("#c7-vuelo-salida");
    await expect(drawn(page)).toBeVisible();
    await expect(pixi(page)).toHaveCount(0);
    await expect
      .poll(async () => Number(await drawn(page).getAttribute("data-row")))
      .toBeGreaterThan(5);
  });

test("opened and closed twenty times it is one context and the same picture", async ({ page }) => {
  await watch(page);
  await open(page);
  await startPaused(page);
  const before = await at(page, 300);
  await page.locator("#c7-saltar").click();
  for (let i = 0; i < 20; i++) {
    // each race is a track of its own
    await page.click("#c7-ver-otra-vez");
    await expect(pixi(page)).toBeVisible();
    if (i < 19) await page.click("#c7-saltar-antes");
  }
  await startPaused(page);
  expect(await at(page, 300)).toEqual(before);
  expect(await contexts(page)).toBe(1);
});

test("stopped, it asks for no frames", async ({ page }) => {
  await watch(page);
  await open(page);
  await startPaused(page);
  await at(page, 300);
  // the last picture goes twice: WebKit shows the one before until there is another
  const twice = () => (window as unknown as Probe).pictures.filter((p) => p.row === 300).length;
  expect(await page.evaluate(twice)).toBeGreaterThan(1);
  const asked = await page.evaluate(async () => {
    const real = window.requestAnimationFrame;
    let asked = 0;
    window.requestAnimationFrame = (f) => {
      asked++;
      return real.call(window, f);
    };
    await new Promise((r) => setTimeout(r, 500));
    return asked;
  });
  // the race's own clock at most: one a frame
  expect(asked).toBeLessThan(35);
});

test("in a frame without height it waits, and draws when it gets one", async ({ page }) => {
  await watch(page);
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = "[data-pista=pixi] { height: 0 !important; }";
    document.addEventListener("DOMContentLoaded", () => document.head.append(style));
    Object.assign(window, { giveHeight: () => style.remove() });
  });
  await open(page);
  await expect(pixi(page)).toHaveCount(1);
  await page.waitForTimeout(300);
  expect(await last(page)).toBeNull();
  await page.evaluate(() => (window as unknown as { giveHeight(): void }).giveHeight());
  await expect.poll(async () => (await last(page))?.colors ?? 0).toBeGreaterThan(40);
});

test.describe("with the runners' art", () => {
  test("the same instant is the same picture, also after losing the context", async ({ page }) => {
    await watch(page);
    await open(page, ART);
    await startPaused(page);
    const first = [];
    // 709 and 712: what the impact throws is in the air
    for (const row of [300, 709, 712, 900]) first.push(await at(page, row));
    expect(new Set(first.map((p) => p.hash)).size).toBe(4);
    await lose(page);
    await page.waitForTimeout(200);
    await giveBack(page);
    await page.waitForTimeout(200);
    for (const p of [...first].reverse()) expect(await at(page, p.row)).toEqual(p);
    expect(await contexts(page)).toBe(1);
  });

  test("the runners are the drawings and not the pins", async ({ page }) => {
    const pins: number[] = [];
    for (const url of ["./#carrera", ART]) {
      const one = await page.context().newPage();
      await stubFonts(one);
      await watch(one);
      await open(one, url);
      await startPaused(one);
      pins.push((await at(one, 300)).colors);
      await one.close();
    }
    // the pins have two colours each; the drawings, dozens
    expect(pins[1]).toBeGreaterThan((pins[0] ?? 0) + 60);
  });

  test("the impact leaves its mark, its dust and its light in the picture", async ({ page }) => {
    await page.addInitScript(() => {
      // how many the programs of the mark, the dust and the bolt draw, by an attribute only they
      // have, and how dark the scene is
      const w = window as unknown as { drew: Record<string, number> };
      w.drew = {};
      const own = (gl: WebGL2RenderingContext) => {
        const p = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return "broken";
        const size = gl.getUniformLocation(p, "uSize");
        if (size !== null) w.drew.dark = (gl.getUniform(p, size) as Float32Array)[3] ?? -1;
        if (gl.getAttribLocation(p, "aMark") >= 0) return "mark";
        if (gl.getAttribLocation(p, "aTone") >= 0) return "veil";
        const box = gl.getAttribLocation(p, "aBox") >= 0;
        return box && gl.getAttribLocation(p, "aNear") < 0 ? "dust" : "other";
      };
      const gl2 = WebGL2RenderingContext.prototype;
      const [one, many] = [gl2.drawElements, gl2.drawElementsInstanced];
      gl2.drawElements = function (...args) {
        w.drew[own(this)] = 1;
        one.apply(this, args);
      };
      gl2.drawElementsInstanced = function (...args) {
        w.drew[own(this)] = args[4];
        many.apply(this, args);
      };
    });
    await watch(page);
    await open(page, ART);
    await startPaused(page);
    const drew = async (row: number) => {
      await page.evaluate(() => {
        (window as unknown as { drew: Record<string, number> }).drew = {};
      });
      await at(page, row);
      return page.evaluate(() => (window as unknown as { drew: Record<string, number> }).drew);
    };
    const before = await drew(695);
    expect(before).toMatchObject({ dust: 1 });
    expect(before.mark).toBeUndefined();
    expect(before.dark).toBe(0);
    // she falls in her bolt, and the scene darkens around it
    const falls = await drew(705);
    expect(falls.dark).toBeCloseTo(0.14, 2);
    // the star and the rings: no trail grows like that in two rows
    const lands = await drew(707);
    expect(lands.veil).toBeGreaterThan((falls.veil ?? 0) + 60);
    // a row reached by a seek is the end of her pause: the darkest part has gone by
    expect(lands.dark).toBeGreaterThan(0.1);
    const hit = await drew(709);
    expect(hit.dust).toBeGreaterThan(40);
    expect(hit.mark).toBeGreaterThan(0);
    // the dust settles and the mark stays
    const after = await drew(760);
    expect(after).toMatchObject({ dust: 1 });
    expect(after.mark).toBeGreaterThan(0);
    expect(after.dark).toBe(0);
    for (const all of [before, falls, lands, hit, after]) expect(all.broken).toBeUndefined();
  });

  test("the close-up doubles its px too", async ({ page }) => {
    await watch(page);
    await open(page, ART);
    await startPaused(page);
    await page.click("#c7-camara-televisiva");
    await at(page, 700);
    await page.click("#c7-reproducir");
    await expect
      .poll(() => page.evaluate(() => (window as unknown as Probe).pictures.some((p) => p.doubled)))
      .toBe(true);
  });

  test("a sheet that is not the one of the package: the drawn view", async ({ page }) => {
    await watch(page);
    await page.addInitScript(() => {
      // one px of the first rows that are read back
      const real = WebGL2RenderingContext.prototype.readPixels;
      let first = true;
      WebGL2RenderingContext.prototype.readPixels = function (this: unknown, ...args: unknown[]) {
        (real as (...a: unknown[]) => void).apply(this, args);
        if (first) (args[6] as Uint8Array)[0] = 7;
        first = false;
      } as typeof real;
    });
    await open(page, ART);
    await page.click("#c7-vuelo-salida");
    await expect(drawn(page)).toBeVisible();
    await expect(pixi(page)).toHaveCount(0);
  });
});

test.describe("the frame meter with the pixel race", () => {
  const verdict = (page: Page) => page.locator("#fps-veredicto");
  const report = (page: Page) => page.getByLabel("Resultado completo");
  const measure = async (page: Page, view: string) => {
    await page.click(`#fps-ver-${view}`);
    await page.click("#fps-medir");
    await expect(page.locator("#fps-queda")).toHaveText(/^Quedan/);
  };
  const counts = async (page: Page) =>
    // this machine may not pass D6: what matters is that it counts
    await expect(verdict(page)).toHaveAttribute("data-veredicto", /^run\.(pass|fail|capped)$/, {
      timeout: 30_000,
    });

  test("it is played on the whole screen, and the report says Pixi drew it", async ({ page }) => {
    await watch(page);
    await page.setViewportSize({ width: 375, height: 634 });
    // the speed and the camera she chose for her races stay hers
    const keys = ["velocidad", "camara"].map((k) => `${GM_PREFIX}falconess.juego.${k}`);
    await page.addInitScript(([speed = "", camera = ""]) => {
      localStorage.setItem(speed, "4");
      localStorage.setItem(camera, "tv");
    }, keys);
    await page.goto("./?prueba=4#medir");
    await measure(page, "pista");
    const race = page.locator("#fps-vuelo");
    expect(await race.boundingBox()).toEqual({ x: 0, y: 0, width: 375, height: 634 });
    await expect(page.locator("#fps-vuelo-x1")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#fps-camara-seguimiento")).toHaveAttribute("aria-pressed", "true");
    // its button is the one on top, over the race
    await page.click("#fps-medir", { trial: true });
    await counts(page);
    await expect(page.locator("#fps-dibujo")).toHaveText("La dibujó Pixi.");
    await expect(report(page)).toHaveValue(
      /vista Pixi sin corredoras, pantalla completa de 375 × 634, dibujó Pixi\)/,
    );
    expect(await page.evaluate((all) => all.map((k) => localStorage.getItem(k)), keys)).toEqual([
      "4",
      "tv",
    ]);
    expect(await contexts(page)).toBe(1);

    // Pixi stops drawing: the race goes on, and its frames would come out free
    await page.click("#fps-medir");
    await expect(page.locator("#fps-queda")).toHaveText(/^Quedan/);
    await lose(page);
    await expect(page.locator("#fps-motivo")).toContainText("Pixi dejó de dibujar");
    await expect(verdict(page)).toHaveAttribute("data-veredicto", "run.bad");

    // asked again with the card still gone: it waits for it
    await page.click("#fps-medir");
    await expect(page.locator("#fps-queda")).toHaveText("Arrancando");
    await page.waitForTimeout(300);
    await expect(page.locator("#fps-queda")).toHaveText("Arrancando");
    await giveBack(page);
    await counts(page);
    await expect(page.locator("#fps-dibujo")).toHaveText("La dibujó Pixi.");
  });

  test("a race that never gets ready is not measured", async ({ page }) => {
    await page.clock.install();
    await page.addInitScript(() => {
      // the sheet never opens
      HTMLImageElement.prototype.decode = () => new Promise(() => undefined);
    });
    await page.goto(`${ART}?prueba=4#medir`);
    await page.click("#fps-medir");
    await expect(page.locator("#fps-queda")).toHaveText("Arrancando");
    await page.clock.runFor(16_000);
    await expect(page.locator("#fps-queda")).toContainText("no terminó de prepararse");
    await expect(verdict(page)).toHaveCount(0);
  });

  test("the private page measures the track with the runners and without them", async ({
    page,
  }) => {
    await watch(page);
    await page.setViewportSize({ width: 375, height: 634 });
    await page.goto(`${ART}?prueba=2`);
    // its button is out of the race, and gone once it starts
    const button = await page.locator("#ir-a-medir").boundingBox();
    const race = await page.locator("#c7-vuelo").boundingBox();
    expect((button?.y ?? 0) + (button?.height ?? 0)).toBeLessThanOrEqual(race?.y ?? 0);
    await startPaused(page);
    await expect(page.locator("#ir-a-medir")).toBeHidden();
    expect((await page.locator("#c7-vuelo").boundingBox())?.height).toBe(634);
    await page.click("#c7-vuelo-inicio");
    await page.click("#ir-a-medir");

    const colours: number[] = [];
    for (const [n, view, name] of [
      [1, "corredoras", "Pixi con corredoras"],
      [2, "pista", "Pixi sin corredoras"],
    ] as const) {
      await page.evaluate(() => {
        (window as unknown as Probe).pictures = [];
      });
      await measure(page, view);
      await expect(page.locator("#fps-resultado header")).toContainText(`medición ${n}`, {
        timeout: 30_000,
      });
      await counts(page);
      await expect(page.locator("#fps-dibujo")).toHaveText("La dibujó Pixi.");
      await expect(report(page)).toHaveValue(
        new RegExp(`vista ${name}, pantalla completa de 375 × 634, dibujó Pixi\\)`),
      );
      colours.push(
        await page.evaluate(() =>
          Math.max(...(window as unknown as Probe).pictures.map((p) => p.colors)),
        ),
      );
      // each view is a series of its own, whether or not this machine passes
      await expect(page.locator("#fps-medir")).toHaveText("Medir otra vez (2 de 3)");
    }
    // the drawings bring dozens of colours that the pins do not have
    expect(colours[0]).toBeGreaterThan((colours[1] ?? 0) + 60);
    // one file, without version.txt: the commit it is made of
    await expect(report(page)).toHaveValue(/Versión: [0-9a-f]{7,}/);
    await page.click("#fps-volver");
    await expect(pixi(page)).toBeVisible();
  });
});
