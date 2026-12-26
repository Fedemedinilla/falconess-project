/**
 * The entry of the game-master build (`vite.config.ts` puts it in place of `src/main.tsx`): the
 * creator of Falconess at `#creador`, the game anywhere else. The players' build never reads this
 * folder, so nothing here can change a byte of it (`scripts/player-build.test.ts`).
 */
import "../../styles/tokens.css";
import "../../styles/global.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CrashBoundary } from "../../app/CrashBoundary";
import { restoreTheme } from "../../app/theme";
import { lang } from "../../text/lang";
import { Creator } from "./Creator";

const CREATOR_HASH = "#creador";
const atCreator = () => window.location.hash === CREATOR_HASH;
const started = atCreator();

// the game and the tool are two pages: going from one to the other starts it afresh
window.addEventListener("hashchange", () => {
  if (atCreator() !== started) window.location.reload();
});

if (started) {
  document.documentElement.lang = lang();
  restoreTheme();
  const root = document.getElementById("root");
  if (root)
    createRoot(root).render(
      <StrictMode>
        <CrashBoundary>
          <Creator />
        </CrashBoundary>
      </StrictMode>,
    );
} else void import("../../main");
