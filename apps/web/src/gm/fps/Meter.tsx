import {
  demoRace,
  FLIGHT_PHASE,
  flightModel,
  positionAt,
  presentationClock,
  rowAtTime,
  skillMoments,
} from "@falconess/race-view";
import {
  CURRENT_RULESET,
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  simulateRace,
} from "@falconess/sim";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { copyOrSelect } from "../../app/copy";
import { simContext } from "../../content/load";
import { REPLAY_TICKS_PER_SECOND } from "../../race/clock";
import { FlightReplay } from "../../race/flight/FlightReplay";
import { pageLabels } from "../../race/RaceReplay";
import { interpolate, type TextVars } from "../../text/interpolate";
import { lang, locale } from "../../text/lang";
import { Button } from "../../ui/Button";
import { Panel } from "../../ui/Panel";
import { reducedMotion } from "../../ui/useMedia";
import page from "../pvp/Creator.module.css";
import {
  type Figures,
  FrameLog,
  IN_A_ROW,
  LIMITS,
  PART,
  type Part,
  type Run,
  trend,
} from "./frames";
import s from "./Meter.module.css";
import TEXT from "./text.json";

type TextKey = keyof typeof TEXT.es;
const tx = (key: TextKey, vars?: TextVars) => interpolate(TEXT[lang()][key], vars);

const FULL_MS = 60_000;
/** `?prueba=4`: a measurement of 4 s, for the browser tests. The report says it is not a real one. */
function limitMs(): number {
  const secs = Number(new URLSearchParams(window.location.search).get("prueba"));
  return secs >= 1 && secs < 60 ? secs * 1000 : FULL_MS;
}
/** Seconds of race kept after a measurement, so it does not start over in the middle. */
const SPARE_S = 3;
/** The race goes back before its last rows: its results would be drawn on the page. */
const TAIL_ROWS = 6;
/** How often the page is looked over while it measures, and how long the race may stand still. */
const LOOK_MS = 250;
const STILL_MS = 2500;

const engine = { freezeEntry, generateField, neutralFixtureEntry, simulateRace };

/** The race, always the same one: the Demo's that Peregrina wins, `demo-sprint-7100`. */
function theRace() {
  const { name, log, player } = demoRace(
    engine,
    simContext(CURRENT_RULESET.version),
    "peregrina",
    "sprint",
    7100,
  );
  const model = flightModel(log);
  const her = model?.tracks[player];
  if (model === null || her === undefined) return undefined;
  // from the log: her dive with its surge, and the rest of the final up to her finish
  const parts = Array.from({ length: model.rows + 1 }, (_, row): Part => {
    const phase = her.phase[row];
    if (phase === FLIGHT_PHASE.dive || phase === FLIGHT_PHASE.surge) return PART.dive;
    const final = positionAt(her, row) >= model.finalStartMm && row <= her.finishRow;
    return final ? PART.home : PART.rest;
  });
  /** The row that leaves `ms` of race, and a little more, up to the end. */
  const startRow = (ms: number, rowsPerSecond: number) => {
    const clock = presentationClock(model, {
      lane: player,
      playerLane: player,
      skills: skillMoments(log, pageLabels().skillTier),
      pace: "normal",
      speed: 1,
      slow: true,
      reduced: reducedMotion(),
      rowsPerSecond,
    });
    return Math.floor(rowAtTime(clock, clock.duration - ms / 1000 - SPARE_S));
  };
  return { name, log, rows: model.rows, parts, startRow };
}
type Race = NonNullable<ReturnType<typeof theRace>>;

/** A race on the page, playing. Read at every frame, so nothing here makes the browser lay out. */
type Playing = {
  readonly canvas: HTMLCanvasElement;
  readonly row: () => number;
  readonly seek: (row: number) => void;
  /** Which view is on, as the page says it. */
  readonly shown: () => string;
};

/** A way of drawing the race. A new one is one more entry of `VIEWS`. */
type View = {
  readonly id: string;
  readonly label: TextKey;
  readonly rowsPerSecond: number;
  readonly draw: (race: Race) => ReactNode;
  /** Starts the race just mounted inside `root` at `row`, at ×1. */
  readonly play: (root: HTMLElement, row: number) => Playing;
};

function find<T extends HTMLElement>(root: HTMLElement, id: string, type: new () => T): T {
  const el = root.querySelector(`#fps-${id}`);
  if (!(el instanceof type)) throw new Error(`the race has no #fps-${id}`);
  return el;
}

/**
 * The game's race view of today, driven by its own buttons: it is the component of the players and
 * does not know it is measured.
 */
