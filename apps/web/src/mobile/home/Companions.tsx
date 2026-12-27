import type { SimContext } from "@falconess/sim";
import type { CSSProperties } from "react";
import { seasonCalendar } from "../../content/load";
import { hangarMakers } from "../../screens/model/new-season";
import { gameText, ui } from "../../text/ui";
import { crewInitials } from "../model";
import p from "./Pick.module.css";

/** The companions of a season (ADR-0047). */
export const COMPANIONS = 2;

/**
 * The step after her sheet (ADR-0049, owner 2026-12-27): two companions among the crews of her
 * hangar. Nothing comes chosen, so the player picks; the pair the calendar recommends her carries a
 * mark, and each crew says what it trains. `chosen` keeps the hangar's order, the one the sim asks for.
 */
export function Companions({
  ctx,
  falconessId,
  hangar,
  chosen,
  onChange,
}: {
  ctx: SimContext;
  falconessId: string;
  hangar: readonly string[];
  chosen: readonly string[];
  onChange: (next: readonly string[]) => void;
}) {
  const S = ctx.ruleset.season;
  const makers = hangarMakers(ctx.content, hangar);
  const advised = seasonCalendar(ctx.ruleset.version)?.companions?.[falconessId] ?? [];
  const full = chosen.length >= COMPANIONS;
  const toggle = (id: string) => {
    const next = chosen.includes(id) ? chosen.filter((m) => m !== id) : [...chosen, id];
    if (next.length <= COMPANIONS) onChange(makers.filter((m) => next.includes(m)));
  };
  return (
    <fieldset className={p.mates} id="m-companeras" aria-label={ui("ui.m.mates.title")}>
      <p className={p.matesNote}>
        {ui("ui.m.mates.note", {
          sync: (S.companions?.syncPm ?? 0) / 10,
          base: (S.companions?.basePm ?? 0) / 10,
        })}
      </p>
      {makers.map((id) => {
        const m = ctx.content.getManufacturer(id);
        const on = chosen.includes(id);
        return (
          <button
            key={id}
            type="button"
            className={p.mate}
            data-crew={id}
            data-advised={advised.includes(id) || undefined}
            aria-pressed={on}
            disabled={full && !on}
            onClick={() => toggle(id)}
          >
            <span
              className={p.mateFace}
              style={{ "--bc": m.palette.primary } as CSSProperties}
              aria-hidden="true"
            >
              {crewInitials(gameText(m.textKey))}
            </span>
            <span className={p.mateText}>
              <b>{gameText(m.crew.textKey)}</b>
              <span>
                {ui("ui.m.crews.trains", {
                  stats: m.crew.stats
                    .map((st) => gameText(`stat.${st}`))
                    .join(ui("ui.m.crews.and")),
                })}
              </span>
              {advised.includes(id) && (
                <span className={p.mateAdvised}>{ui("ui.m.mates.advised")}</span>
              )}
            </span>
            <span className={p.mateMark} aria-hidden="true">
              {on ? "✓" : ""}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
