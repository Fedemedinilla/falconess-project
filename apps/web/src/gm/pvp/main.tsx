/**
 * The entry of the game-master build (`vite.config.ts` puts it in place of `src/main.tsx`): the
 * creator of Falconess at `#creador`, their race table at `#mesa`, the frame meter at `#medir`, the
 * full-screen race at `#carrera`, the game anywhere else. The players' builds never read this
 * folder nor `gm/fps/`; the site's one does read `gm/carrera/`, for its trial, and what the game
 * starts with carries nothing of it (`scripts/player-build.test.ts`).
 */
import "../../styles/tokens.css";
import "../../styles/global.css";
import { type ComponentType, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CrashBoundary } from "../../app/CrashBoundary";
import { restoreTheme } from "../../app/theme";
import { lang } from "../../text/lang";
import { RacePage } from "../carrera/Page";
import { Meter } from "../fps/Meter";
import { Creator } from "./Creator";
import { RaceTable } from "./Table";

const PAGES = new Map<string, ComponentType>([
  ["#creador", Creator],
  ["#mesa", RaceTable],
  ["#medir", Meter],
  ["#carrera", RacePage],
]);
const pageAt = () => PAGES.get(window.location.hash);
const Page = pageAt();

// each one is a page of its own, and so is the game: going from one to another starts it afresh
window.addEventListener("hashchange", () => {
  if (pageAt() !== Page) window.location.reload();
});

if (Page !== undefined) {
  document.documentElement.lang = lang();
  restoreTheme();
  const root = document.getElementById("root");
  if (root)
    createRoot(root).render(
      <StrictMode>
        <CrashBoundary>
          <Page />
        </CrashBoundary>
      </StrictMode>,
    );
} else void import("../../main");
