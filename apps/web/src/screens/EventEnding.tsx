import type { EventOption } from "@falconess/schema";
import type { Step } from "../game/controller";
import { eventGain } from "../mobile/flow/beats";
import { formatSigned } from "../text/format";
import { gameText, ui } from "../text/ui";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { statIcon } from "../ui/icons";
import { isRepeatTap } from "../ui/tap";
import s from "./EventDialog.module.css";

/**
 * How the option just chosen ends (ADR-0051), in the event's own frame, with the stats and the
 * vigor it moved; the mood and the bonds show right after, as any week's effects. Any way out of
 * the dialog reads it.
 */
export function EventEnding({
  step,
  option,
  onDone,
}: {
  /** The step that answered the event. */
  step: Step;
  option: EventOption;
  onDone: () => void;
}) {
  const { stats, vigor } = eventGain(step);
  return (
    <Dialog
      open
      onClose={onDone}
      title={gameText(option.textKey)}
      icon="event"
      id="evento-cierre"
      size="lg"
      // the key or the tap that chose the option must not close its ending unread
      focusTitle
      footer={
        <Button
          id="evento-cierre-continuar"
          variant="primary"
          onClick={(e) => {
            if (!isRepeatTap(e)) onDone();
          }}
        >
          {ui("ui.m.continue")}
        </Button>
      }
    >
      {option.resultKey !== undefined && (
        <p className={s.text} id="evento-cierre-texto">
          {gameText(option.resultKey)}
        </p>
      )}
      {(stats.length > 0 || vigor !== 0) && (
        <p className={s.effects} id="evento-cierre-efectos">
          {stats.map(({ stat, delta }) => (
            <span key={stat} className={s.effect}>
              <Icon name={statIcon(stat)} />
              {ui("ui.fx.stat", { stat: gameText(`stat.${stat}`), delta: formatSigned(delta) })}
            </span>
          ))}
          {vigor !== 0 && (
            <span className={s.effect}>
              <Icon name="vigor" />
              {ui("ui.fx.vigor", { delta: formatSigned(vigor) })}
            </span>
          )}
        </p>
      )}
    </Dialog>
  );
}
