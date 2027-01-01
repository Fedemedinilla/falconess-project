import { type FlightModel, type FlightTrack, fpvVisor, speedAt } from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import { Fragment, type ReactNode } from "react";
import { kmh } from "../../text/shown";
import { ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import f from "./FlightReplay.module.css";
import { HP_LOW_PCT } from "./readings";
import { POS_COLOR } from "./stage";
import { bandName } from "./words";

/** Pieces of the race's page that every view of a flight log shows. */

/** `<b>` of an es.json caption as bold, the rest as text (no HTML from strings). */
export function rich(text: string): ReactNode {
  return text.split(/(<b>.*?<\/b>)/g).map((part, k) =>
    part.startsWith("<b>") ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string
      <b key={k}>{part.slice(3, -4)}</b>
    ) : (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string
      <Fragment key={k}>{part}</Fragment>
    ),
  );
}

/** Her visor in first person: speed, band, and her body and kick, small (log numbers only). */
export function Visor({
  model,
  t,
  row,
  idPrefix,
}: {
  model: FlightModel;
  t: FlightTrack;
  row: number;
  idPrefix: string;
}) {
  const v = fpvVisor(model, t.lane, row);
  return (
    <div
      className={f.visor}
      id={`${idPrefix}-visor`}
      aria-hidden="true"
      data-band={v.band}
      data-phase={v.phase}
    >
      <div className={f.vSpeed}>
        <b>{kmh(speedAt(t, row))}</b>
        <small className={f.vUnit}>{ui("ui.flight.hud.kmh")}</small>
        <span>{v.jump ? ui("ui.flight.hud.alt.jump") : bandName(v.band)}</span>
      </div>
      <div className={f.vBars}>
        <span>{ui("ui.flight.hud.hp")}</span>
        <div className={f.bar}>
          <i className={cx(v.hpPct < HP_LOW_PCT && f.low)} style={{ width: `${v.hpPct}%` }} />
        </div>
        <span>{ui("ui.flight.hud.kick")}</span>
        <div className={f.bar}>
          <i style={{ width: `${v.kickPct ?? 0}%` }} />
        </div>
      </div>
    </div>
  );
}

/** The track's profile with the field's flight plans (hers bold), for the pre-race card. */
export function Profile({
  log,
  model,
  focus,
}: {
  log: RaceLog;
  model: FlightModel;
  focus: number;
}) {
  const len = model.lengthMm;
  const w = 320;
  const hgt = 86;
  const gy = 62;
  const xAt = (mm: number) => 4 + ((w - 8) * mm) / len;
  const fin = xAt(model.finalStartMm);
  const planPath = (lane: number, mine: boolean) =>
    (log.derived[lane]?.flightPlan ?? []).map((p) => {
      const a = xAt(p.aMm);
      const b = xAt(p.bMm);
      const yb = gy - p.band * 14;
      return (
        <path
          key={`${lane}-${p.aMm}`}
          d={`M${a} ${gy} L${a + (mine ? 6 : 4)} ${yb} L${b - 4} ${yb} L${b} ${gy}`}
          fill="none"
          stroke={POS_COLOR[log.entries[lane]?.position ?? "pack"].c}
          strokeOpacity={mine ? 1 : 0.38}
          strokeWidth={mine ? 3 : 1.2}
          strokeLinejoin="round"
        />
      );
    });
  return (
    <svg
      className={f.profile}
      viewBox={`0 0 ${w} ${hgt}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={ui("ui.flight.pre.profile")}
    >
      {log.geometry.segments.map((sg) => (
        <rect
          key={sg.startMm}
          x={xAt(sg.startMm)}
          y={gy}
          width={Math.max(1, xAt(sg.endMm) - xAt(sg.startMm))}
          height={9}
          style={{ fill: `var(--seg-${sg.type})` }}
        />
      ))}
      <line x1={fin} y1={10} x2={fin} y2={gy + 9} stroke="#ffc83d" strokeDasharray="3 3" />
      {model.tracks.filter((t) => t.lane !== focus).map((t) => planPath(t.lane, false))}
      {planPath(focus, true)}
    </svg>
  );
}
