import "./styles/tokens.css";
import "./styles/global.css";
import { StrictMode, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { CrashBoundary } from "./app/CrashBoundary";
import { restoreTheme } from "./app/theme";
import { seasonContent } from "./content/load";
import { GameController } from "./game/controller";
import { browserStore } from "./game/storage";
import { artUrls } from "./mobile/art";
import { WeekStore } from "./mobile/flow/decidedWeek";
import { InspirationStore, savedRun } from "./mobile/flow/inspirations";
import { preloadImages } from "./mobile/preload";
import { FlowStoresContext } from "./mobile/useFlow";
import { lang, onLangChange } from "./text/lang";
import { ui } from "./text/ui";

/**
 * Content, controller and the phone game's stores are built inside the boundary (broken content
 * shows the crash screen), once, on the browser's storage: they outlive the language's remount.
 * The inheritance cards' store marks, on its first load, the cards an earlier build already showed
 * of the saved run; the week's store keeps a race week's record across reloads (D5).
 */
function Boot() {
  const [{ controller, stores }] = useState(() => {
    const store = browserStore();
    return {
      controller: new GameController(seasonContent, store),
      stores: {
        cards: new InspirationStore(store, () => savedRun(seasonContent, store)),
        weeks: new WeekStore(store),
      },
    };
  });
  // a new language re-renders every screen in it (the run in play is the same controller)
  const l = useSyncExternalStore(onLangChange, lang);
  return (
    <FlowStoresContext value={stores}>
      <App key={l} controller={controller} />
    </FlowStoresContext>
  );
}

// the published page is wrapped in the host's document: set the language here
document.documentElement.lang = lang();
restoreTheme();

/** The trial of the new race (`gm/carrera/trial.tsx`): in the site's build, and nowhere else. */
const TRIAL =
  (import.meta.env.MODE === "production" || import.meta.env.MODE === "development") &&
  new URLSearchParams(window.location.search).get("prueba") === "carrera";

const root = document.getElementById("root");
if (root && TRIAL) {
  // its art comes down now, 1 MB of it: say so, and go back to the game if it cannot
  root.textContent = ui("ui.race.full.preparing");
  import("./gm/carrera/trial").then(
    ({ openTrial }) => openTrial(root),
    () => window.location.replace("./"),
  );
} else if (root) {
  createRoot(root).render(
    <StrictMode>
      <CrashBoundary>
        <Boot />
      </CrashBoundary>
    </StrictMode>,
  );
  // the art is fetched and decoded while the title screen waits for its tap (`preload.ts`)
  preloadImages(artUrls());
}
