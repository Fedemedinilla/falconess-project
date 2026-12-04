import { expect, type Page } from "@playwright/test";
import { pastTitle, seedTestBoxes, test } from "./mobile-helpers";

/**
 * Text never sits on the home's speed bands (owner 2026-12-04): every tab's heading, its line and
 * the account's chips go on dark plates, as in «Inicio». Each line of text is shot with the bands
 * and without them: where the bands show through, its pixels change. A plate at 90 % lets through
 * about 21 of 255 on the brightest team color (Altair's cyan); text straight on a band, well over
 * 200, and a text shadow alone does not hide it.
 */
const TABS = ["boxes", "story", "home", "collection", "gacha"] as const;
/** Kōryū's red and Altair's cyan, the bands that are hardest on white text. */
const RUNNERS = ["peregrina", "cernicala"] as const;
/** The most a channel may change under a line of text when the bands go. */
const MAX_SHIFT = 40;
/** Every text in DejaVu Sans, wider than the CI's fallback (as in mobile-pick.spec.ts). */
const WIDE = `*, *::before, *::after { font-family: "DejaVu Sans" !important; }`;

type Line = { text: string; x: number; y: number; w: number; h: number };

/** The boxes of every line of text in the home but the tab bar, inside the screen. */
function textLines(page: Page): Promise<Line[]> {
  return page.evaluate(() => {
    const home = document.querySelector("[data-home]");
    if (!home) return [];
    const out: Line[] = [];
    const walker = document.createTreeWalker(home, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent?.trim() ?? "";
      const el = n.parentElement;
      if (!text || !el || el.closest("#m-pestanas, [aria-hidden='true'], dialog")) continue;
      if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      // a label for screen readers only (`.vh`: 1 px, clipped) shows nothing
      const box = el.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) continue;
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        const x = Math.max(0, Math.floor(r.left));
        const y = Math.max(0, Math.floor(r.top));
        const w = Math.min(innerWidth, Math.ceil(r.right)) - x;
        const h = Math.min(innerHeight, Math.ceil(r.bottom)) - y;
        if (w > 0 && h > 0) out.push({ text, x, y, w, h });
      }
    }
    return out;
  });
}

/** The lines whose pixels change by more than `MAX_SHIFT` when the bands go, and by how much. */
async function linesOnBands(page: Page): Promise<string[]> {
  const bands = page.locator("[data-home] > [aria-hidden='true']").first();
  await expect(bands).toBeAttached();
  // a screen still fading in would differ between the two shots, bands or not
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  const lines = await textLines(page);
  const withBands = (await page.screenshot()).toString("base64");
  await bands.evaluate((el) => {
    (el as HTMLElement).style.visibility = "hidden";
  });
  const without = (await page.screenshot()).toString("base64");
  await bands.evaluate((el) => {
    (el as HTMLElement).style.visibility = "";
  });
  // a third shot with the bands: only what changes with them counts, not an image still decoding
  const again = (await page.screenshot()).toString("base64");
  return page.evaluate(
    async ({ a, b, c: a2, lines, max }) => {
      const pixels = async (src: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${src}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext("2d");
        if (!g) throw new Error("no 2d context");
        g.drawImage(img, 0, 0);
        return { data: g.getImageData(0, 0, c.width, c.height).data, w: c.width };
      };
      const [pa, pb, pa2] = [await pixels(a), await pixels(b), await pixels(a2)];
      const bad: string[] = [];
      for (const l of lines) {
        let worst = 0;
        for (let y = l.y; y < l.y + l.h; y++)
          for (let x = l.x; x < l.x + l.w; x++)
            for (let c = 0; c < 3; c++) {
              const i = (y * pa.w + x) * 4 + c;
              const on = pa.data[i] ?? 0;
              if (Math.abs(on - (pa2.data[i] ?? 0)) > max) continue;
              worst = Math.max(worst, Math.abs(on - (pb.data[i] ?? 0)));
            }
        if (worst > max) bad.push(`«${l.text}» (${worst})`);
      }
      return bad;
    },
    { a: withBands, b: without, c: again, lines, max: MAX_SHIFT },
  );
}

for (const [w, h, font] of [
  [360, 640, "fallback"],
  [390, 844, "fallback"],
  [360, 640, "wide"],
  [390, 844, "wide"],
] as const)
  test(`${w}×${h}, ${font} font: no text of the home's tabs sits on the speed bands`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: "reduce" });
    // with boxes, so «Cajas» shows its grid and its heading's line
    await seedTestBoxes(page);
    await page.goto("./");
    if (font === "wide") await page.addStyleTag({ content: WIDE });
    await pastTitle(page);
    const found: string[] = [];
    for (const runner of RUNNERS) {
      // the bands take the color of the Falconess picked on «Inicio»
      await page.click("#m-pestana-home");
      const slice = page.locator(`#m-elegir-${runner}`);
      // a tap on the slice already open would open her sheet
      if ((await slice.getAttribute("aria-pressed")) !== "true") await slice.click();
      await expect(page.locator(`#m-elegir-${runner}`)).toHaveAttribute("aria-pressed", "true");
      for (const tab of TABS) {
        await page.click(`#m-pestana-${tab}`);
        await expect(page.locator(`#m-pestana-${tab}`)).toHaveAttribute("aria-current", "page");
        for (const line of await linesOnBands(page)) found.push(`${runner} · ${tab}: ${line}`);
      }
    }
    expect(found).toEqual([]);
  });
