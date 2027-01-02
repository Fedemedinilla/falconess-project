/**
 * The entry of the private page (`vite build --mode arte`): the full-screen race alone, with the
 * runners' art that no published page may carry yet (ADR-0057 §6).
 */
import "../../styles/tokens.css";
import "../../styles/global.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CrashBoundary } from "../../app/CrashBoundary";
import { restoreTheme } from "../../app/theme";
import { lang } from "../../text/lang";
import { RacePage } from "./Page";

document.documentElement.lang = lang();
restoreTheme();
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <CrashBoundary>
        <RacePage />
      </CrashBoundary>
    </StrictMode>,
  );
