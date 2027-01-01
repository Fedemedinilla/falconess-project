import type { CameraMode, FlightModel, FlightMoment, FlightTrack } from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import {
  type KeyboardEvent,
  memo,
  type RefCallback,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { formatSeconds } from "../../text/format";
import { ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import { isRepeatTap } from "../../ui/tap";
import { rich } from "../flight/parts";
import {
  finalRowOf,
  HP_LOW_PCT,
  MOMENT_CATS,
  MOMENT_COLOR,
  REPLAY_SPEEDS,
  type ReplaySpeed,
  readingsAt,
  speedText,
  type Tone,
} from "../flight/readings";
import { momentText } from "../flight/words";
import s from "./FullRace.module.css";
import { named, snapRow } from "./model";
import { Mark } from "./parts";
import type { FaceOf } from "./track";

export const TABS = ["race", "moments", "data"] as const;
export type Tab = (typeof TABS)[number];
const TAB_TEXT: Readonly<Record<Tab, string>> = {
  race: "ui.race.full.tab.race",
  moments: "ui.flight.mom.title",
  data: "ui.race.full.tab.data",
};
const TAB_ID: Readonly<Record<Tab, string>> = {
  race: "carrera",
  moments: "momentos",
  data: "datos",
};

/** The marks of her moments, on the thin line and on the bar. */
export function Marks({
  moments,
  lane,
  rows,
}: {
  moments: readonly FlightMoment[];
  lane: number;
  rows: number;
}) {
  return (
    <span className={s.marks} aria-hidden="true">
      {moments
        .filter((m) => m.lane === lane)
        .map((m) => (
          <i
            key={`${m.tick}-${m.id}`}
            style={{ left: `${(100 * m.tick) / rows}%`, background: MOMENT_COLOR[m.cat] }}
          />
        ))}
    </span>
  );
}

const clockText = (row: number) => ui("ui.flight.clock", { s: formatSeconds(row) });

/** The cameras of the race and her own eyes. */
export type View = CameraMode | "fpv";
const VIEW: Readonly<Record<View, { id: string; text: string }>> = {
  follow: { id: "camara-seguimiento", text: "ui.race.full.cam.follow" },
  tv: { id: "camara-televisiva", text: "ui.race.full.cam.tv" },
  fpv: { id: "vista-fpv", text: "ui.flight.cam.fpv" },
};

type ControlsProps = {
  log: RaceLog;
  model: FlightModel;
  her: FlightTrack;
  row: number;
  playing: boolean;
  moments: readonly FlightMoment[];
  names: readonly string[];
  face: FaceOf;
  open: boolean;
  tab: Tab;
  speed: ReplaySpeed;
  /** Undefined under reduced motion: there is no slow motion to choose. */
  slow: boolean | undefined;
  camera: View;
  /** The ones to choose from. */
  cameras: readonly View[];
  /** The sentence that explains the moment, for «Datos». */
  caption: string;
  sheet: RefObject<HTMLElement | null>;
  attach: RefCallback<HTMLElement>;
  /** A touch or a key inside: they stay open a while longer. */
  onTouch: () => void;
  playButton: RefObject<HTMLButtonElement | null>;
  idPrefix: string;
  onTab: (tab: Tab) => void;
  onClose: () => void;
  onPlay: () => void;
  onScrub: (row: number) => void;
  /** Her finger on the bar, and off it. */
  onHold: (on: boolean) => void;
  onSpeed: (speed: ReplaySpeed) => void;
  onSlow: () => void;
  onCamera: (view: View) => void;
  onRestart: () => void;
  onSkip: () => void;
  onMoment: (m: FlightMoment) => void;
};

/** The controls, over the bottom of the track: the bar always, and one of three pages under it. */
export function Controls(p: ControlsProps) {
  const { model, her, row, playing, open, tab, idPrefix } = p;
  const tabs = useRef<HTMLDivElement>(null);
  useTouches(p.sheet, p.onTouch);
  const turn = (e: KeyboardEvent) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (by === 0) return;
    const next = TABS[(TABS.indexOf(tab) + by + TABS.length) % TABS.length] ?? tab;
    p.onTab(next);
    tabs.current?.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  };
  return (
    <section
      ref={p.attach}
      className={cx(s.sheet, !open && s.sheetOff)}
      id={`${idPrefix}-controles`}
      aria-label={ui("ui.race.full.controls")}
      data-open={open}
      inert={!open}
    >
      <div className={s.head}>
        <div
          ref={tabs}
          className={s.tabs}
          role="tablist"
          aria-label={ui("ui.race.full.controls")}
          onKeyDown={turn}
          tabIndex={-1}
        >
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              data-tab={t}
              aria-selected={tab === t}
              aria-controls={`${idPrefix}-hoja`}
              tabIndex={tab === t ? 0 : -1}
              id={`${idPrefix}-hoja-${TAB_ID[t]}`}
              onClick={() => p.onTab(t)}
            >
              {ui(TAB_TEXT[t])}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={s.close}
          id={`${idPrefix}-cerrar`}
          aria-label={ui("ui.race.full.controls.close")}
          onClick={p.onClose}
        >
          <Mark name="close" size={18} />
        </button>
      </div>
      <div className={s.barRow}>
        <button
          ref={p.playButton}
          type="button"
          className={s.play}
          id={`${idPrefix}-reproducir`}
          aria-label={ui(playing ? "ui.flight.pause" : "ui.flight.play")}
          onClick={(e) => {
            if (!isRepeatTap(e)) p.onPlay();
          }}
        >
          <Mark name={playing ? "pause" : "play"} size={22} />
        </button>
        <Bar {...p} rows={model.rows} her={her} row={row} />
      </div>
      <div
        role="tabpanel"
        id={`${idPrefix}-hoja`}
        aria-labelledby={`${idPrefix}-hoja-${TAB_ID[tab]}`}
      >
        {tab === "race" && <RacePage {...p} />}
        {tab === "moments" && (
          <MomentsPage
            moments={p.moments}
            lane={her.lane}
            names={p.names}
            face={p.face}
            open={open}
            idPrefix={idPrefix}
            onMoment={p.onMoment}
          />
        )}
        {tab === "data" && (
          <DataPage log={p.log} her={her} row={row} caption={p.caption} id={idPrefix} />
        )}
      </div>
    </section>
  );
}

function Bar({
  model,
  her,
  row,
  rows,
  moments,
  idPrefix,
  onScrub,
  onHold,
}: ControlsProps & { rows: number }) {
  // a finger falls into her moments; the keys go row by row, or they would never leave one
  const finger = useRef(false);
  const press = (on: boolean) => {
    finger.current = on;
    onHold(on);
  };
  const final = finalRowOf(model, her);
  return (
    <div className={s.bar}>
      <span className={s.groove} aria-hidden="true">
        <span className={s.gone} style={{ transform: `scaleX(${row / rows})` }} />
        <span className={s.final} style={{ left: `${(100 * final) / rows}%` }} />
        <Marks moments={moments} lane={her.lane} rows={rows} />
      </span>
      <input
        type="range"
        id={`${idPrefix}-tiempo`}
        min={0}
        max={rows}
        step={1}
        value={Math.round(row)}
        aria-label={ui("ui.race.controls.slider")}
        aria-valuetext={clockText(row)}
        onPointerDown={() => press(true)}
        onPointerUp={() => press(false)}
        onPointerCancel={() => press(false)}
        onLostPointerCapture={() => press(false)}
        onChange={(e) => {
          const to = Number(e.currentTarget.value);
          onScrub(finger.current ? snapRow(moments, her.lane, to) : to);
        }}
      />
      <span className={s.times} aria-hidden="true">
        <span>{clockText(row)}</span>
        <span>{clockText(rows)}</span>
      </span>
    </div>
  );
}

function RacePage(p: ControlsProps) {
  const { idPrefix } = p;
  return (
    <>
      <div className={s.line}>
        <button
          type="button"
          className={cx(s.bt, s.icon)}
          id={`${idPrefix}-vuelo-inicio`}
          aria-label={ui("ui.flight.restart")}
          onClick={(e) => {
            if (!isRepeatTap(e)) p.onRestart();
          }}
        >
          <Mark name="again" />
        </button>
        <fieldset className={s.seg}>
          <legend className="visually-hidden">{ui("ui.flight.speed")}</legend>
          {REPLAY_SPEEDS.map((v) => (
            <button
              key={v}
              type="button"
              className={s.bt}
              aria-pressed={p.speed === v}
              id={`${idPrefix}-vuelo-x${String(v).replace(".", "")}`}
              onClick={() => p.onSpeed(v)}
            >
              {speedText(v)}
            </button>
          ))}
        </fieldset>
      </div>
      <fieldset className={cx(s.seg, s.cams)}>
        <legend className="visually-hidden">{ui("ui.flight.cam")}</legend>
        {p.cameras.map((v) => (
          <button
            key={v}
            type="button"
            className={s.bt}
            aria-pressed={p.camera === v}
            id={`${idPrefix}-${VIEW[v].id}`}
            onClick={() => p.onCamera(v)}
          >
            {ui(VIEW[v].text)}
          </button>
        ))}
      </fieldset>
      <div className={s.line}>
        {p.slow !== undefined && (
          <button
            type="button"
            className={s.bt}
            aria-pressed={p.slow}
            id={`${idPrefix}-vuelo-lenta`}
            onClick={p.onSlow}
          >
            {ui("ui.flight.slow")}
          </button>
        )}
        <button
          type="button"
          className={cx(s.bt, s.go)}
          id={`${idPrefix}-saltar`}
          onClick={(e) => {
            if (!isRepeatTap(e)) p.onSkip();
          }}
        >
          <Mark name="skip" size={18} />
          {ui("ui.m.race.skip")}
        </button>
      </div>
    </>
  );
}

/** Every moment of the race by kind; a tap goes there and follows her. */
const MomentsPage = memo(function MomentsPage({
  moments,
  lane,
  names,
  face,
  open,
  idPrefix,
  onMoment,
}: {
  moments: readonly FlightMoment[];
  lane: number;
  names: readonly string[];
  face: FaceOf;
  open: boolean;
  idPrefix: string;
  onMoment: (m: FlightMoment) => void;
}) {
  const [cat, setCat] = useState<(typeof MOMENT_CATS)[number]>("all");
  const list = useRef<HTMLUListElement>(null);
  const shown = moments.filter((m) => cat === "all" || m.cat === cat);
  // it opens on the first one of hers
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new list, or the page opened again
  useLayoutEffect(() => {
    const box = list.current;
    const mine = box?.querySelector<HTMLElement>("[data-mine=true]");
    if (box) box.scrollTop = mine ? mine.offsetTop - box.offsetTop - 50 : 0;
  }, [cat, lane, open]);
  return (
    <>
      <fieldset className={s.cats}>
        <legend className="visually-hidden">{ui("ui.flight.mom.filter")}</legend>
        {MOMENT_CATS.map((c) => (
          <button
            key={c}
            type="button"
            className={s.bt}
            aria-pressed={cat === c}
            id={`${idPrefix}-momentos-${c}`}
            onClick={() => setCat(c)}
          >
            {ui(`ui.flight.mom.cat.${c}`)}
          </button>
        ))}
      </fieldset>
      <ul ref={list} className={s.moments} id={`${idPrefix}-momentos`}>
        {shown.length === 0 && <li className={s.none}>{ui("ui.flight.mom.empty")}</li>}
        {shown.map((m) => {
          const { name, detail } = momentText(m);
          return (
            <li key={`${m.tick}-${m.lane}-${m.id}`} data-mine={m.lane === lane}>
              <button
                type="button"
                data-tick={m.tick}
                data-lane={m.lane}
                style={{ borderLeftColor: MOMENT_COLOR[m.cat] }}
                onClick={(e) => {
                  if (!isRepeatTap(e)) onMoment(m);
                }}
              >
                <span className={s.when}>{clockText(m.tick)}</span>
                <span aria-hidden="true">{face(m.lane, 28)}</span>
                <span className={s.what}>
                  <b>{name}</b>
                  <span className={s.whatText}>
                    {ui("ui.race.full.moment", {
                      name: names[m.lane] ?? "",
                      detail: named(detail, names),
                    })}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
});

function Tile({
  label,
  value,
  unit,
  note = "",
  tone = "",
  bar,
}: {
  label: string;
  value: string | number;
  unit?: string;
  note?: string;
  tone?: Tone;
  /** 0 to 100 and its colour. */
  bar?: readonly [number, string | undefined];
}) {
  return (
    <div>
      <dt>{ui(label)}</dt>
      <dd>
        <b>
          {value}
          {unit !== undefined && <small className={s.dataUnit}>{unit}</small>}
        </b>
        {bar && (
          <span className={s.gauge} aria-hidden="true">
            <i className={bar[1]} style={{ transform: `scaleX(${bar[0] / 100})` }} />
          </span>
        )}
        {(note !== "" || !bar) && <em className={tone === "" ? "" : s[tone]}>{note}</em>}
      </dd>
    </div>
  );
}

/** The six readings of today and the sentence that explains the moment. */
function DataPage({
  log,
  her,
  row,
  caption,
  id,
}: {
  log: RaceLog;
  her: FlightTrack;
  row: number;
  caption: string;
  id: string;
}) {
  const { speed, alt, air, energy, hp, kick } = readingsAt(log, her, row);
  return (
    <>
      <dl className={s.data} id={`${id}-vuelo-hud`} aria-label={ui("ui.flight.hud.aria")}>
        <Tile
          label="ui.flight.hud.speed"
          value={speed.value}
          unit={ui("ui.flight.hud.kmh")}
          note={speed.note}
          tone={speed.tone}
        />
        <Tile label="ui.flight.hud.alt" value={alt.text} note={alt.note} />
        <Tile label="ui.flight.hud.air" value={air.text} note={air.note} tone={air.tone} />
        <Tile label="ui.flight.hud.energy" value={Math.round(energy)} bar={[energy, s.energy]} />
        <Tile
          label="ui.flight.hud.hp"
          value={ui("ui.flight.hud.hp.pct", { pct: Math.round(hp.pct) })}
          note={hp.told ? hp.note : ""}
          tone={hp.tone}
          bar={[hp.pct, hp.pct < HP_LOW_PCT ? s.low : s.body]}
        />
        <Tile
          label="ui.flight.hud.kick"
          value={kick.text}
          bar={[kick.told ? kick.pct : 0, s.kick]}
        />
      </dl>
      <p className={s.caption} id={`${id}-vuelo-texto`}>
        {caption !== ""
          ? rich(caption)
          : ui("ui.race.full.data.kick", { kick: ui("ui.flight.hud.kick"), note: kick.note })}
      </p>
    </>
  );
}

/** Hears every touch and key inside `box`. */
function useTouches(box: RefObject<HTMLElement | null>, onTouch: () => void): void {
  const heard = useRef(onTouch);
  heard.current = onTouch;
  useEffect(() => {
    const el = box.current;
    if (el === null) return;
    const hear = () => heard.current();
    // never "input": React draws between this listener and its own, and would put the bar back
    const kinds = ["pointerdown", "keydown", "scroll"] as const;
    for (const k of kinds) el.addEventListener(k, hear, { capture: true, passive: true });
    return () => {
      for (const k of kinds) el.removeEventListener(k, hear, { capture: true });
    };
  }, [box]);
}
