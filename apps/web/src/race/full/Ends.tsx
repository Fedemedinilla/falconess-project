import type { FlightModel } from "@falconess/race-view";
import { type ReactNode, type RefObject, useState } from "react";
import { Letter } from "../../screens/shared/Letter";
import { wholeMetres } from "../../text/shown";
import { gameText, ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import { isRepeatTap } from "../../ui/tap";
import { Profile } from "../flight/parts";
import { distanceText, planText } from "../flight/readings";
import { POS_COLOR } from "../flight/stage";
import { styleName } from "../flight/words";
import type { RaceView } from "../view";
import { finishMargin, finishTime } from "../words";
import s from "./FullRace.module.css";
import { Mark } from "./parts";
import type { FaceOf } from "./track";

/** Before the race: the track's profile with the flight plans, and who she is. */
export function Before({
  view,
  model,
  focus,
  name,
  face,
  ready,
  title,
  idPrefix,
  onStart,
  onSkip,
}: {
  view: RaceView;
  model: FlightModel;
  focus: number;
  name: string;
  face: FaceOf;
  /** The track can draw; until then the race waits. */
  ready: boolean;
  title: RefObject<HTMLHeadingElement | null>;
  idPrefix: string;
  onStart: () => void;
  onSkip: () => void;
}) {
  const { log, labels } = view;
  const entry = log.entries[focus];
  const her = model.tracks[focus];
  const distance = distanceText(log, focus);
  const kinds = [...new Set(log.geometry.segments.map((g) => g.type))];
  const P = POS_COLOR[entry?.position ?? "pack"];
  return (
    <section
      className={s.before}
      aria-labelledby={`${idPrefix}-vuelo-previa`}
      id={`${idPrefix}-vuelo-tarjeta`}
    >
      <div className={s.beforeIn}>
        <p className={s.hint}>{ui("ui.race.full.strip.hint")}</p>
        <div className={s.card}>
          <p className={s.kicker}>{ui("ui.flight.pre.kicker")}</p>
          <h2 ref={title} tabIndex={-1} id={`${idPrefix}-vuelo-previa`}>
            {ui("ui.flight.pre.title", {
              course: labels.courseName(log.courseId),
              m: wholeMetres(model.lengthMm),
            })}
          </h2>
          <Profile log={log} model={model} focus={focus} />
          <ul className={s.legend} aria-hidden="true">
            {kinds.map((k) => (
              <li key={k}>
                <i style={{ background: `var(--seg-${k})` }} />
                {labels.segmentName(k)}
              </li>
            ))}
            <li>
              <i className={s.legendFinal} />
              {ui("ui.race.phase.final")}
            </li>
          </ul>
          <div className={s.who}>
            <span aria-hidden="true">{face(focus, 56)}</span>
            <div>
              <b id={`${idPrefix}-vuelo-sigues`}>{name}</b>
              <p>
                <span style={{ color: P.c }} aria-hidden="true">
                  {P.glyph}
                </span>{" "}
                {labels.positionName(entry?.position ?? "pack")}{" "}
                <span className="visually-hidden">{ui("ui.position.letter")}</span>
                {entry && <Letter letter={entry.positionAptitude} />} ·{" "}
                {styleName(her?.style ?? "neutral")}
              </p>
            </div>
          </div>
          <dl className={s.facts}>
            {distance !== null && (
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
            <dd>{planText(log, focus)}</dd>
          </dl>
        </div>
      </div>
      <Foot
        side={{
          id: `${idPrefix}-saltar-antes`,
          onTap: onSkip,
          label: (
            <>
              <Mark name="skip" size={18} />
              {ui("ui.m.race.skip")}
            </>
          ),
        }}
        main={{
          id: `${idPrefix}-vuelo-salida`,
          onTap: onStart,
          disabled: !ready,
          label: ui(ready ? "ui.flight.pre.go" : "ui.race.full.preparing"),
        }}
      />
    </section>
  );
}

type FootButton = { id: string; onTap: () => void; label: ReactNode; disabled?: boolean };
function Foot({ side, main }: { side: FootButton; main: FootButton }) {
  return (
    <div className={s.foot}>
      {[side, main].map((b) => (
        <button
          key={b.id}
          type="button"
          className={cx(s.big, b === side && s.side)}
          id={b.id}
          disabled={b.disabled}
          onClick={(e) => {
            if (!isRepeatTap(e)) b.onTap();
          }}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
}

/** Her place over the track at the end of the race; a tap goes on. */
export function Finish({
  place,
  button,
  idPrefix,
  onTap,
}: {
  place: number;
  button: RefObject<HTMLButtonElement | null>;
  idPrefix: string;
  onTap: () => void;
}) {
  return (
    <button
      ref={button}
      type="button"
      className={s.finish}
      id={`${idPrefix}-llegada`}
      aria-label={`${ui("ui.flight.arrived", { place })}. ${ui("ui.m.result.next")}`}
      onClick={(e) => {
        if (!isRepeatTap(e)) onTap();
      }}
    >
      <span className={s.stamp}>{ui("ui.m.race.place", { place })}</span>
    </button>
  );
}

/** The result over the track: today's card and tip (`children`), and the classification, folded. */
export function Result({
  view,
  names,
  face,
  box,
  idPrefix,
  children,
  onAgain,
  onContinue,
}: {
  view: RaceView;
  names: readonly string[];
  face: FaceOf;
  box: RefObject<HTMLElement | null>;
  idPrefix: string;
  children: ReactNode;
  onAgain: () => void;
  onContinue: () => void;
}) {
  const [unfolded, setUnfolded] = useState(false);
  const list = `${idPrefix}-clasificacion`;
  return (
    <section
      ref={box}
      tabIndex={-1}
      className={s.result}
      id={`${idPrefix}-resultado`}
      aria-label={ui("ui.race.full.result")}
    >
      <div className={s.resultIn}>
        {children}
        <div className={s.table}>
          <button
            type="button"
            className={s.fold}
            id={`${list}-ver`}
            aria-expanded={unfolded}
            aria-controls={list}
            onClick={() => setUnfolded(!unfolded)}
          >
            {ui("ui.race.result.title")}
            <span aria-hidden="true">{unfolded ? "−" : "+"}</span>
          </button>
          <ol id={list} hidden={!unfolded}>
            {view.byPlace.map((r) => (
              <li key={r.lane} className={cx(r.isPlayer && s.rowMine)}>
                <b>{ui("ui.race.place", { place: r.result.place })}</b>
                <span aria-hidden="true">{face(r.lane, 28)}</span>
                <span className={s.rowName}>{names[r.lane]}</span>
                <span>{finishTime(r.result)}</span>
                <small className={s.rowGap}>{finishMargin(r.result)}</small>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <Foot
        side={{
          id: `${idPrefix}-ver-otra-vez`,
          onTap: onAgain,
          label: (
            <>
              <Mark name="play" size={18} />
              {ui("ui.m.race.again")}
            </>
          ),
        }}
        main={{
          id: `${idPrefix}-seguir`,
          onTap: onContinue,
          label: ui("ui.m.continue"),
        }}
      />
    </section>
  );
}
