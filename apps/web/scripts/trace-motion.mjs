/**
 * What an animation costs on the compositor, frame by frame (docs/design/rendimiento-web.md).
 * `requestAnimationFrame` only sees the main thread: a transition that repaints big images drops
 * frames in the raster, which a Chromium trace shows (Paint, RasterTask) and rAF does not.
 *
 *   node apps/web/scripts/trace-motion.mjs <url> [--cpu 4] [--setup "#m-titulo"]
 *     [--steps "#m-elegir-alcotana,#m-ver,#m-ficha-volver,#m-elegir-peregrina,#m-ver,#m-ficha-volver"] [--rounds 4] [--window 800]
 *
 * It opens <url> at 390×844 (3×, a phone), taps each `--setup` selector, throttles the CPU, and
 * taps the `--steps` in turn, `--rounds` times, tracing. For each step it prints the frames
 * presented and dropped, and the ms of Paint, RasterTask, Layout and style in the `--window` ms
 * after the tap, plus the nodes that painted most. Compare a change against its base with the
 * same arguments; the numbers are this machine's, not a phone's.
 */
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith("--") && !args[args.indexOf(a) - 1]?.startsWith("--"));
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};
if (!url) {
  console.error("usage: node apps/web/scripts/trace-motion.mjs <url> [--cpu 4] [--steps a,b,c]");
  process.exit(2);
}
const cpu = Number(opt("cpu", "4"));
const rounds = Number(opt("rounds", "4"));
const windowUs = Number(opt("window", "800")) * 1000;
const setup = opt("setup", "#m-titulo").split(",").filter(Boolean);
const steps = opt(
  "steps",
  "#m-elegir-alcotana,#m-ver,#m-ficha-volver,#m-elegir-peregrina,#m-ver,#m-ficha-volver",
)
  .split(",")
  .filter(Boolean);
const out = join(tmpdir(), `trace-motion-${process.pid}.json`);

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});
const page = await context.newPage();
await page.goto(url);
for (const sel of setup) {
  await page.click(sel);
  await page.waitForTimeout(600);
}
const cdp = await context.newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
await browser.startTracing(page, {
  path: out,
  categories: [
    "benchmark",
    "cc",
    "viz",
    "devtools.timeline",
    "disabled-by-default-devtools.timeline",
    "disabled-by-default-devtools.timeline.frame",
  ],
});
for (let r = 0; r < rounds; r++)
  for (const [k, sel] of steps.entries()) {
    // a mark in the trace for each tap: the window starts there
    await page.evaluate(
      ([q, k]) => {
        console.timeStamp(`trace-motion:${k}`);
        document.querySelector(q)?.click();
      },
      [sel, String(k)],
    );
    await page.waitForTimeout(windowUs / 1000 + 350);
  }
await browser.stopTracing();
// the nodes that painted, by their DOM id and class
const raw = JSON.parse(readFileSync(out, "utf8"));
const events = raw.traceEvents ?? raw;
await cdp.send("DOM.getDocument", { depth: -1 });
const names = new Map();
for (const e of events) {
  const id = e.name === "Paint" ? e.args?.data?.nodeId : undefined;
  if (!id || names.has(id)) continue;
  try {
    const { node } = await cdp.send("DOM.describeNode", { backendNodeId: id });
    const attrs = node.attributes ?? [];
    const pick = (k) => attrs[attrs.indexOf(k) + 1];
    const idAttr = attrs.includes("id") ? `#${pick("id")}` : "";
    const cls = attrs.includes("class") ? `.${pick("class").split(" ")[0]}` : "";
    names.set(id, `${node.nodeName.toLowerCase()}${idAttr}${cls}`);
  } catch {
    names.set(id, String(id));
  }
}
await browser.close();

const marks = events
  .filter((e) => e.name === "TimeStamp" && /^trace-motion:/.test(e.args?.data?.message ?? ""))
  .map((e) => ({ step: Number(e.args.data.message.split(":")[1]), ts: e.ts }));
const inWindow = (e, t) => e.ts >= t && e.ts <= t + windowUs;
const sum = (name, t) =>
  events
    .filter((e) => e.name === name && e.ph === "X" && inWindow(e, t))
    .reduce((s, e) => s + (e.dur ?? 0), 0);
console.log(`${url} · CPU ×${cpu} · ${rounds} rounds · ${windowUs / 1000} ms after each tap`);
const total = { Paint: 0, RasterTask: 0, Layout: 0, UpdateLayoutTree: 0 };
steps.forEach((sel, k) => {
  const taps = marks.filter((m) => m.step === k).map((m) => m.ts);
  const frames = {};
  const ms = { Paint: 0, RasterTask: 0, Layout: 0, UpdateLayoutTree: 0 };
  const painted = new Map();
  for (const t of taps) {
    for (const e of events) {
      if (e.name === "PipelineReporter" && e.ph === "b" && inWindow(e, t)) {
        const fr = e.args?.frame_reporter;
        if (fr?.frame_type === "FORKED") continue;
        const s = (fr?.state ?? "?").replace("STATE_", "").toLowerCase();
        frames[s] = (frames[s] ?? 0) + 1;
      }
      if (e.name === "Paint" && e.ph === "X" && inWindow(e, t)) {
        const n = names.get(e.args?.data?.nodeId) ?? "?";
        painted.set(n, (painted.get(n) ?? 0) + (e.dur ?? 0));
      }
    }
    for (const n of Object.keys(ms)) ms[n] += sum(n, t);
  }
  for (const n of Object.keys(ms)) total[n] += ms[n];
  const fmt = (o) => Object.entries(o).map(([key, v]) => `${key} ${Math.round(v / 1000)}`);
  console.log(`\n${sel}  frames ${JSON.stringify(frames)}`);
  console.log(`  ms: ${fmt(ms).join(" · ")}`);
  const top = [...painted].sort((a, b) => b[1] - a[1]).slice(0, 4);
  for (const [n, d] of top) console.log(`  painted ${Math.round(d / 1000)} ms  ${n}`);
});
console.log(
  `\ntotal ms: ${Object.entries(total)
    .map(([key, v]) => `${key} ${Math.round(v / 1000)}`)
    .join(" · ")}`,
);