const flight = (cam: "side" | "fpv", label: TextKey): View => ({
  id: cam,
  label,
  rowsPerSecond: REPLAY_TICKS_PER_SECOND,
  draw: ({ log }) => <FlightReplay log={log} labels={pageLabels()} idPrefix="fps" />,
  play: (root, from) => {
    const tap = (id: string) => {
      const button = find(root, id, HTMLButtonElement);
      if (button.getAttribute("aria-pressed") !== "true") flushSync(() => button.click());
    };
    const slider = find(root, "tiempo", HTMLInputElement);
    const seek = (row: number) => {
      // React hears an input only when its own setter did not write the value
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(
        slider,
        String(row),
      );
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    };
    tap(`vista-${cam}`);
    tap("vuelo-x1");
    tap("vuelo-salida");
    seek(from);
    const box = find(root, "vuelo", HTMLDivElement);
    const cams = ["side", "fpv"].map((c) => find(root, `vista-${c}`, HTMLButtonElement));
    return {
      canvas: find(root, "vuelo-lienzo", HTMLCanvasElement),
      row: () => Number(box.dataset.row),
      seek,
      shown: () => cams.find((b) => b.getAttribute("aria-pressed") === "true")?.id ?? "",
    };
  },
});

const VIEWS: readonly View[] = [flight("side", "view.side"), flight("fpv", "view.fpv")];

type Kept = Run & { readonly view: string };

