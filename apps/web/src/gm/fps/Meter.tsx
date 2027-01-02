import { CURRENT_RULESET } from "@falconess/sim";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { copyOrSelect } from "../../app/copy";
import { interpolate, type TextVars } from "../../text/interpolate";
import { lang, locale } from "../../text/lang";
import { Button } from "../../ui/Button";
import { cx } from "../../ui/cx";
import { Panel } from "../../ui/Panel";
import { reducedMotion } from "../../ui/useMedia";
import page from "../pvp/Creator.module.css";
import { type Figures, FrameLog, IN_A_ROW, LIMITS, PART, type Run, trend } from "./frames";
import s from "./Meter.module.css";
import { type Race, theRace } from "./race";
import TEXT from "./text.json";
import { type Drawer, type Playing, VIEWS } from "./views";

type TextKey = keyof typeof TEXT.es;
const tx = (key: TextKey, vars?: TextVars) => interpolate(TEXT[lang()][key], vars);

const FULL_MS = 60_000;
/** `?prueba=4`: a measurement of 4 s, for the browser tests. The report says it is not a real one. */
function limitMs(): number {
  const secs = Number(new URLSearchParams(window.location.search).get("prueba"));
  return secs >= 1 && secs < 60 ? secs * 1000 : FULL_MS;
}
/** The race goes back before its last rows: its results would be drawn on the page. */
const TAIL_ROWS = 6;
/** How often the page is looked over while it measures, and how long the race may stand still. */
const LOOK_MS = 250;
const STILL_MS = 2500;
/** The video card and the art may take this long to get ready. */
const READY_MS = 15_000;

/** The measurements the page keeps. */
const KEPT = 9;
/** `n`: which measurement of this visit it is, also once the first ones are gone. */
type Kept = Run & { readonly view: string; readonly drawer: Drawer; readonly n: number };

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
  // the private page is one file without a server: its build says it (`vite.config.ts`)
  if (import.meta.env.VITE_BUILD) return import.meta.env.VITE_BUILD;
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
  // a view plays slower than another: its last minute starts at another row
  const used = VIEWS.filter((v) => runs.some((r) => r.view === v.id));
  const from = used.map((v) => race.startRow(ms, v.rowsPerSecond));
  return [
    tx("report.title", { at: utc(last.at) }),
    ...(ms === FULL_MS ? [] : [tx("report.test", { s: num(ms / 1000, 0) })]),
    tx("report.build", { build, ruleset: CURRENT_RULESET.version }),
    tx("report.race", {
      race: race.name,
      rows: race.rows,
      from:
        new Set(from).size < 2
          ? (from[0] ?? 0)
          : used.map((v, i) => `${from[i]} (${tx(v.name)})`).join(", "),
    }),
    ...runs.map((r) => {
      const verdict = r.bad ? "bad" : r.pass ? "pass" : r.capped ? "capped" : "fail";
      const stretches = (["dive", "home"] as const)
        .filter((k) => r[k].n > 0)
        .map((k) => `${tx(`report.${k}`, { n: r[k].n, ...pair(r[k]) })}.`);
      const line = tx("report.run", {
        n: r.n,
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
export function Meter({ onBack }: { onBack?: () => void }) {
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

  if (race === undefined) return <p>{tx("race.none", { ruleset: CURRENT_RULESET.version })}</p>;

  const measure = () => {
    flushSync(() => {
      setMounted((n) => n + 1);
      setMeasuring(true);
      setNote("");
    });
    if (root.current === null) return;
    const box = root.current;
    const from = race.startRow(ms, view.rowsPerSecond);
    let wait = 0;
    let since = Number.NaN;
    /** Once the race can be drawn: a video card takes a moment the first time. */
    const begin = (now: number) => {
      const playing = view.play(box, from);
      if (playing) return run(playing, from);
      if (Number.isNaN(since)) since = now;
      if (now - since > READY_MS) return cancel(tx("unready"));
      wait = requestAnimationFrame(begin);
    };
    stop.current = () => cancelAnimationFrame(wait);
    begin(performance.now());
  };

  const run = (playing: Playing, from: number) => {
    if (!view.full) bar.current?.scrollIntoView({ block: "start", behavior: "instant" });
    const log = new FrameLog(ms);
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
      if (first.size === "") first = { size: playing.size(), shown: playing.shown() };
      else if (playing.changed()) log.spoil({ kind: "drawer" });
      else if (playing.size() !== first.size) log.spoil({ kind: "size" });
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
      playing.stop();
      document.removeEventListener("visibilitychange", hidden);
      document.documentElement.style.overflow = "";
      void lock?.release();
    };
    const finish = () => {
      end();
      const key =
        tx(view.full ? "report.key.full" : "report.key", {
          view: tx(view.name),
          size: first.size || playing.size(),
          drawer: tx(`drawer.${playing.drawer}`),
        }) + (reducedMotion() ? `, ${tx("report.reduced")}` : "");
      const got = { ...log.result(key, Date.now()), view: view.id, drawer: playing.drawer };
      setRuns((all) => [...all, { ...got, n: (all.at(-1)?.n ?? 0) + 1 }].slice(-KEPT));
      setMeasuring(false);
      setMounted((n) => n + 1);
    };
    stop.current = end;
    sight.observe(playing.stage);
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
  const cancel = (why = tx("stopped")) => {
    stop.current?.();
    setMeasuring(false);
    setMounted((n) => n + 1);
    setNote(why);
  };

  const full = view.full && measuring;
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
        {onBack ? (
          <button type="button" id="fps-volver" className={s.back} onClick={onBack}>
            {tx("back.race")}
          </button>
        ) : (
          <a className={page.back} href="#juego">
            {tx("back")}
          </a>
        )}
        <h1 id="fps-titulo">{tx("title")}</h1>
        <p>{tx("lead", { race: race.name, s: num(ms / 1000, 0) })}</p>
        <p className={page.hint}>{tx("before")}</p>
        {reducedMotion() && <p className={page.bad}>{tx("reduced")}</p>}
      </header>
      <div className={s.body}>
        <div ref={shown} role="status">
          {latest && <Outcome key={latest.n} runs={runs} text={report(runs, race, build, ms)} />}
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
        <div className={cx(s.bar, full && s.over)} ref={bar}>
          <Button
            id="fps-medir"
            variant={measuring ? "secondary" : "primary"}
            onClick={measuring ? () => cancel() : measure}
          >
            {measuring ? tx("stop") : start}
          </Button>
          <span className={s.left} ref={left} id="fps-queda" key={String(measuring)}>
            {measuring ? tx("warm") : note}
          </span>
        </div>
        {view.full && <p className={page.hint}>{tx("full")}</p>}
        {/* nobody can pause it, speed it up or change its view while it is measured */}
        <div
          ref={root}
          className={cx(view.full && s.stage, full && s.whole)}
          inert={measuring || view.full}
          key={`${view.id}-${mounted}`}
        >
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
    <Panel
      title={tx("result")}
      meta={<span className={s.meta}>{tx("result.meta", { n: r.n })}</span>}
      id="fps-resultado"
    >
      <div className={page.stack}>
        <p className={`${s.verdict} ${tone(r.pass)}`} id="fps-veredicto" data-veredicto={verdict}>
          {tx(verdict)}
        </p>
        <p id="fps-dibujo" className={r.drawer === "backup" ? s.no : undefined}>
          {tx(`drawn.${r.drawer}`)}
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
        <div className={`${page.actions} ${s.copy}`}>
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
