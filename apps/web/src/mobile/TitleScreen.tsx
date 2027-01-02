import { useState } from "react";
import { ui } from "../text/ui";
import { cx } from "../ui/cx";
import { FalconEmblem } from "./Emblem";
import { unlockMusic } from "./music";
import { playSound } from "./sfx";
import s from "./TitleScreen.module.css";

/** The site build carries the story-mode demo in historia/; the single-page Artifact does not. */
const STORY_DEMO = import.meta.env.MODE !== "artifact";

/** The trial of the new race is in the site's build only: the other pages do not bring its art. */
const RACE_TRIAL = import.meta.env.MODE === "production" || import.meta.env.MODE === "development";

/** How long the title takes to clear after the tap. */
const LEAVE_MS = 450;

/**
 * The title screen (owner 2026-11-12, like Umamusume's): a sky that slowly changes color, the
 * game's name and «Tocá para empezar» breathing in and out. A tap anywhere starts; that first tap
 * is also the gesture the browser needs before it plays sound or music.
 */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const start = () => {
    if (leaving) return;
    setLeaving(true);
    playSound("confirm");
    // the tap is the gesture the browser waits for: the title theme starts (or keeps going)
    unlockMusic();
    setTimeout(onStart, LEAVE_MS);
  };
  return (
    <>
      <button
        type="button"
        className={s.title}
        data-leaving={leaving || undefined}
        id="m-titulo"
        aria-label={ui("ui.m.title.tap")}
        onClick={start}
      >
        <span className={s.sky} aria-hidden="true" />
        <span className={s.glow} aria-hidden="true" />
        <span className={s.logo} aria-hidden="true">
          <FalconEmblem className={s.emblem} />
          <span className={s.name}>
            <span className={s.outline}>FALCONESS</span>
            <span className={s.word}>FALCONESS</span>
          </span>
        </span>
        <span className={s.tap}>{ui("ui.m.title.tap")}</span>
      </button>
      {/* the story-mode demo (owner 2026-11-22) lives beside the game on the site, not in the single page */}
      {STORY_DEMO && !leaving && (
        <a className={s.story} id="m-titulo-historia" href="historia/">
          {ui("ui.m.title.story")}
        </a>
      )}
      {/* a test, and it says so: the season's races keep the view of always (ADR-0057) */}
      {RACE_TRIAL && !leaving && (
        <a className={cx(s.story, s.trial)} id="m-titulo-prueba" href="?prueba=carrera">
          {ui("ui.m.title.trial")}
        </a>
      )}
    </>
  );
}
