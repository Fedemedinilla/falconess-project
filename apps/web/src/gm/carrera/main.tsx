/**
 * The entry of the private page (`vite build --mode arte`): the full-screen race alone, with the
 * runners' art, which the site only brings behind its trial (ADR-0057 §6), and the frame meter for it.
 */
import "../../styles/tokens.css";
import "../../styles/global.css";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { CrashBoundary } from "../../app/CrashBoundary";
import { restoreTheme } from "../../app/theme";
import { lang } from "../../text/lang";
import { Meter } from "../fps/Meter";
import meter from "../fps/Meter.module.css";
import TEXT from "../fps/text.json";
import { RacePage } from "./Page";

/** Two pages in one: whoever is given it as a single file cannot write an address. */
function PrivatePage() {
  const [measures, setMeasures] = useState(() => window.location.hash === "#medir");
  if (measures) return <Meter onBack={() => setMeasures(false)} />;
  return (
    <div className={meter.private}>
      <RacePage />
      <button
        type="button"
        id="ir-a-medir"
        className={meter.toMeter}
        onClick={() => setMeasures(true)}
      >
        {TEXT[lang()].toMeter}
      </button>
    </div>
  );
}

document.documentElement.lang = lang();
restoreTheme();
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <CrashBoundary>
        <PrivatePage />
      </CrashBoundary>
    </StrictMode>,
  );
