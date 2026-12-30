import { STAT_NAMES } from "@falconess/schema";
import { useState } from "react";
import type { Difficulty, Forecast, ForecastMark } from "../screens/model/forecast";
import { Letter } from "../screens/shared/Letter";
import { gameText, ui } from "../text/ui";
import { cx } from "../ui/cx";
import { useModalDialog } from "../ui/useModalDialog";
import f from "./Forecast.module.css";
import { Glyph } from "./Glyph";
import s from "./Mobile.module.css";

const BARS: Readonly<Record<Difficulty, number>> = { easy: 1, even: 2, hard: 3, "very-hard": 4 };
const SIGN: Readonly<Record<ForecastMark, string>> = { good: "O", tight: "−", short: "X" };

/** «Difícil», with one to four bars: how hard it is to reach what she runs for. */
export function DifficultyTag({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className={f.tag} data-difficulty={difficulty}>
      <span className={f.bars} aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <i key={n} className={n <= BARS[difficulty] ? f.on : undefined} />
        ))}
      </span>
      {ui(`ui.m.forecast.${difficulty}`)}
    </span>
  );
}

function Mark({ mark }: { mark: ForecastMark }) {
  return (
    <span className={f.mark} data-mark={mark}>
      <span aria-hidden="true">{SIGN[mark]}</span>
      <span className="visually-hidden">{ui(`ui.m.forecast.mark.${mark}`)}</span>
    </span>
  );
}

/** The race's difficulty and the button that opens its forecast (owner 2026-12-30). */
export function ForecastRow({ forecast, place }: { forecast: Forecast; place: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={f.row}>
        <DifficultyTag difficulty={forecast.difficulty} />
        <button
          type="button"
          className={f.open}
          id="m-pronostico"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <Glyph name="eye" size={18} weight={2.2} />
          {ui("ui.m.forecast.open")}
        </button>
      </div>
      <ForecastSheet forecast={forecast} place={place} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Her five stats and her distance against what the race asks, and where she usually ends. */
function ForecastSheet({
  forecast,
  place,
  open,
  onClose,
}: {
  forecast: Forecast;
  place: number;
  open: boolean;
  onClose: () => void;
}) {
  const { ref, mounted } = useModalDialog(open, onClose);
  if (!mounted) return null;
  const { distance, usualPlace } = forecast;
  return (
    <dialog
      ref={ref}
      className={s.sheet}
      id="m-pronostico-dialogo"
      aria-labelledby="m-pronostico-titulo"
    >
      <div className={s.dl}>
        <h2 className={s.dlTitle} id="m-pronostico-titulo" tabIndex={-1}>
          {ui("ui.m.forecast.open")}
        </h2>
        <dl className={f.stats} id="m-pronostico-stats">
          {STAT_NAMES.map((stat) => (
            <div key={stat} data-stat={stat}>
              <dt>
                <abbr title={gameText(`stat.${stat}`)}>{ui(`ui.stat.abbr.${stat}`)}</abbr>
              </dt>
              <dd>
                <Mark mark={forecast.stats[stat]} />
              </dd>
            </div>
          ))}
        </dl>
        <p className={f.distance} id="m-pronostico-distancia">
          <span>{ui("ui.m.forecast.distance")}</span>
          <b>{ui(`ui.flight.distance.${distance.name}`)}</b>
          <Letter letter={distance.letter} />
          <Mark mark={distance.mark} />
        </p>
        <p className={f.legend}>{ui("ui.m.forecast.legend")}</p>
        <div className={f.verdict}>
          <span>{ui(place === 1 ? "ui.m.forecast.win" : "ui.m.forecast.goal", { place })}</span>
          <DifficultyTag difficulty={forecast.difficulty} />
        </div>
        <p className={f.usual} id="m-pronostico-puesto" data-place={usualPlace}>
          {usualPlace === 1
            ? ui("ui.m.forecast.usual.win")
            : usualPlace >= 8
              ? ui("ui.m.forecast.usual.last")
              : ui("ui.m.forecast.usual", { n: usualPlace })}
        </p>
        <p className={f.note}>{ui("ui.m.forecast.note")}</p>
        <button
          type="button"
          className={cx(s.btn, s.btnDark)}
          id="m-pronostico-cerrar"
          onClick={onClose}
        >
          {ui("ui.m.close")}
        </button>
      </div>
    </dialog>
  );
}
