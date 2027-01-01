import {
  type CameraMode,
  type FlightModel,
  type FlightMoment,
  flightAhead,
  flightModel,
  flightMoments,
  flightOverlays,
  orderAt,
  type Pace,
  positionAt,
  type RaceLabels,
  rowOf,
  SKILL_WHITE,
  skillMoments,
  speedAt,
} from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { formatSeconds } from "../../text/format";
import { kmh, wholeMetres } from "../../text/shown";
import { ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import { useFlowTimer } from "../../ui/flowTimer";
import { isRepeatTap } from "../../ui/tap";
import { useReducedMotion } from "../../ui/useMedia";
import { rememberCamera, startCamera } from "../camera";
import { Visor } from "../flight/parts";
import {
  energyPct,
  HP_LOW_PCT,
  hpPct,
  REPLAY_SPEEDS,
  type ReplaySpeed,
  speedText,
  uniqueColorsOf,
} from "../flight/readings";
import { rememberSpeed, startSpeed } from "../speed";
import { raceView } from "../view";
import { Controls, Marks, type Tab } from "./Controls";
import { RaceClock } from "./clock";
import { Before, Finish, Result } from "./Ends";
import { FirstPerson } from "./FirstPerson";
import s from "./FullRace.module.css";
import { divingAt, geometry, namesOf, noticeAt, placesOf } from "./model";
import { Mark } from "./parts";
import { heightText, Ribbon } from "./Ribbon";
import type { FaceOf, Track, TrackHandle } from "./track";

/** «Saltar», the hint and her whole label leave this long after the start; the controls, untouched. */
const START_MS = 4000;
const CONTROLS_MS = 4000;
/** Her whole label, after another one is followed. */
const FOLLOW_MS = 2500;

export type FullRaceProps = {
  log: RaceLog;
  labels: RaceLabels;
  idPrefix: string;
  /** What draws the race, and the faces. */
  track: Track;
  face: FaceOf;
  /** False while the track gets ready: the race waits on its card. */
  ready?: boolean | undefined;
  /** «Ritmo»: how long her skills stop the race; Rápido starts at ×2 at least. */
  pace?: Pace | undefined;
  /**
   * The host's: the race with its card before it, her place over the last frame (how long is the
   * host's to say), or the result.
   */
  stage: "race" | "finish" | "result";
  /** The race played to its last row. */
  onEnd: () => void;
  /** «Saltar», or a tap on her place. */
  onSkip: () => void;
  /** Today's result card and tip. */
  result: ReactNode;
  onAgain: () => void;
  onContinue: () => void;
};

/** A race of v3 on, on the whole screen (docs/design/carrera-grafica.md §8). */
export function FullRace(props: FullRaceProps) {
  const model = useMemo(() => flightModel(props.log), [props.log]);
  return model === null ? null : <Race {...props} model={model} />;
}

type Size = { readonly w: number; readonly h: number };
/**
 * The size of a box, followed while it is on the page. Zero until the page gives it one: a viewer
 * may open the page in a frame with no size yet (ADR-0056).
 */
function useSize<T extends HTMLElement>() {
  const box = useRef<T>(null);
  const [size, setSize] = useState<Size>({ w: 0, h: 0 });
  const attach = useCallback((el: T) => {
    box.current = el;
    const read = () => {
      const { offsetWidth: w, offsetHeight: h } = el;
      setSize((old) => (old.w === w && old.h === h ? old : { w, h }));
    };
    read();
    const seen = new ResizeObserver(read);
    seen.observe(el);
    return () => {
      seen.disconnect();
      box.current = null;
    };
  }, []);
  return { box, attach, size };
}

function Race({
  log,
  labels,
  idPrefix,
  track: DrawnTrack,
  face,
  ready = true,
  pace = "normal",
  stage,
  onEnd,
  onSkip,
  result,
  onAgain,
  onContinue,
  model,
}: FullRaceProps & { model: FlightModel }) {
  const reduced = useReducedMotion();
  const view = useMemo(() => raceView(log, labels), [log, labels]);
  const names = useMemo(() => namesOf(log, labels), [log, labels]);
  const places = useMemo(() => placesOf(model), [model]);
  const skills = useMemo(() => skillMoments(log, labels.skillTier), [log, labels]);
  const moments = useMemo(() => flightMoments(model), [model]);
  const player = view.player?.lane ?? -1;

  const [focus, setFocus] = useState(() => view.player?.lane ?? log.results[0]?.lane ?? 0);
  const [speed, setSpeed] = useState<ReplaySpeed>(
    () => startSpeed(REPLAY_SPEEDS, pace === "fast" ? 2 : undefined) ?? 1,
  );
  const [slow, setSlow] = useState(true);
  const [chosen, setCamera] = useState<CameraMode>(startCamera);
  // the television cuts: not under reduced motion
  const camera = reduced ? "follow" : chosen;
  const [firstPerson, setFirstPerson] = useState(false);
  const [started, setStarted] = useState(false);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("race");
  /** «Saltar» on its own and the hint, for a while after the start. */
  const [tip, setTip] = useState(false);
  /** Her name and numbers next to her: why they came, null once they left. */
  const [label, setLabel] = useState<string | null>(null);
  /** Counts the cuts of the picture, and the touches on the controls. */
  const [cuts, setCuts] = useState(0);
  const [touches, setTouches] = useState(0);
  const [held, setHeld] = useState(false);

  const [clock] = useState(
    () =>
      new RaceClock(model, { lane: focus, playerLane: player, skills, pace, speed, slow, reduced }),
  );
  useEffect(() => () => clock.dispose(), [clock]);
  useLayoutEffect(() => {
    clock.set({ lane: focus, pace, speed, slow, reduced });
  }, [clock, focus, pace, speed, slow, reduced]);
  const { row, playing, atEnd, skill } = useSyncExternalStore(
    clock.subscribe,
    clock.getSnapshot,
    clock.getSnapshot,
  );

  const overlays = useMemo(
    () =>
      flightOverlays(log, model, focus, skills, uniqueColorsOf(log, labels)[focus] ?? SKILL_WHITE),
    [log, model, focus, skills, labels],
  );
  const ahead = useMemo(() => flightAhead(log, focus), [log, focus]);

  const racing = stage === "race" && started;
  const tag = useRef<HTMLDivElement>(null);
  const trackBox = useRef<TrackHandle>(null);
  const pauseButton = useRef<HTMLButtonElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const finishButton = useRef<HTMLButtonElement>(null);
  const resultBox = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const { attach: onRoot, size } = useSize<HTMLElement>();
  const { attach: onStrip, size: strip } = useSize<HTMLFieldSetElement>();
  const { box: sheet, attach: onSheet, size: sheetSize } = useSize<HTMLElement>();
  const geo = useMemo(
    () => geometry(size.w, size.h, window.devicePixelRatio || 1),
    [size.w, size.h],
  );

  // the race ends on its last row, not when someone drags the bar to it
  const ended = racing && atEnd && !playing && !held;
  const wasPlaying = useRef(false);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (ended && wasPlaying.current) end.current();
    wasPlaying.current = playing;
  }, [ended, playing]);
  // past the race the picture is its last one, however the host got there
  useLayoutEffect(() => {
    if (stage === "race") return;
    clock.pause();
    clock.seek(model.rows);
    setOpen(false);
    setFirstPerson(false);
  }, [stage, clock, model.rows]);

  useFlowTimer(
    tip ? START_MS : undefined,
    () => {
      // «Saltar» does not leave with the focus
      if (document.activeElement === skipButton.current) pauseButton.current?.focus();
      setTip(false);
    },
    "tip",
  );
  useFlowTimer(
    label === null ? undefined : label === "start" ? START_MS : FOLLOW_MS,
    () => setLabel(null),
    `label:${label}`,
  );
  const leaves = open && playing && tab === "race" && !held;
  useFlowTimer(
    leaves ? CONTROLS_MS : undefined,
    () => {
      // whoever goes through them with the keys is still there
      const at = document.activeElement;
      if (sheet.current?.contains(at) && at?.matches(":focus-visible")) setTouches((n) => n + 1);
      else close();
    },
    `controls:${touches}`,
  );

  const show = (to: Tab) => {
    setTab(to);
    setOpen(true);
  };
  const close = useCallback(() => setOpen(false), []);
  // the focus goes along: into the controls, back to the pause, and to what each stage shows
  const was = useRef({ open: false, mode: "before" });
  const mode = stage === "race" ? (started ? "race" : "before") : stage;
  useLayoutEffect(() => {
    const at = document.activeElement;
    const lost = at === null || at === document.body || !at.isConnected || at.closest("[inert]");
    const go = (to: RefObject<HTMLElement | null>) => to.current?.focus({ preventScroll: true });
    if (mode !== was.current.mode) {
      if (lost)
        go(
          { race: pauseButton, before: title, finish: finishButton, result: resultBox }[mode] ??
            title,
        );
    } else if (open && !was.current.open) go(playButton);
    else if (!open && was.current.open && lost) go(pauseButton);
    was.current = { open, mode };
  }, [open, mode]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, close]);

  const cut = useCallback(() => setCuts((n) => n + 1), []);
  const follow = useCallback(
    (lane: number) => {
      if (started) setLabel(`follow:${lane}`);
      if (lane === focus) return;
      setFocus(lane);
      if (started) cut();
    },
    [focus, started, cut],
  );
  const start = () => {
    setStarted(true);
    setTip(true);
    setLabel("start");
    clock.play();
  };
  const restart = () => {
    setTip(false);
    setLabel(null);
    clock.pause();
    clock.seek(0);
    setOpen(false);
    setStarted(false);
    setFirstPerson(false);
  };
  const toMoment = useCallback(
    (m: FlightMoment) => {
      setFocus(m.lane);
      setLabel(`moment:${m.tick}-${m.lane}`);
      setOpen(false);
      cut();
      clock.set({ lane: m.lane });
      clock.seek(Math.max(0, m.tick - m.lead));
      clock.play();
    },
    [clock, cut],
  );
  const onTrack = (e: MouseEvent<HTMLButtonElement>) => {
    if (trackBox.current?.dragged?.() || isRepeatTap(e)) return;
    if (open) return close();
    // a key press has no place on the track
    const box = e.currentTarget.getBoundingClientRect();
    const lane =
      e.detail === 0
        ? -1
        : (trackBox.current?.laneAt(e.clientX - box.left, e.clientY - box.top) ?? -1);
    if (lane >= 0 && lane !== focus) follow(lane);
    else show("race");
  };

  // her two bars go with her, frame by frame
  const top = strip.h;
  // on a wide screen they stand beside her, not under
  const beside = sheetSize.w < size.w;
  const bottom = open && !beside ? sheetSize.h : 0;
  const right = open && beside ? sheetSize.w + 8 : 0;
  const wide = racing && (label !== null || open || !playing);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another track answers through the ref
  useLayoutEffect(
    () =>
      clock.onFrame(() => {
        const el = tag.current;
        if (el === null) return;
        const feet = trackBox.current?.feetOf(focus) ?? null;
        el.dataset.out = String(feet === null);
        if (feet === null) return;
        const half = el.offsetWidth / 2 + 2;
        const x = Math.max(half, Math.min(size.w - right - half, feet.x));
        const y = Math.max(top + 56, Math.min(feet.y + 8, size.h - bottom - (open ? 52 : 90)));
        el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      }),
    [clock, focus, camera, size, top, bottom, right, open, firstPerson, racing, wide],
  );

  const her = model.tracks[focus] ?? model.tracks[0];
  if (her === undefined) return null;
  const name = names[focus] ?? "";
  const order = orderAt(model, row);
  const place = order.indexOf(her.lane) + 1;
  const done = her.finishRow <= row;
  const left = wholeMetres(Math.max(0, model.lengthMm - positionAt(her, row)));
  const fast = kmh(speedAt(her, row));
  const diving = racing && !open && !firstPerson && divingAt(overlays, row);
  const notice = started ? noticeAt(overlays, ahead, model, focus, row, names) : null;
  const hint = racing && tip && notice === null;
  const energy = energyPct(log, her, row);
  const hp = hpPct(her, row);
  const Shown = firstPerson ? FirstPerson : DrawnTrack;
  const toFollow = player >= 0 ? player : focus;
  const finalPlace = view.runners.find((r) => r.lane === toFollow)?.result.place ?? place;

  return (
    <section
      ref={onRoot}
      className={cx(s.race, diving && s.dive, reduced && s.still)}
      id={`${idPrefix}-vuelo`}
      aria-label={ui("ui.race.full.race")}
      data-mode={mode}
      data-row={Math.round(row)}
      data-playing={playing}
      data-focus={focus}
      data-dive={diving}
      data-skill-stop={skill}
      style={
        {
          ["--strip" as string]: `${geo.strip}px`,
          ["--sheet" as string]: `${bottom}px`,
        } as CSSProperties
      }
    >
      <button
        type="button"
        className={s.track}
        id={`${idPrefix}-pista`}
        aria-label={ui(open ? "ui.race.full.controls.close" : "ui.race.full.controls.open")}
        aria-describedby={`${idPrefix}-ahora`}
        inert={!racing}
        onClick={onTrack}
      >
        {size.w > 0 && size.h > 0 && (
          <Shown
            log={log}
            model={model}
            labels={labels}
            clock={clock}
            focus={focus}
            camera={camera}
            reduced={reduced}
            top={top}
            bottom={bottom}
            right={right}
            handle={trackBox}
          />
        )}
      </button>
      {cuts > 0 && !reduced && (
        <span key={cuts} className={s.cut} data-cut={cuts} aria-hidden="true" />
      )}
      <p className="visually-hidden" id={`${idPrefix}-ahora`}>
        {ui("ui.race.full.now", { name, place, height: heightText(rowOf(her.band, row)), m: left })}
      </p>
      {racing && firstPerson && (
        <div className={s.visor}>
          <Visor model={model} t={her} row={row} idPrefix={idPrefix} />
        </div>
      )}
      {racing && (
        <div
          ref={tag}
          className={cx(s.tag, wide && s.tagWide)}
          id={`${idPrefix}-barras`}
          data-wide={wide}
          aria-hidden="true"
        >
          <b>{name}</b>
          <TagBar icon="energy" pct={energy} tone={s.energy} />
          <TagBar icon="body" pct={hp} tone={hp < HP_LOW_PCT ? s.low : s.body} />
        </div>
      )}
      <Ribbon
        attach={onStrip}
        log={log}
        model={model}
        places={places}
        clock={clock}
        row={row}
        names={names}
        focus={focus}
        player={player}
        waiting={mode === "before"}
        settled={reduced || !playing}
        size={geo}
        face={face}
        positionName={(lane) => labels.positionName(log.entries[lane]?.position ?? "pack")}
        onFollow={follow}
        idPrefix={idPrefix}
      />
      {(racing || stage === "finish") && (
        <>
          <div className={s.fast} id={`${idPrefix}-picada`} aria-hidden="true">
            {fast}
            <small>{ui("ui.flight.hud.kmh")}</small>
          </div>
          <div className={s.top}>
            <div className={s.info} id={`${idPrefix}-puesto`} aria-hidden="true">
              <b>
                {ui("ui.race.place", { place })}
                <small>/{model.tracks.length}</small>
              </b>
              <span className={s.infoText}>
                <strong>
                  {done
                    ? ui("ui.flight.arrived", { place: her.place })
                    : ui("ui.flight.left", { m: left })}
                </strong>
                <span>
                  {ui("ui.flight.clock", { s: formatSeconds(Math.min(row, her.finishRow)) })}
                  {" · "}
                  {fast} {ui("ui.flight.hud.kmh")}
                  {speed !== 1 && ` · ${speedText(speed)}`}
                </span>
              </span>
            </div>
            {racing && (
              <div className={s.corner}>
                <button
                  ref={pauseButton}
                  type="button"
                  className={cx(s.round, !playing && s.gold, open && s.off)}
                  id={`${idPrefix}-pausa`}
                  aria-label={ui(playing ? "ui.flight.pause" : "ui.flight.play")}
                  inert={open}
                  onClick={(e) => {
                    if (isRepeatTap(e)) return;
                    if (playing) {
                      clock.pause();
                      show("race");
                    } else clock.play();
                  }}
                >
                  <Mark name={playing ? "pause" : "play"} />
                </button>
                <button
                  ref={skipButton}
                  type="button"
                  className={cx(s.skip, (!tip || open) && s.off)}
                  id={`${idPrefix}-saltar-suelto`}
                  inert={!tip || open}
                  onClick={(e) => {
                    if (!isRepeatTap(e)) onSkip();
                  }}
                >
                  <Mark name="skip" />
                  {ui("ui.m.race.skip")}
                </button>
              </div>
            )}
          </div>
        </>
      )}
      {racing && !open && !firstPerson && (notice !== null || hint) && (
        <div className={s.notice} id={`${idPrefix}-aviso`} aria-hidden="true">
          {notice === null ? (
            <span className={s.detail}>{ui("ui.race.full.controls.hint")}</span>
          ) : (
            <>
              {notice.title !== "" && (
                <b key={notice.key.split("|")[0]} className={s.title} data-look={notice.look}>
                  {notice.title}
                </b>
              )}
              {notice.detail !== "" && (
                <span
                  key={notice.key.split("|")[1]}
                  className={cx(s.detail, notice.countdown && s.countdown)}
                >
                  {notice.detail}
                </span>
              )}
            </>
          )}
        </div>
      )}
      {racing && !open && (
        <div className={s.thin} id={`${idPrefix}-avance`} aria-hidden="true">
          <i style={{ transform: `scaleX(${row / model.rows})` }} />
          <Marks moments={moments} lane={focus} rows={model.rows} />
        </div>
      )}
      <p className="visually-hidden" aria-live="polite" id={`${idPrefix}-relato`}>
        {racing ? (notice?.spoken ?? "") : ""}
      </p>
      {racing && (
        <Controls
          log={log}
          model={model}
          her={her}
          row={row}
          playing={playing}
          moments={moments}
          names={names}
          face={face}
          open={open}
          tab={tab}
          speed={speed}
          slow={reduced ? undefined : slow}
          camera={firstPerson ? "fpv" : camera}
          cameras={reduced ? ["follow", "fpv"] : ["follow", "tv", "fpv"]}
          caption={notice?.caption ?? ""}
          sheet={sheet}
          attach={onSheet}
          onTouch={() => setTouches((n) => n + 1)}
          playButton={playButton}
          idPrefix={idPrefix}
          onTab={setTab}
          onClose={close}
          onPlay={() => (playing ? clock.pause() : clock.play())}
          onScrub={(to) => {
            clock.seek(to);
            setTouches((n) => n + 1);
          }}
          onHold={(on) => {
            setHeld(on);
            clock.hold(on);
          }}
          onSpeed={(v) => {
            setSpeed(v);
            rememberSpeed(v);
          }}
          onSlow={() => setSlow(!slow)}
          onCamera={(to) => {
            setFirstPerson(to === "fpv");
            if (to === "fpv" || to === camera) return;
            setCamera(to);
            rememberCamera(to);
            if (!firstPerson) cut();
          }}
          onRestart={restart}
          onSkip={onSkip}
          onMoment={toMoment}
        />
      )}
      {mode === "before" && (
        <Before
          view={view}
          model={model}
          focus={focus}
          name={name}
          face={face}
          ready={ready}
          title={title}
          idPrefix={idPrefix}
          onStart={start}
          onSkip={onSkip}
        />
      )}
      {stage === "finish" && (
        <Finish place={finalPlace} button={finishButton} idPrefix={idPrefix} onTap={onSkip} />
      )}
      {stage === "result" && (
        <Result
          view={view}
          names={names}
          face={face}
          box={resultBox}
          idPrefix={idPrefix}
          onAgain={onAgain}
          onContinue={onContinue}
        >
          {result}
        </Result>
      )}
    </section>
  );
}

function TagBar({
  icon,
  pct,
  tone,
}: {
  icon: "energy" | "body";
  pct: number;
  tone: string | undefined;
}) {
  return (
    <span className={cx(s.tagBar, tone)}>
      <Mark name={icon} size={10} />
      <span className={s.gauge}>
        <i className={tone} style={{ transform: `scaleX(${pct / 100})` }} />
      </span>
      <small>{Math.round(pct)}</small>
    </span>
  );
}