const num = (v: number, digits = 1, signed = false) =>
  new Intl.NumberFormat(locale(), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(v);
const pct = (v: number) => `${num(v * 100, 0, true)} %`;
const pair = (f: Figures) => ({ median: num(f.median), p95: num(f.p95) });
const seconds = (ms: number) => num(ms / 1000);

/** What the page is made of: the commit where it was published with it, else its script's name. */
async function buildName(): Promise<string> {
  try {
    const text = await (await fetch("./version.txt")).text();
    // a server may answer with the page itself
    if (/^[0-9a-f]{7}\b.{0,40}$/.test(text.trim())) return text.trim();
  } catch {
    // opened without a server
  }
  const src = document.querySelector<HTMLScriptElement>("script[src]")?.src ?? "";
  return src.slice(src.lastIndexOf("/") + 1);
}

function report(runs: readonly Kept[], race: Race, build: string, ms: number): string {
  const last = runs.at(-1);
  if (last === undefined) return "";
  const utc = (at: number) => new Date(at).toISOString().slice(0, 16).replace("T", " ");
  const t = trend(runs, last.key);
  const view = VIEWS.find((v) => v.id === last.view);
  return [
    tx("report.title", { at: utc(last.at) }),
    ...(ms === FULL_MS ? [] : [tx("report.test", { s: num(ms / 1000, 0) })]),
    tx("report.build", { build, ruleset: CURRENT_RULESET.version }),
    tx("report.race", {
      race: race.name,
      rows: race.rows,
      from: race.startRow(ms, view?.rowsPerSecond ?? REPLAY_TICKS_PER_SECOND),
    }),
    ...runs.map((r, i) => {
      const verdict = r.bad ? "bad" : r.pass ? "pass" : r.capped ? "capped" : "fail";
      const stretches = (["dive", "home"] as const)
        .filter((k) => r[k].n > 0)
        .map((k) => `${tx(`report.${k}`, { n: r[k].n, ...pair(r[k]) })}.`);
      const line = tx("report.run", {
        n: i + 1,
        at: utc(r.at).slice(11),
        key: r.key,
        verdict: tx(`report.${verdict}`) + (r.bad ? ` (${badText(r).replace(/\.$/, "")})` : ""),
        ...pair(r.all),
        worst: num(r.all.worst),
        lost: r.all.lost,
        total: r.all.n + r.all.lost,
        hz: r.hz,
      });
      return [`${line}.`, ...stretches].join(" ");
    }),
    tx("report.three", {
      verdict: tx(`report.${t.verdict}`, { n: t.n }),
      worse: pct(t.worse),
    }),
    tx("report.screen", {
      w: window.innerWidth,
      h: window.innerHeight,
      dpr: window.devicePixelRatio,
    }),
    tx("report.browser", { ua: navigator.userAgent }),
  ].join("\n");
}

const badText = ({ bad }: Run) =>
  bad === null ? "" : tx(`bad.${bad.kind}`, bad.kind === "cut" ? { s: seconds(bad.ms) } : {});

/**
 * The frame meter (owner 2026-12-31): how smoothly the game's own race view runs on this phone, the
 * same way his iPhone was measured with the art's test page. docs/design/medir-fluidez.md says when
 * it is used and what its numbers mean. Nothing leaves the page.
 */
export function Meter() {
  const race = useMemo(theRace, []);
  const ms = useMemo(limitMs, []);
  const [view, setView] = useState(VIEWS[0]);
  const [runs, setRuns] = useState<readonly Kept[]>([]);
  const [measuring, setMeasuring] = useState(false);
  const [note, setNote] = useState("");
  const [build, setBuild] = useState("");
  // a race mounted anew for each measurement: all of them start from the same state
  const [mounted, setMounted] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const shown = useRef<HTMLDivElement>(null);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);
  useEffect(() => void buildName().then(setBuild), []);
  useEffect(() => {
    if (runs.length > 0) shown.current?.scrollIntoView({ block: "start" });
  }, [runs]);

  if (race === undefined || view === undefined)
    return <p>{tx("race.none", { ruleset: CURRENT_RULESET.version })}</p>;

  const measure = () => {
    flushSync(() => {
      setMounted((n) => n + 1);
      setMeasuring(true);
      setNote("");
    });
    if (root.current === null) return;
    const from = race.startRow(ms, view.rowsPerSecond);
    const playing = view.play(root.current, from);
    const { canvas } = playing;
    bar.current?.scrollIntoView({ block: "start", behavior: "instant" });
    const log = new FrameLog(ms);
    const size = () => `${canvas.width} × ${canvas.height}`;
    let raf = 0;
    let last = Number.NaN;
    let looked = 0;
    let first = { size: "", shown: "" };
    let at = { row: -1, since: 0 };
    let lock: WakeLockSentinel | undefined;
    let over = false;

    /** Four times a second: what would make this another measurement, and the time left. */
    const look = (now: number, row: number) => {
      looked = now;
      if (first.size === "") first = { size: size(), shown: playing.shown() };
      else if (size() !== first.size) log.spoil({ kind: "size" });
      else if (playing.shown() !== first.shown) log.spoil({ kind: "view" });
      if (row !== at.row) at = { row, since: now };
      else if (now - at.since > STILL_MS) log.spoil({ kind: "still" });
      const text = tx("left", { s: Math.max(0, Math.ceil((ms - log.time) / 1000)) });
      if (left.current && left.current.textContent !== text) left.current.textContent = text;
    };
    const frame = (now: number) => {
      const dt = now - last;
      last = now;
      raf = requestAnimationFrame(frame);
      if (Number.isNaN(dt)) return;
      const row = playing.row();
      const state = log.add(dt, race.parts[row] ?? PART.rest);
      if (state === "warm") return;
      if (state !== "run") return finish();
      if (row >= race.rows - TAIL_ROWS) playing.seek(from);
      if (now - looked >= LOOK_MS) look(now, row);
    };
    const hidden = () => {
      if (document.hidden) log.spoil({ kind: "hidden" });
    };
    const sight = new IntersectionObserver(
      (all) => {
        if ((all.at(-1)?.intersectionRatio ?? 0) < 0.5) log.spoil({ kind: "out" });
      },
      { threshold: 0.5 },
    );
    const end = () => {
      over = true;
      stop.current = undefined;
      cancelAnimationFrame(raf);
      sight.disconnect();
      document.removeEventListener("visibilitychange", hidden);
      document.documentElement.style.overflow = "";
      void lock?.release();
    };
    const finish = () => {
      end();
      const key =
        tx("report.key", { view: tx(view.label).toLowerCase(), size: first.size || size() }) +
        (reducedMotion() ? `, ${tx("report.reduced")}` : "");
      const run = { ...log.result(key, Date.now()), view: view.id };
      setRuns((all) => [...all, run].slice(-9));
      setMeasuring(false);
      setMounted((n) => n + 1);
    };
    stop.current = end;
    sight.observe(canvas);
    document.addEventListener("visibilitychange", hidden);
    document.documentElement.style.overflow = "hidden";
    // nobody touches the phone for a minute: many lock themselves before
    navigator.wakeLock?.request("screen").then(
      (l) => {
        lock = l;
        if (over) void l.release();
      },
      () => undefined,
    );
    raf = requestAnimationFrame(frame);
  };
  const cancel = () => {
    stop.current?.();
    setMeasuring(false);
    setMounted((n) => n + 1);
    setNote(tx("stopped"));
  };

  const latest = runs.at(-1);
  const series = latest?.view === view.id ? trend(runs, latest.key).n : 0;
  const start =
    series === 0
      ? tx("start", { s: num(ms / 1000, 0) })
      : series < IN_A_ROW
        ? tx("start.next", { n: series + 1 })
        : tx("start.again");
  return (
    <main className={page.page} aria-labelledby="fps-titulo">
      <header className={page.head}>
        <a className={page.back} href="#juego">
          {tx("back")}
        </a>
        <h1 id="fps-titulo">{tx("title")}</h1>
        <p>{tx("lead", { race: race.name, s: num(ms / 1000, 0) })}</p>
        <p className={page.hint}>{tx("before")}</p>
        {reducedMotion() && <p className={page.bad}>{tx("reduced")}</p>}
      </header>
      <div className={s.body}>
        <div ref={shown} role="status">
          {latest && <Outcome key={runs.length} runs={runs} text={report(runs, race, build, ms)} />}
        </div>
        <fieldset className={s.views} disabled={measuring}>
          <legend>{tx("view")}</legend>
          {VIEWS.map((v) => (
            <Button
              key={v.id}
              id={`fps-ver-${v.id}`}
              variant={v === view ? "primary" : "secondary"}
              aria-pressed={v === view}
              onClick={() => setView(v)}
            >
              {tx(v.label)}
            </Button>
          ))}
        </fieldset>
        <div className={s.bar} ref={bar}>
          <Button
            id="fps-medir"
            variant={measuring ? "secondary" : "primary"}
            onClick={measuring ? cancel : measure}
          >
            {measuring ? tx("stop") : start}
          </Button>
          <span className={s.left} ref={left} id="fps-queda" key={String(measuring)}>
            {measuring ? tx("warm") : note}
          </span>
        </div>
        {/* nobody can pause it, speed it up or change its view while it is measured */}
        <div ref={root} inert={measuring} key={`${view.id}-${mounted}`}>
          {view.draw(race)}
        </div>
      </div>
    </main>
  );
}

