import {
  activeOverlays,
  type FlightMoment,
  type FlightOverlay,
  type FlightTrack,
  flightAhead,
  flightModel,
  flightMoments,
  flightOverlays,
  glowingAt,
  IMPACT_PAUSE_S,
  type MomentCat,
  orderAt,
  positionAt,
  type RaceLabels,
  rowOf,
  SHAKE_S,
  SKILL_GOLD,
  SKILL_STOP,
  SKILL_WHITE,
  type SkillMoment,
  type SkillStop,
  SLOW_BUDGET_S,
  SLOW_FACTOR,
  shakeAmpOf,
  skillMoments,
  slowWindows,
  stopBetween,
  stopFor,
} from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatSeconds } from "../../text/format";
import { wholeMetres } from "../../text/shown";
import { gameText, ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import { useReducedMotion } from "../../ui/useMedia";
import { REPLAY_TICKS_PER_SECOND, ReplayClock } from "../clock";
import s from "../RaceViewer.module.css";
import { Results } from "../Results";
import { rememberSpeed, startSpeed } from "../speed";
import { raceView } from "../view";
import f from "./FlightReplay.module.css";
import { FirstPersonStage } from "./first-person";
import { useHeadLook } from "./look";
import { Profile, rich, Visor } from "./parts";
import {
  countdownAt,
  distanceText,
  HP_LOW_PCT,
  MOMENT_CATS,
  MOMENT_COLOR,
  planText,
  REPLAY_SPEEDS,
  type ReplaySpeed,
  readingsAt,
  speedText,
  type Tone,
  uniqueColorsOf,
} from "./readings";
import { FlightStage, POS_COLOR, type StageState } from "./stage";
import {
  bandName,
  countdownCaption,
  momentText,
  overlayCaption,
  stageWords,
  styleName,
} from "./words";

/** The cameras: the side view (the default) and her own eyes. */
const CAMS = ["side", "fpv"] as const;
type Cam = (typeof CAMS)[number];

/** The HUD of the runner she follows at `row` (log numbers only). */
function Hud({
  log,
  t,
  row,
  idPrefix,
}: {
  log: RaceLog;
  t: FlightTrack;
  row: number;
  idPrefix: string;
}) {
  const { speed, alt, energy, air, hp, kick } = readingsAt(log, t, row);
  const tone = (v: Tone) => (v === "" ? "" : f[v]);
  return (
    <section className={f.hud} aria-label={ui("ui.flight.hud.aria")} id={`${idPrefix}-vuelo-hud`}>
      <div>
        <b>{ui("ui.flight.hud.speed")}</b>
        <span>
          {speed.value}
          <small className={f.unit}>{ui("ui.flight.hud.kmh")}</small>
        </span>
        <em className={tone(speed.tone)}>{speed.note}</em>
      </div>
      <div>
        <b>{ui("ui.flight.hud.alt")}</b>
        <span data-alt={alt.band}>{alt.text}</span>
        <em>{alt.note}</em>
      </div>
      <div>
        <b>{ui("ui.flight.hud.energy")}</b>
        <span>{Math.round(energy)}</span>
        <div className={f.bar}>
          <i style={{ width: `${energy}%` }} />
        </div>
      </div>
      <div>
        <b>{ui("ui.flight.hud.air")}</b>
        <span>{air.text}</span>
        <em className={tone(air.tone)}>{air.note}</em>
      </div>
      <div className={f.hp}>
        <b>{ui("ui.flight.hud.hp")}</b>
        <div className={f.bar} aria-hidden="true">
          <u
            style={{
              left: `${hp.pct}%`,
              width: `${Math.max(0, Math.min(100 - hp.pct, hp.hit))}%`,
            }}
          />
          <i className={cx(hp.pct < HP_LOW_PCT && f.low)} style={{ width: `${hp.pct}%` }} />
        </div>
        <span>{ui("ui.flight.hud.hp.pct", { pct: Math.round(hp.pct) })}</span>
        <em className={tone(hp.tone)} id={`${idPrefix}-vuelo-fisico`}>
          {hp.note}
        </em>
      </div>
      <div className={f.kick}>
        <b>{ui("ui.flight.hud.kick")}</b>
        <div className={cx(f.bar, kick.pct >= 100 && f.full)} aria-hidden="true">
          <i style={{ width: `${kick.pct}%` }} />
          <s />
        </div>
        <span id={`${idPrefix}-vuelo-remate`}>{kick.text}</span>
        <em className={tone(kick.tone)}>{kick.note}</em>
      </div>
    </section>
  );
}

export type FlightReplayProps = {
  log: RaceLog;
  labels: RaceLabels;
  idPrefix: string;
  onReveal?: (() => void) | undefined;
  /** The slowest speed to start at (the phone's «Rápido»: ×2); the last one chosen if faster. */
  minSpeed?: number | undefined;
  /** How long her skills stop the replay (F-7d; the phone's «Ritmo»); normal pace by default. */
  skillStop?: SkillStop | undefined;
};

/** The color a skill glows in: white, gold, or her escudería's for a unique (inherited too). */
function glowColor(m: SkillMoment, uniqueColors: readonly string[]): string {
  if (m.tier === "white") return SKILL_WHITE;
  if (m.tier === "gold") return SKILL_GOLD;
  return uniqueColors[m.lane] ?? SKILL_WHITE;
}

/** Who glows at `row` and in which color (F-7d): every runner, the player and the rivals. */
function glowsAt(
  skills: readonly SkillMoment[],
  uniqueColors: readonly string[],
  row: number,
): Map<number, { color: string; unique: boolean }> {
  const out = new Map<number, { color: string; unique: boolean }>();
  for (const [lane, m] of glowingAt(skills, row))
    out.set(lane, {
      color: glowColor(m, uniqueColors),
      unique: m.tier === "unique" || m.tier === "inherited",
    });
  return out;
}

/**
 * A ruleset v3 race replayed as the side view of its flight (the approved design7 mock): the
 * stage with the pre-race card, play, the time slider with her moments, speed and slow motion,
 * her HUD (speed, band, energy, air, body and kick), whom to follow and the moments list. Once
 * the replay reaches the finish (or «Ir a la meta»), the classification and the «por qué».
 */
export function FlightReplay({
  log,
  labels,
  idPrefix,
  onReveal,
  minSpeed,
  skillStop = SKILL_STOP,
}: FlightReplayProps) {
  const model = useMemo(() => flightModel(log), [log]);
  const view = useMemo(() => raceView(log, labels), [log, labels]);
  const [resultsClock] = useState(() => new ReplayClock(view.end));
  useEffect(() => () => resultsClock.dispose(), [resultsClock]);
  const reduced = useReducedMotion();
  const [focus, setFocus] = useState(() => view.player?.lane ?? log.results[0]?.lane ?? 0);
  const [playing, setPlaying] = useState(false);
  const [preOpen, setPreOpen] = useState(true);
  // the speed chosen last time, at least `minSpeed` («Ritmo» Rápido on the phone, owner 2026-11-14)
  const [speed, setSpeed] = useState<ReplaySpeed>(() => startSpeed(REPLAY_SPEEDS, minSpeed) ?? 1);
  const [slowOn, setSlowOn] = useState(!reduced);
  const [cat, setCat] = useState<MomentCat>("all");
  const [row, setRow] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [cam, setCam] = useState<Cam>("side");
  // the skill of hers the replay is stopped on (F-7d), "" when none
  const [stopping, setStopping] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<FlightStage | null>(null);
  const fpvRef = useRef<FirstPersonStage | null>(null);
  const head = useHeadLook(reduced);
  const { tick: lookAround } = head;
  const live = useRef({
    row: 0,
    playing: false,
    speed: speed as number,
    slow: !reduced,
    slowBudget: 0,
    hitstop: 0,
    /** The skill of hers the replay is stopped on, and the row of the last stop (-1: none). */
    stopSkill: "",
    lastStop: -1,
    shake: 0,
    shakeAmp: 0,
    now: 0,
    cam: "side" as Cam,
  });

  // her skills (F-7d): every activation, the color each runner's unique glows in, and her lane
  const skills = useMemo(() => skillMoments(log, labels.skillTier), [log, labels]);
  const uniqueColors = useMemo(() => uniqueColorsOf(log, labels), [log, labels]);
  const playerLane = view.player?.lane ?? -1;
  const overlays = useMemo<FlightOverlay[]>(
    () =>
      model ? flightOverlays(log, model, focus, skills, uniqueColors[focus] ?? SKILL_WHITE) : [],
    [log, model, focus, skills, uniqueColors],
  );
  const ahead = useMemo(() => flightAhead(log, focus), [log, focus]);
  const slow = useMemo(() => (model ? slowWindows(model, focus) : []), [model, focus]);
  const moments = useMemo<FlightMoment[]>(() => (model ? flightMoments(model) : []), [model]);
  const styleOf = (lane: number) => model?.tracks[lane]?.style ?? "neutral";
  // biome-ignore lint/correctness/useExhaustiveDependencies: words depend on the log only
  const words = useMemo(() => stageWords(log, labels, styleOf), [log, labels, model]);

  const revealRef = useRef(onReveal);
  revealRef.current = onReveal;
  useEffect(() => {
    if (revealed) {
      resultsClock.seek(resultsClock.end);
      revealRef.current?.();
    }
  }, [revealed, resultsClock]);

  // the stage and its loop
  const stateRef = useRef({ overlays, ahead, slow, focus, skills, uniqueColors, skillStop });
  stateRef.current = { overlays, ahead, slow, focus, skills, uniqueColors, skillStop };
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !model) return;
    const stage = new FlightStage(cv, log, model, words);
    stageRef.current = stage;
    const fpv = new FirstPersonStage(cv, log, model, words);
    fpvRef.current = fpv;
    // the side view sizes the canvas; the first person draws into the same box
    stage.layout();
    const L = live.current;
    let last = performance.now();
    let raf = 0;
    let shown = -1;
    let shownAt = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduced) L.now += dt;
      if (L.shake > 0) L.shake = Math.max(0, L.shake - dt);
      const st = stateRef.current;
      if (L.playing) {
        if (L.hitstop > 0) {
          L.hitstop -= dt;
          if (L.hitstop <= 0 && L.stopSkill !== "") {
            L.stopSkill = "";
            setStopping("");
          }
        } else {
          let rate = REPLAY_TICKS_PER_SECOND * L.speed;
          const inSlow = L.slow && !reduced && st.slow.some(([a, b]) => L.row >= a && L.row <= b);
          if (inSlow && L.slowBudget < SLOW_BUDGET_S) {
            rate *= SLOW_FACTOR;
            L.slowBudget += dt;
          }
          const prev = L.row;
          L.row = Math.min(model.rows, L.row + dt * rate);
          const her = model.tracks[st.focus];
          const imp = her?.events.find(
            (e) => e.kind === "dive" && e.tick > prev && e.tick <= L.row,
          );
          if (imp?.kind === "dive" && !reduced) {
            L.hitstop = IMPACT_PAUSE_S;
            L.shake = SHAKE_S;
            L.shakeAmp = shakeAmpOf(her?.style, imp.gainMms);
            L.row = imp.tick;
          }
          // F-7d: one of her skills stops the replay a moment, only while the camera follows
          // her (the rivals glow without it); with «reducir movimiento» it never freezes
          if (st.focus === playerLane && !reduced) {
            const from = prev === 0 && L.lastStop !== 0 ? -1 : prev;
            const m = stopBetween(st.skills, playerLane, from, L.row, st.skillStop);
            const secs = m ? stopFor(m, st.skillStop) : 0;
            if (m && secs > 0) {
              L.row = m.tick;
              L.lastStop = m.tick;
              L.hitstop = Math.max(L.hitstop, secs);
              L.stopSkill = m.skillId;
              setStopping(m.skillId);
              // the HUD, the slider and the banner show the stopped row at once
              shown = L.row;
              shownAt = now;
              setRow(L.row);
            }
          }
          if (L.row >= model.rows) {
            L.playing = false;
            setPlaying(false);
            setRevealed(true);
          }
        }
      }
      const state: StageState = {
        focus: st.focus,
        row: L.row,
        now: L.now,
        reduced,
        overlays: st.overlays,
        ahead: st.ahead,
        shake: L.shake,
        shakeAmp: L.shakeAmp,
        glows: glowsAt(st.skills, st.uniqueColors, L.row),
      };
      if (L.cam === "fpv") {
        const lk = lookAround(dt, reduced);
        const yaw = Math.round(lk.yaw);
        if (cv.dataset.yaw !== String(yaw)) cv.dataset.yaw = String(yaw);
        fpv.draw(
          { focus: st.focus, row: L.row, now: L.now, reduced, yaw: lk.yaw, lookPitch: lk.pitch },
          dt,
        );
      } else stage.draw(state, dt);
      // the HUD and the slider follow at most ten times a second
      if (L.row !== shown && (!L.playing || now - shownAt >= 100)) {
        shown = L.row;
        shownAt = now;
        setRow(L.row);
      }
      raf = requestAnimationFrame(frame);
    };
    stage.draw(
      {
        focus: stateRef.current.focus,
        row: L.row,
        now: 0,
        reduced,
        overlays: stateRef.current.overlays,
        ahead: stateRef.current.ahead,
        shake: 0,
        shakeAmp: 0,
        glows: glowsAt(stateRef.current.skills, stateRef.current.uniqueColors, L.row),
      },
      -1,
    );
    raf = requestAnimationFrame(frame);
    const onResize = () => {
      fpv.layout();
      stage.layout();
    };
    window.addEventListener("resize", onResize);
    // the wrapper can change width with the window still (the phone game's tablet frame widens for
    // the race, L5): the canvas follows it, a frame later, since its new height resizes the wrapper
    // and must not do so inside the observer's own callback
    const wrapper = cv.parentElement;
    let laidAt = Math.round(wrapper?.getBoundingClientRect().width ?? 0);
    let relayout = 0;
    const ro =
      wrapper && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            const width = Math.round(entries[0]?.contentRect.width ?? laidAt);
            if (width === laidAt) return;
            laidAt = width;
            cancelAnimationFrame(relayout);
            relayout = requestAnimationFrame(onResize);
          })
        : undefined;
    if (wrapper) ro?.observe(wrapper);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(relayout);
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      stageRef.current = null;
      fpvRef.current = null;
    };
  }, [log, model, words, reduced, playerLane, lookAround]);

  if (!model) return null;
  const her = model.tracks[focus] ?? model.tracks[0];
  if (!her) return null;

  const seek = (r: number) => {
    const L = live.current;
    L.row = Math.max(0, Math.min(model.rows, r));
    L.hitstop = 0;
    L.shake = 0;
    L.stopSkill = "";
    L.lastStop = -1;
    setStopping("");
    setRow(L.row);
  };
  const play = (on: boolean) => {
    const L = live.current;
    if (on) {
      setPreOpen(false);
      if (L.row >= model.rows) {
        L.row = 0;
        L.slowBudget = 0;
        L.lastStop = -1;
      }
    }
    L.playing = on;
    setPlaying(on);
  };
  const follow = (lane: number) => setFocus(lane);
  const toFinish = () => {
    play(false);
    seek(model.rows);
    setRevealed(true);
  };

  const ord = orderAt(model, row);
  const place = ord.indexOf(her.lane) + 1;
  const entry = log.entries[her.lane];
  const runner = view.runners.find((r) => r.lane === her.lane);
  const done = her.finishRow <= row;
  const left = wholeMetres(Math.max(0, model.lengthMm - positionAt(her, row)));
  const inSlow = slowOn && !reduced && playing && slow.some(([a, b]) => row >= a && row <= b);
  const act = activeOverlays(overlays, row);
  const nx = countdownAt(ahead, row);
  const capFrom = [act.banner, act.chip]
    .filter((o): o is FlightOverlay => o !== null && overlayCaption(o) !== "")
    .sort((a, b) => b.t0 - a.t0)[0];
  const caption = nx
    ? countdownCaption(nx, Math.max(0, nx.atMm - positionAt(her, row)))
    : capFrom
      ? overlayCaption(capFrom)
      : "";
  const distance = distanceText(log, her.lane);
  const course = labels.courseName(log.courseId);
  const shownMoments = moments.filter((m) => cat === "all" || m.cat === cat);
  const posName = (lane: number) => labels.positionName(log.entries[lane]?.position ?? "pack");

  return (
    <div
      className={f.flight}
      id={`${idPrefix}-vuelo`}
      data-row={Math.round(row)}
      data-banner={act.banner?.id ?? ""}
      data-skill={act.banner?.skill?.id ?? ""}
      data-skill-stop={stopping}
      data-focus={focus}
    >
      <div className={f.stage}>
        <canvas
          ref={canvasRef}
          className={cx(f.canvas, cam === "fpv" && f.look)}
          id={`${idPrefix}-vuelo-lienzo`}
          role="img"
          aria-label={ui("ui.flight.stage.now", {
            lane: her.lane + 1,
            name: runner?.name ?? "",
            place,
            band: bandName(rowOf(her.band, row)),
          })}
          data-yaw="0"
          {...(cam === "fpv" ? head.handlers : {})}
          onClick={(e) => {
            if (head.dragged()) return;
            const r = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - r.left;
            const py = e.clientY - r.top;
            const lane =
              (cam === "fpv" ? fpvRef.current?.laneAt(px, py) : stageRef.current?.laneAt(px, py)) ??
              -1;
            if (lane >= 0) follow(lane);
          }}
        />
        <div className={f.hudtop} aria-hidden="true">
          <div>
            <span className={cx(f.pill, f.big)}>
              {ui("ui.flight.place", { place, n: model.tracks.length })}
            </span>
            <span className={f.pill}>
              {done
                ? ui("ui.flight.arrived", { place: her.place })
                : ui("ui.flight.left", { m: left })}
            </span>
          </div>
          <div>
            {inSlow && <span className={cx(f.pill, f.slowPill)}>{ui("ui.flight.slow.pill")}</span>}
            <span className={f.pill}>{ui("ui.flight.clock", { s: formatSeconds(row) })}</span>
          </div>
        </div>
        {cam === "fpv" && !preOpen && <Visor model={model} t={her} row={row} idPrefix={idPrefix} />}
        {preOpen && (
          <section
            className={f.pre}
            aria-labelledby={`${idPrefix}-vuelo-previa`}
            id={`${idPrefix}-vuelo-tarjeta`}
          >
            <p className={f.kicker}>{ui("ui.flight.pre.kicker")}</p>
            <h3 className={f.preTitle} id={`${idPrefix}-vuelo-previa`}>
              {ui("ui.flight.pre.title", { course, m: wholeMetres(model.lengthMm) })}
            </h3>
            <Profile log={log} model={model} focus={her.lane} />
            <dl className={f.her}>
              <dt>{ui("ui.flight.pre.follow")}</dt>
              <dd>
                {ui("ui.flight.pre.her", {
                  lane: her.lane + 1,
                  name: runner?.name ?? "",
                  position: posName(her.lane),
                  letter: entry?.positionAptitude ?? "—",
                  style: styleName(her.style),
                })}
              </dd>
              {distance && (
                <>
                  <dt>{ui("ui.flight.pre.distance")}</dt>
                  <dd>{distance}</dd>
                </>
              )}
              {entry?.passive && (
                <>
                  <dt>{ui("ui.flight.pre.passive")}</dt>
                  <dd>{gameText(`skill.${entry.passive}`)}</dd>
                </>
              )}
              <dt>{ui("ui.flight.pre.plan")}</dt>
              <dd>{planText(log, her.lane)}</dd>
            </dl>
            <fieldset className={f.field}>
              <legend className="visually-hidden">{ui("ui.flight.pre.pick")}</legend>
              {model.tracks.map((t) => {
                const P = POS_COLOR[log.entries[t.lane]?.position ?? "pack"];
                return (
                  <button
                    key={t.lane}
                    type="button"
                    aria-pressed={t.lane === focus}
                    onClick={() => follow(t.lane)}
                    id={`${idPrefix}-vuelo-previa-c${t.lane + 1}`}
                  >
                    <span>
                      <span
                        style={{ color: t.lane === focus ? "inherit" : P.c }}
                        aria-hidden="true"
                      >
                        {P.glyph}
                      </span>{" "}
                      {ui("ui.flight.lane", { lane: t.lane + 1 })}
                    </span>
                    <small>{styleName(t.style)}</small>
                  </button>
                );
              })}
            </fieldset>
            <button
              type="button"
              className={f.go}
              id={`${idPrefix}-vuelo-salida`}
              onClick={() => play(true)}
            >
              {ui("ui.flight.pre.go")}
            </button>
          </section>
        )}
      </div>

      <fieldset className={cx(f.seg, f.cams)} id={`${idPrefix}-vista`}>
        <legend className="visually-hidden">{ui("ui.flight.cam")}</legend>
        {CAMS.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cam === c}
            id={`${idPrefix}-vista-${c}`}
            onClick={() => {
              setCam(c);
              live.current.cam = c;
              head.reset();
              const cv = canvasRef.current;
              if (cv) cv.dataset.yaw = "0";
            }}
          >
            {ui(`ui.flight.cam.${c}`)}
          </button>
        ))}
      </fieldset>

      <div className={f.ctrl}>
        <button
          type="button"
          className={f.ib}
          id={`${idPrefix}-vuelo-inicio`}
          aria-label={ui("ui.flight.restart")}
          onClick={() => {
            play(false);
            seek(0);
            live.current.slowBudget = 0;
            setPreOpen(true);
          }}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 3a7 7 0 1 1-6.6 9.3l1.9-.6A5 5 0 1 0 10 5v3L5.5 4.5 10 1z" />
          </svg>
        </button>
        <button
          type="button"
          className={f.ib}
          id={`${idPrefix}-reproducir`}
          aria-label={ui(playing ? "ui.flight.pause" : "ui.flight.play")}
          onClick={() => play(!playing)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            {playing ? (
              <>
                <rect x="4" y="3" width="4" height="14" />
                <rect x="12" y="3" width="4" height="14" />
              </>
            ) : (
              <path d="M5 3l12 7-12 7z" />
            )}
          </svg>
        </button>
        <div className={f.scrub}>
          <input
            type="range"
            id={`${idPrefix}-tiempo`}
            min={0}
            max={model.rows}
            step={1}
            value={Math.round(row)}
            aria-label={ui("ui.race.controls.slider")}
            onChange={(e) => {
              setPreOpen(false);
              seek(Number(e.currentTarget.value));
            }}
          />
          <div className={f.marks} aria-hidden="true">
            {moments
              .filter((m) => m.lane === focus)
              .map((m) => (
                <i
                  key={`${m.tick}-${m.id}`}
                  style={{
                    left: `${(100 * m.tick) / model.rows}%`,
                    background: MOMENT_COLOR[m.cat],
                  }}
                />
              ))}
          </div>
        </div>
      </div>
      <div className={f.row2}>
        <fieldset className={f.seg}>
          <legend className="visually-hidden">{ui("ui.flight.speed")}</legend>
          {REPLAY_SPEEDS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={speed === v}
              id={`${idPrefix}-vuelo-x${String(v).replace(".", "")}`}
              onClick={() => {
                setSpeed(v);
                live.current.speed = v;
                rememberSpeed(v);
              }}
            >
              {speedText(v)}
            </button>
          ))}
        </fieldset>
        <button
          type="button"
          className={f.tgl}
          aria-pressed={slowOn}
          id={`${idPrefix}-vuelo-lenta`}
          onClick={() => {
            setSlowOn(!slowOn);
            live.current.slow = !slowOn;
          }}
        >
          {ui("ui.flight.slow")}
        </button>
        <button type="button" id={`${idPrefix}-meta`} onClick={toFinish} className={f.tgl}>
          {ui("ui.flight.toFinish")}
        </button>
      </div>
      <p className={f.cap} aria-live="polite" id={`${idPrefix}-vuelo-texto`}>
        {rich(caption)}
      </p>

      <Hud log={log} t={her} row={row} idPrefix={idPrefix} />

      <h3 className={f.h}>{ui("ui.flight.follow")}</h3>
      <fieldset className={f.foc}>
        <legend className="visually-hidden">{ui("ui.flight.follow")}</legend>
        {model.tracks.map((t) => {
          const P = POS_COLOR[log.entries[t.lane]?.position ?? "pack"];
          return (
            <button
              key={t.lane}
              type="button"
              aria-pressed={t.lane === focus}
              aria-label={ui("ui.flight.follow.aria", {
                lane: t.lane + 1,
                position: posName(t.lane),
                style: styleName(t.style),
              })}
              id={`${idPrefix}-seguir-c${t.lane + 1}`}
              onClick={() => follow(t.lane)}
            >
              <span>
                <span
                  style={{
                    color:
                      t.lane === focus
                        ? "inherit"
                        : `var(--pos-${log.entries[t.lane]?.position ?? "pack"})`,
                  }}
                  aria-hidden="true"
                >
                  {P.glyph}
                </span>{" "}
                {ui("ui.flight.lane", { lane: t.lane + 1 })}
              </span>
              <small style={{ color: t.lane === focus ? "inherit" : `var(--st-${t.style})` }}>
                {styleName(t.style)}
              </small>
            </button>
          );
        })}
      </fieldset>

      <h3 className={f.h}>{ui("ui.flight.mom.title")}</h3>
      <fieldset className={cx(f.seg, f.cats)}>
        <legend className="visually-hidden">{ui("ui.flight.mom.filter")}</legend>
        {MOMENT_CATS.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
            id={`${idPrefix}-momentos-${c}`}
          >
            {ui(`ui.flight.mom.cat.${c}`)}
          </button>
        ))}
      </fieldset>
      <ul className={f.mom} id={`${idPrefix}-momentos`}>
        {shownMoments.length === 0 && <li className={f.empty}>{ui("ui.flight.mom.empty")}</li>}
        {shownMoments.map((m) => {
          const { name, detail } = momentText(m);
          const P = POS_COLOR[log.entries[m.lane]?.position ?? "pack"];
          return (
            <li
              key={`${m.tick}-${m.lane}-${m.id}`}
              data-moment={m.id}
              data-tick={m.tick}
              data-lane={m.lane}
            >
              <button
                type="button"
                className={cx(m.lane === focus && f.mine)}
                style={{ ["--c" as string]: MOMENT_COLOR[m.cat] }}
                onClick={() => {
                  setFocus(m.lane);
                  setPreOpen(false);
                  seek(m.tick - m.lead);
                  play(true);
                  canvasRef.current?.scrollIntoView({
                    block: "nearest",
                    behavior: reduced ? "auto" : "smooth",
                  });
                }}
              >
                <span className={f.t}>{ui("ui.flight.clock", { s: formatSeconds(m.tick) })}</span>
                <span className={f.n}>
                  {name}
                  {m.lane === focus && (
                    <span className={f.tag}>{ui("ui.flight.mom.following")}</span>
                  )}
                </span>
                <span className={f.w}>
                  <span
                    style={{ color: `var(--pos-${log.entries[m.lane]?.position ?? "pack"})` }}
                    aria-hidden="true"
                  >
                    {P.glyph}
                  </span>{" "}
                  {ui("ui.flight.mom.who", { lane: m.lane + 1, position: posName(m.lane) })} —{" "}
                  {detail}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {revealed ? (
        <Results view={view} clock={resultsClock} idPrefix={idPrefix} />
      ) : (
        <p className={s.pending}>{ui("ui.race.pending")}</p>
      )}
    </div>
  );
}
