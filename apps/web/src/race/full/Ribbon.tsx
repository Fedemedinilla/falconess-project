import { type FlightModel, orderAt, rowOf } from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import { type CSSProperties, type RefCallback, useLayoutEffect, useRef } from "react";
import { ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import { POS_COLOR } from "../flight/stage";
import { bandLow } from "../flight/words";
import type { RaceClock } from "./clock";
import s from "./FullRace.module.css";
import { faceAt, type Geometry, type Places } from "./model";
import type { FaceOf } from "./track";

/** «en el suelo», «banda alta»: her height in a sentence. */
export const heightText = (band: number): string =>
  band > 0 ? ui("ui.race.full.band", { band: bandLow(band) }) : ui("ui.flight.hud.air.ground");

/**
 * The strip: the last one on the left, the first on the right, each face as high as she flies, and
 * the places under them. A tap on a face follows her. Before the race they wait in lane order,
 * each with the shape of her position.
 */
export function Ribbon({
  attach,
  log,
  model,
  places,
  clock,
  row,
  names,
  focus,
  player,
  waiting,
  settled,
  size,
  face,
  positionName,
  onFollow,
  idPrefix,
}: {
  attach: RefCallback<HTMLFieldSetElement>;
  log: RaceLog;
  model: FlightModel;
  places: Places;
  clock: RaceClock;
  row: number;
  names: readonly string[];
  focus: number;
  player: number;
  waiting: boolean;
  /** Every face on a whole place: with reduced motion, and in pause, so none hides another. */
  settled: boolean;
  size: Geometry;
  face: FaceOf;
  positionName: (lane: number) => string;
  onFollow: (lane: number) => void;
  idPrefix: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const n = model.tracks.length;
  // the faces move with every frame, outside React
  useLayoutEffect(() => {
    const root = box.current;
    if (root === null) return;
    const spots = model.tracks.map((t) => ({
      lane: t.lane,
      spot: root.querySelector<HTMLElement>(`[data-lane="${t.lane}"]`),
      face: root.querySelector<HTMLElement>(`[data-lane="${t.lane}"] [data-part="face"]`),
      stem: root.querySelector<HTMLElement>(`[data-lane="${t.lane}"] [data-part="stem"]`),
    }));
    return clock.onFrame((state) => {
      for (const { lane, spot, face, stem } of spots) {
        const at = waiting ? { x: lane, up: 0 } : faceAt(model, places, lane, state.row, settled);
        // in her own widths: a slot is as wide as its button
        if (spot) spot.style.transform = `translate3d(${at.x * 100}%, 0, 0)`;
        if (face) face.style.transform = `translate3d(0, ${-at.up * size.step}px, 0)`;
        if (stem) stem.style.transform = `scaleY(${at.up / 3})`;
      }
    });
  }, [clock, model, places, waiting, settled, size.step]);

  const order = orderAt(model, row);
  return (
    <fieldset
      ref={attach}
      className={s.strip}
      id={`${idPrefix}-cinta`}
      data-order={order.join(",")}
      style={{ ["--n" as string]: n } as CSSProperties}
    >
      <legend className="visually-hidden">{ui("ui.race.full.strip")}</legend>
      <div ref={box} className={s.stripIn}>
        {[1, 2, 3].map((band) => (
          <i key={band} className={s.level} style={{ bottom: 17 + size.step * band }} />
        ))}
        {!waiting && (
          <div className={s.places} aria-hidden="true">
            {[...order].reverse().map((lane, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a place never moves
                key={i}
                className={cx(lane === focus && s.hers, lane === player && s.mine)}
              >
                {lane === focus ? ui("ui.race.place", { place: n - i }) : n - i}
              </span>
            ))}
          </div>
        )}
        {model.tracks.map(({ lane, band }) => {
          const P = POS_COLOR[log.entries[lane]?.position ?? "pack"];
          const name = names[lane] ?? "";
          return (
            <button
              key={lane}
              type="button"
              data-lane={lane}
              className={cx(s.spot, lane === focus && s.spotHers)}
              aria-pressed={lane === focus}
              aria-label={
                waiting
                  ? ui("ui.race.full.follow.before", { name, position: positionName(lane) })
                  : ui("ui.race.full.follow", {
                      name,
                      place: order.indexOf(lane) + 1,
                      height: heightText(rowOf(band, row)),
                    })
              }
              id={`${idPrefix}-seguir-c${lane + 1}`}
              onClick={() => onFollow(lane)}
            >
              <i className={s.stem} data-part="stem" style={{ height: size.step * 3 + 4 }} />
              <span
                className={s.face}
                data-part="face"
                style={{
                  width: size.face,
                  height: size.face,
                  marginLeft: -size.face / 2,
                  marginBottom: -2 * size.unit,
                }}
              >
                {face(lane, size.face)}
              </span>
              {waiting && (
                <span className={cx(s.shape, lane === focus && s.hers, lane === player && s.mine)}>
                  <span style={{ color: lane === focus ? "inherit" : P.c }}>{P.glyph}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
