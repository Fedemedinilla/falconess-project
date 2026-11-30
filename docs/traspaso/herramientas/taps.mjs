#!/usr/bin/env node
/**
 * Tap timings of a race week (ADR-0017 «Medición», open decision 6).
 *
 * The built app (`vite build`, served with `vite preview`), Chromium at 390 x 844, the CPU
 * throttled by CDP `Emulation.setCPUThrottlingRate` only around each tap. Each sample is a fresh
 * page on the seeded save `peregrina-w10` (week 10 is a race week): «Descansar» (`choose`, for
 * reference), then the position card, then «Correr» (`run`). Each tap is read from Event Timing:
 * the `click` entry's processing (processingEnd - processingStart: its handlers, React's render
 * and commit in the same task) and its duration (tap to the next painted frame, 8 ms steps).
 *
 *   node /home/user/measure/taps.mjs --app /home/user/wt-correr/apps/web --port 4318 \
 *     [--rate 4] [--samples 10] [--build] [--json out.json]
 *
 * Run it under the shared lock: flock /home/user/e2e.lock -c "node /home/user/measure/taps.mjs …"
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith("--")
    ? args[i + 1]
    : fallback;
};
const flag = (name) => args.includes(`--${name}`);

const app = opt("app", "/home/user/wt-correr/apps/web");
const port = Number(opt("port", "4318"));
const rate = Number(opt("rate", "4"));
const samples = Number(opt("samples", "10"));
const jsonOut = opt("json", undefined);

const require = createRequire(join(app, "package.json"));
const pw = await import(pathToFileURL(require.resolve("@playwright/test")).href);
const chromium = pw.chromium ?? pw.default.chromium;
const vite = join(app, "node_modules", ".bin", "vite");

if (flag("build")) {
  const b = spawnSync(vite, ["build"], { cwd: app, stdio: "inherit" });
  if (b.status !== 0) process.exit(b.status ?? 1);
}
if (!existsSync(join(app, "dist", "index.html"))) {
  console.error(`no build at ${app}/dist: pass --build`);
  process.exit(1);
}

const fixture = JSON.parse(readFileSync(join(app, "e2e", "saves", "peregrina-w10.json"), "utf8"));
const base = `http://127.0.0.1:${port}/`;

const server = spawn(
  vite,
  ["preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"],
  {
    cwd: app,
    stdio: "ignore",
  },
);
const stop = () => server.kill("SIGTERM");
process.on("exit", stop);
for (let i = 0; ; i++) {
  try {
    if ((await fetch(base)).ok) break;
  } catch {}
  if (i > 100) throw new Error("vite preview did not start");
  await new Promise((r) => setTimeout(r, 200));
}

const executablePath = existsSync(chromium.executablePath())
  ? undefined
  : existsSync("/opt/pw-browsers/chromium")
    ? "/opt/pw-browsers/chromium"
    : undefined;
const browser = await chromium.launch(executablePath ? { executablePath } : {});

/** Install the save and an Event Timing observer before the app loads. */
async function newPage() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    locale: "es-AR",
  });
  // like the e2e: Google Fonts answered with an empty stylesheet
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: "text/css", body: "" }),
  );
  const page = await context.newPage();
  await page.addInitScript((f) => {
    localStorage.setItem("falconess.pruebas.partida", JSON.stringify(f.save));
    localStorage.setItem("falconess.pruebas.vista", f.vista);
    localStorage.setItem(
      "falconess.juego.historia",
      JSON.stringify({ runs: { [f.save.seed]: f.historia }, ever: f.historia }),
    );
    window.__taps = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        if (e.name === "click")
          window.__taps.push({
            target: e.target?.closest?.("[id]")?.id ?? null,
            start: e.startTime,
            processing: e.processingEnd - e.processingStart,
            paint: e.duration,
          });
    }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  }, fixture);
  const cdp = await context.newCDPSession(page);
  return { context, page, cdp };
}

const count = (page, sel) => page.locator(sel).count();

/** Effects, inspiration and scenes in the way, until `ready` holds. */
async function until(page, ready) {
  for (let i = 0; i < 120; i++) {
    if (await ready()) return;
    if ((await count(page, "#m-capitulo")) > 0) await page.click("#m-capitulo-saltar");
    else if ((await count(page, "#m-inspiracion")) > 0) await page.click("#m-inspiracion-seguir");
    else if ((await count(page, "#m-efectos")) > 0)
      await page.click("#m-efectos", { timeout: 2000 }).catch(() => {});
    else await page.waitForTimeout(100);
  }
  throw new Error("the screen did not come");
}

/** One throttled tap on `sel`: the Event Timing entry of its click. */
async function tap(page, cdp, sel) {
  await page.waitForTimeout(300); // let the screen go quiet
  const since = await page.evaluate(() => performance.now());
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await page.click(sel, { noWaitAfter: true });
  // the first click after `since`: the only one (its target is gone once the screen changed)
  const mine = (a) => window.__taps.find((t) => t.start >= a.since);
  try {
    await page.waitForFunction(mine, { since }, { timeout: 15000 });
  } finally {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  }
  return page.evaluate(mine, { since });
}

const rows = { choose: [], run: [] };
for (let i = 0; i < samples; i++) {
  const { context, page, cdp } = await newPage();
  await page.goto(base);
  await page.click("#m-titulo");
  await page.click("#m-continuar");
  await until(
    page,
    async () =>
      (await count(page, "#m-descansar")) > 0 && (await page.locator("#m-descansar").isEnabled()),
  );
  rows.choose.push(await tap(page, cdp, "#m-descansar"));
  await until(
    page,
    async () =>
      (await count(page, "#m-precarrera-accion")) > 0 &&
      (await count(page, "#m-transicion")) === 0 &&
      (await count(page, "#m-capitulo")) === 0,
  );
  rows.run.push(await tap(page, cdp, "#m-correr"));
  // the race screen came
  await page.locator("#m-carrera-vuelo").waitFor({ timeout: 15000 });
  await context.close();
  process.stderr.write(`sample ${i + 1}/${samples}\n`);
}
await browser.close();
stop();

/** The median (mean of the middle two of an even count) and the nearest-rank p90. */
const pct = (xs, p) => {
  const s = [...xs].sort((a, b) => a - b);
  if (p === 50) {
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};
const summary = {};
console.log(`CPU ${rate}x, ${samples} samples, 390x844, ${app}`);
console.log("tap      processing median / p90    to paint median / p90");
for (const [name, xs] of Object.entries(rows)) {
  const pr = xs.map((x) => x.processing);
  const pa = xs.map((x) => x.paint);
  summary[name] = {
    processing: { median: pct(pr, 50), p90: pct(pr, 90) },
    paint: { median: pct(pa, 50), p90: pct(pa, 90) },
    samples: xs,
  };
  console.log(
    `${name.padEnd(8)} ${Math.round(pct(pr, 50))} / ${Math.round(pct(pr, 90))} ms`.padEnd(36) +
      `${Math.round(pct(pa, 50))} / ${Math.round(pct(pa, 90))} ms`,
  );
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ rate, samples, app, summary }, null, 2));
process.exit(0);
