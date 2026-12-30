import type { OptionalOffer, Position, SeasonState } from "@falconess/schema";
import {
  optionalOffers,
  optionalRaceCost,
  optionalRacesOf,
  optionalStatGain,
  raceStreak,
  type SimContext,
} from "@falconess/sim";
import { offerForecast } from "../screens/model/forecast";
import { raceDistance } from "../screens/model/position";
import { Letter } from "../screens/shared/Letter";
import { PositionPicker } from "../screens/shared/PositionPicker";
import { gameText, ui } from "../text/ui";
import { cx } from "../ui/cx";
import { isRepeatTap } from "../ui/tap";
import { DifficultyTag, ForecastRow } from "./Forecast";
import { Glyph } from "./Glyph";
import s from "./Mobile.module.css";
import { TrackStrip } from "./TrackCard";
import { trackCard } from "./track";

/**
 * ADR-0045: the week's three optional races, each with its track, her distance letter, how hard it
 * is to win and the best it can pay; a tap opens its card, where she picks a position and runs.
 * Racing is the week's action, so what it costs is said here, before she chooses. The offer's
 * stars are not shown (owner 2026-12-30): they grade the rivals, and she wins the one-star races
 * the least, because they are at her worst distance.
 */
export function OffersScreen({
  ctx,
  state,
  offer,
  wings,
  position,
  onPick,
  onPosition,
  onRun,
  onBack,
}: {
  ctx: SimContext;
  state: SeasonState;
  /** The race picked, or none: the list. */
  offer: OptionalOffer | undefined;
  /** The position of the wings she wears, preselected. */
  wings: Position;
  position: Position | undefined;
  onPick: (courseId: string | undefined) => void;
  onPosition: (position: Position) => void;
  onRun: () => void;
  onBack: () => void;
}) {
  const K = optionalRacesOf(ctx, state);
  if (!K) return null;
  const cost = optionalRaceCost(K, state);
  const streak = raceStreak(state);
  // ADR-0053: what else a race can give, in a season with the rivals' techniques
  const rival = state.rivalHints === true ? K.rivalHint : undefined;
  const offers = offer ? [offer] : optionalOffers(ctx, state);
  const card = (o: OptionalOffer) => {
    const view = trackCard(ctx, o.courseId);
    const d = raceDistance(ctx, state, o.courseId);
    const forecast = offerForecast(ctx, state, o, position ?? wings);
    return (
      <>
        <span className={s.offHead}>
          <b className={s.offName}>{gameText(view.nameKey)}</b>
          {!offer && forecast && <DifficultyTag difficulty={forecast.difficulty} />}
        </span>
        <TrackStrip view={view} />
        <span className={s.offRow}>
          {d && (
            <span className={s.offDist} data-distance={d.distance}>
              {ui(`ui.flight.distance.${d.distance}`)} <Letter letter={d.letter} />
            </span>
          )}
          <span className={s.offPrize}>
            {ui("ui.m.offers.prize", {
              points: K.pointsByStars[o.stars - 1] ?? 0,
              gain: optionalStatGain(K, state),
            })}
          </span>
        </span>
        {offer && forecast && <ForecastRow forecast={forecast} place={1} />}
      </>
    );
  };
  return (
    <div className={s.screen}>
      <div className={s.body} id="m-carreras">
        <div className={cx(s.panel, s.raceCard)}>
          <p className={s.cap}>
            <Glyph name="trophy" size={16} />
            {ui("ui.m.offers.eyebrow", { turn: state.turn })}
          </p>
          <h1 className={s.title} data-toast-avoid>
            {ui(offer ? "ui.m.offers.position" : "ui.m.offers.title")}
          </h1>
          <p className={s.sub}>{ui("ui.m.offers.sub", { n: cost.fatigue })}</p>
          {rival && (
            <p className={s.sub} id="m-carreras-pista">
              {ui("ui.m.offers.rival", { n: rival.places })}
            </p>
          )}
          {cost.moodPm > 0 && (
            <p className={s.mirrorNote} id="m-carreras-seguidas" data-streak={streak}>
              <Glyph name="warn" size={16} />
              {ui(cost.moodPm >= 1000 ? "ui.m.offers.streak.sure" : "ui.m.offers.streak.maybe", {
                n: streak,
              })}
            </p>
          )}
        </div>
        {offer ? (
          <>
            <div className={cx(s.offer, s.offerOn)} id="m-carrera-elegida">
              {card(offer)}
            </div>
            <PositionPicker
              id="m-posicion"
              className={s.picker}
              letters={state.positionAptitude}
              wings={wings}
              value={position ?? wings}
              onChange={onPosition}
              hint={ui("ui.m.offers.hint")}
            />
          </>
        ) : (
          offers.map((o) => (
            <button
              key={o.courseId}
              type="button"
              className={s.offer}
              id={`m-carrera-${o.courseId}`}
              data-offer={o.courseId}
              onClick={(e) => {
                if (isRepeatTap(e)) return;
                onPick(o.courseId);
              }}
            >
              {card(o)}
            </button>
          ))
        )}
      </div>
      <div className={s.foot} data-toast-anchor>
        <button
          type="button"
          className={cx(s.btn, s.back)}
          id="m-volver"
          onClick={() => (offer ? onPick(undefined) : onBack())}
        >
          <Glyph name="back" size={20} weight={2.4} />
          <span>{ui("ui.m.back")}</span>
        </button>
        {offer && (
          <button
            type="button"
            className={cx(s.btn, s.btnMain)}
            id="m-correr"
            onClick={(e) => {
              if (isRepeatTap(e)) return;
              onRun();
            }}
          >
            {ui("ui.m.race.run")}
          </button>
        )}
      </div>
    </div>
  );
}
