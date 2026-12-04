import { useState } from "react";
import { useGame } from "../../game/useGame";
import { ui } from "../../text/ui";
import { type ExportItem, ExportSheet, entryItem, HistorySheet } from "../Export";
import { Glyph } from "../Glyph";
import h from "./Home.module.css";

/**
 * «Historia» (owner 2026-12-03): the seasons played, each one exportable. The story modes of the
 * SSR come here when the gacha gives them (ADR-0022 §7).
 */
export function StoryTab() {
  const { game } = useGame();
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState<ExportItem>();
  return (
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
    </div>
  );
}