/** The last measurement, the three in a row, and all of them as a text to take away. */
function Outcome({ runs, text }: { runs: readonly Kept[]; text: string }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState<"copied" | "selected">();
  const r = runs.at(-1);
  if (r === undefined) return null;
  const t = trend(runs, r.key);
  const tone = (ok: boolean) => (ok ? s.good : s.no);
  const verdict = r.bad ? "run.bad" : r.pass ? "run.pass" : r.capped ? "run.capped" : "run.fail";
  return (
    <Panel title={tx("result")} meta={tx("result.meta", { n: runs.length })} id="fps-resultado">
      <div className={page.stack}>
        <p className={`${s.verdict} ${tone(r.pass)}`} id="fps-veredicto" data-veredicto={verdict}>
          {tx(verdict)}
        </p>
        {r.bad && <p id="fps-motivo">{`${badText(r)} ${tx("bad.again")}`}</p>}
        {!r.bad && r.capped && <p>{tx("run.capped.note")}</p>}
        <dl className={s.figures}>
          {!r.bad && (
            <>
              <dt>{tx("median")}</dt>
              <dd className={tone(r.all.median <= LIMITS.median)}>
                {tx("ms", { v: num(r.all.median) })}
              </dd>
              <dt>{tx("p95")}</dt>
              <dd className={tone(r.all.p95 <= LIMITS.p95)}>{tx("ms", { v: num(r.all.p95) })}</dd>
              {(["dive", "home"] as const).map(
                (k) =>
                  r[k].n > 0 && [
                    <dt key={k}>{tx(`part.${k}`)}</dt>,
                    <dd key={`${k}-v`} className={tone(r[k].ok)}>
                      {tx("part.value", pair(r[k]))}
                    </dd>,
                  ],
              )}
              <dt>{tx("worst")}</dt>
              <dd>{tx("ms", { v: num(r.all.worst) })}</dd>
              <dt>{tx("lost")}</dt>
              <dd>{tx("lost.value", { lost: r.all.lost, n: r.all.n + r.all.lost, hz: r.hz })}</dd>
            </>
          )}
          <dt>{tx("three")}</dt>
          <dd
            id="fps-tres"
            className={t.verdict === "missing" ? undefined : tone(t.verdict === "pass")}
          >
            {tx(`three.${t.verdict}`, { n: t.n, worse: pct(t.worse) })}
          </dd>
        </dl>
        <div className={page.actions}>
          <Button
            id="fps-copiar"
            onClick={async () => setCopied(await copyOrSelect(text, area.current))}
          >
            {tx(copied === "copied" ? "copy.done" : "copy")}
          </Button>
        </div>
        {copied === "selected" && <p className={page.hint}>{tx("copy.shown")}</p>}
        <textarea ref={area} readOnly rows={8} aria-label={tx("report")} value={text} />
      </div>
    </Panel>
  );
}
