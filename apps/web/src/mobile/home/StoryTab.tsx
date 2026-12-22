import type { StoryScene } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import { useMemo, useState } from "react";
import { allScenes } from "../../content/story";
import { readAccount } from "../../game/account";
import { useGame } from "../../game/useGame";
import { gameText, ui } from "../../text/ui";
import { useReducedMotion } from "../../ui/useMedia";
import { type ExportItem, ExportSheet, entryItem, HistorySheet } from "../Export";
import { introTempo, introTiming } from "../flow/scenes";
import type { Layer } from "../flow/types";
import { Glyph } from "../Glyph";
import { LayerHost } from "../LayerHost";
import { LAUNCH_ROSTER } from "../roster";
import { StoryListSheet } from "../StoryListSheet";
import { StoryOverlay } from "../StoryOverlay";
import { Portrait } from "./Home";
import h from "./Home.module.css";
import st from "./Story.module.css";
import { chapterScenes } from "./storyMode";

/**
 * «Historia» (owner 2026-12-03): the seasons played, each one exportable, and «Modo Historia»
 * (etapa 3, paso 8b; owner 2026-12-21): a chapter for each Falconess she owns, with every scene of
 * her season, seen or not, to watch whole; the ones not hers yet say they come with the gacha.
 */
export function StoryTab({ ctx }: { ctx: SimContext }) {
  const { game } = useGame();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState<ExportItem>();
  const [chapter, setChapter] = useState<string>();
  // the scene playing, and how many played (a scene watched twice is a new layer)
  const [playing, setPlaying] = useState<{ readonly scene: StoryScene; readonly n: number }>();
  const [watched, setWatched] = useState(0);
  const owned = readAccount().owned;
  const roster = [...LAUNCH_ROSTER].flatMap((id) => ctx.content.falconess.get(id) ?? []);
  const chapters = new Map(roster.map((f) => [f.id, chapterScenes(allScenes(), f)]));
  const top = useMemo<Layer | undefined>(
    () =>
      playing && {
        kind: "scene",
        key: `capitulo/${playing.scene.id}/${playing.n}`,
        scene: playing.scene,
        digest: undefined,
        replay: true,
      },
    [playing],
  );
  const colorsOf = (id: string) => {
    const f = ctx.content.falconess.get(id);
    return f
      ? ctx.content.getManufacturer(f.sponsor).palette
      : { primary: "#4a5a6a", secondary: "#1f2a38" };
  };
  return (
    <LayerHost
      top={top}
      reduced={reduced}
      render={(l) => {
        // only a scene comes in here
        if (l.kind !== "scene") return <div hidden />;
        const c = colorsOf(l.scene.falconess);
        return (
          <StoryOverlay
            scene={l.scene}
            primary={c.primary}
            secondary={c.secondary}
            timing={introTiming(introTempo(undefined, reduced))}
            onFinish={() => setPlaying(undefined)}
          />
        );
      }}
      under={
        <div className={h.page} id="m-historia-pestana">
          <div className={h.plate}>
            <h1 className={h.title}>{ui("ui.m.tab.story")}</h1>
          </div>
          <button
            type="button"
            className={h.row}
            id="m-historia-temporadas"
            onClick={() => setOpen(true)}
          >
            <Glyph name="trophy" size={22} />
            <span>{ui("ui.m.story.tab.seasons")}</span>
            <Glyph name="right" size={18} />
          </button>
          <h2 className={st.head}>{ui("ui.m.story.mode")}</h2>
          <ul className={st.list} id="m-modo-historia">
            {roster.map((f) => {
              const mine = (owned[f.id] ?? 0) > 0;
              const scenes = chapters.get(f.id) ?? [];
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    className={st.chapter}
                    id={`m-capitulo-de-${f.id}`}
                    data-chapter={f.id}
                    disabled={!mine || scenes.length === 0}
                    onClick={() => setChapter(f.id)}
                  >
                    <Portrait ctx={ctx} falconessId={f.id} />
                    <span className={st.text}>
                      {gameText(f.textKey)}
                      <span className={st.line}>
                        {!mine
                          ? ui("ui.m.pick.locked")
                          : scenes.length === 0
                            ? ui("ui.m.story.mode.soon")
                            : ui("ui.m.story.mode.scenes", { n: scenes.length })}
                      </span>
                    </span>
                    {mine && scenes.length > 0 && <Glyph name="right" size={18} />}
                  </button>
                </li>
              );
            })}
          </ul>
          <HistorySheet
            open={open}
            entries={open ? game.history() : []}
            onExport={(e) => {
              setOpen(false);
              setExporting(entryItem(e));
            }}
            onClose={() => setOpen(false)}
          />
          <ExportSheet item={exporting} onClose={() => setExporting(undefined)} />
          <StoryListSheet
            open={chapter !== undefined}
            scenes={chapter ? (chapters.get(chapter) ?? []) : []}
            onWatch={(scene) => {
              setChapter(undefined);
              setPlaying({ scene, n: watched + 1 });
              setWatched((w) => w + 1);
            }}
            onClose={() => setChapter(undefined)}
          />
        </div>
      }
    />
  );
}
