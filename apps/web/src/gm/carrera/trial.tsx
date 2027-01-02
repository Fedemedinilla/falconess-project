/**
 * The trial of the new race in the demo (`?prueba=carrera`, owner 2026-12-31; ADR-0057, «El botón de
 * prueba»): the Demo's two races with the art that is still provisional, behind a button of the title
 * screen that says it is a test. It is a page of its own: the game does not start under it, and the
 * art comes down only with it (`src/main.tsx`). The races of the season keep the view of always.
 */
import { createRoot } from "react-dom/client";
import { CrashBoundary } from "../../app/CrashBoundary";
import { ui } from "../../text/ui";
import { RacePage } from "./Page";
import s from "./trial.module.css";

export function openTrial(root: HTMLElement): void {
  root.replaceChildren();
  createRoot(root).render(
    <div className={s.trial}>
      <div className={s.strip} id="prueba-carrera">
        <span>{ui("ui.trial.race.note")}</span>
        <a href="./" id="prueba-volver">
          {ui("ui.trial.race.back")}
        </a>
      </div>
      {/* inside the strip's page: if the race breaks, the way back to the game stays */}
      <CrashBoundary>
        <RacePage />
      </CrashBoundary>
    </div>,
  );
}
