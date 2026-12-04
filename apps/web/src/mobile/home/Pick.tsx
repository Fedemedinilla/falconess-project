import type { Falconess } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { rawText } from "../../content/load";
import { gameText, ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import { isRepeatTap } from "../../ui/tap";
import { useReducedMotion } from "../../ui/useMedia";
import { runnerArt } from "../art";
import { Glyph } from "../Glyph";
import { MOTION } from "../motion";
import h from "./Home.module.css";
import p from "./Pick.module.css";
import { themeFor } from "./theme";

/** Step 1 and 2 of the start (owner 2026-12-04): the triptych, and the sheet it opens into. */
export type PickStage = "pick" | "sheet";

const POSITIONS = ["lead", "pack", "stalk", "closer"] as const;
const DISTANCES = ["sprint", "mile", "medium", "long"] as const;
const STATS = ["agility", "stamina", "technique", "courage", "intelligence"] as const;
/** The base stats' bar is full at this value (the roster's highest is 115). */
const STAT_FULL = 150;

/**
 * The start's first two steps in one place (owner 2026-12-04): the Falconess in tall slices side by
 * side, the open one wide and in color, and «Ver a …» opens her sheet out of that same slice. The
 * slices do not change screen: the open one narrows into the sheet's art, the others fold away,
 * and the heading's plate leaves to the left while her name comes in from the right. Only the
 * inheritance (step 3) is a screen of its own. `dir` is the last change, so the plates animate only
 * when the stage changes (on mount they sit still).
 */
export function PickSteps({
  ctx,
  roster,
  picked,
  stage,
  dir,
  steps,
  onPick,
  onSee,
  onBack,
  top,
  more,
  sheetFoot,
}: {
  ctx: SimContext;
  roster: readonly Falconess[];
  picked: string;
  stage: PickStage;
  dir: "in" | "out" | undefined;
  /** How many steps the start has: 3 with boxes to choose from, 2 without. */
  steps: number;
  /** A slice tapped; `repeat` is a double tap's second click (`isRepeatTap`). */
  onPick: (id: string, repeat: boolean) => void;
  onSee: () => void;
  onBack: () => void;
  /** Over the slices in step 1: «Continuar» a saved season. */
  top?: ReactNode;
  /**
   * Step 1's menu (seasons, language, tests), on her name's bar: the heading keeps no control, so a
   * notice can sit on it.
   */
  more?: ReactNode;
  /** The sheet's foot: the difficulty and «Empezar temporada». */
  sheetFoot: ReactNode;
}) {
  const content = ctx.content;
  const f = content.getFalconess(picked);
  const team = content.getManufacturer(f.sponsor);
  const name = gameText(f.textKey);
  const sheet = stage === "sheet";
  const sheetTitle = useRef<HTMLHeadingElement>(null);
  const pickTitle = useRef<HTMLHeadingElement>(null);
  const tri = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const topRow = useRef<HTMLDivElement>(null);
  const stageBox = useRef<HTMLDivElement>(null);
  // the art's size: the stage's height with «Continuar»'s row, which stays the same while the row
  // folds into the sheet (one grows as the other shrinks), so her art moves with the slice and
  // never zooms
  const hasTop = Boolean(top);
  useLayoutEffect(() => {
    const el = root.current;
    const stageEl = stageBox.current;
    if (!el || !stageEl) return;
    // a slice's own height (its content box: the slices fill the stage, less their top border)
    const slice = () => stageEl.querySelector<HTMLElement>("button[aria-pressed]");
    // whole pixels, set only when they change: a sub-pixel wobble while the row folds would
    // restyle every slice's art on each frame of it
    let last = Number.NaN;
    const measure = () => {
      const one = slice();
      const inner = one ? one.clientHeight : stageEl.getBoundingClientRect().height;
      const row = hasTop ? (topRow.current?.getBoundingClientRect().height ?? 0) : 0;
      const h = Math.round(inner + row);
      if (Math.abs(h - last) < 2) return;
      last = h;
      el.style.setProperty("--pick-stage-h", `${h}px`);
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(stageEl);
    if (topRow.current) resized.observe(topRow.current);
    return () => resized.disconnect();
  }, [hasTop]);
  // the button that was tapped goes inert: the focus moves to the heading that took its place
  useEffect(() => {
    if (dir === undefined) return;
    (sheet ? sheetTitle : pickTitle).current?.focus({ preventScroll: true });
  }, [sheet, dir]);
  // with more Falconess than fit (the game-master build), the open slice comes to the middle: the
  // scroll follows her slice while the slices change width (a target taken at the tap is where
  // she was, not where she ends), and ends exactly on her
  const reduced = useReducedMotion();
  const placed = useRef(false);
  useEffect(() => {
    const row = tri.current;
    const open = row?.querySelector<HTMLElement>(`#m-elegir-${picked}`);
    if (!row || !open || sheet || row.scrollWidth <= row.clientWidth) return;
    const target = () =>
      Math.min(
        Math.max(0, open.offsetLeft - (row.clientWidth - open.offsetWidth) / 2),
        row.scrollWidth - row.clientWidth,
      );
    if (reduced || !placed.current) {
      placed.current = true;
      row.scrollLeft = target();
      return;
    }
    const end = performance.now() + MOTION.pick + MOTION.pickLag;
    let frame = 0;
    const follow = () => {
      const at = target();
      if (performance.now() >= end) {
        row.scrollLeft = at;
        return;
      }
      row.scrollLeft += (at - row.scrollLeft) * 0.3;
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [picked, sheet, reduced]);
  const quote = rawText(`ui.m.pick.quote.${f.id}`) ?? ui(`ui.m.pick.line.${f.id}`);
  const unique = f.uniqueSkills[0];

  return (
    <div className={p.pick} data-stage={stage} data-dir={dir} id="m-elegir" ref={root}>
      <div className={p.head}>
        <button
          type="button"
          className={p.back}
          id="m-ficha-volver"
          aria-label={ui("ui.m.pick.back")}
          tabIndex={sheet ? 0 : -1}
          aria-hidden={!sheet}
          onClick={onBack}
        >
          <Glyph name="back" size={20} />
        </button>
        <div className={p.plates}>
          <div className={cx(p.plate, p.platePick)} aria-hidden={sheet} data-plate="pick">
            <h1 className={p.plateT} ref={pickTitle} tabIndex={-1}>
              {ui("ui.m.pick.title")}
            </h1>
            <p className={p.plateS}>
              {ui("ui.m.pick.step", { n: 1, of: steps })} · {ui("ui.m.pick.hint")}
            </p>
          </div>
          <div className={cx(p.plate, p.plateSheet)} aria-hidden={!sheet} data-plate="sheet">
            <h1 className={p.plateT} ref={sheetTitle} tabIndex={-1} id="m-ficha-nombre">
              {name}
            </h1>
            <p className={p.plateS}>
              {ui("ui.m.pick.step", { n: 2, of: steps })} · {f.species}
            </p>
          </div>
        </div>
      </div>
      {top && (
        <div className={p.top} inert={sheet} data-toast-anchor ref={topRow}>
          {top}
        </div>
      )}
      {/* a notice (a «Continuar» that cannot load) sits on the heading, over what comes first
          under it: «Continuar», or the slices */}
      <div className={p.stage} data-toast-anchor={top ? undefined : true} ref={stageBox}>
        <fieldset className={p.triWrap} inert={sheet}>
          <legend className={h.vh}>{ui("ui.m.pick.title")}</legend>
          <div className={p.tri} ref={tri}>
            {roster.map((r) => (
              <Slice key={r.id} f={r} on={r.id === picked} onPick={onPick} />
            ))}
          </div>
        </fieldset>
        <p className={p.aiPick} aria-hidden={sheet}>
          {ui("ui.m.aiArt")}
        </p>
        {/* on her sheet, over her art: the sheet keeps its room for her line */}
        <p className={p.aiSheet} aria-hidden={!sheet}>
          {ui("ui.m.aiArt")}
        </p>
        <section
          className={p.sheet}
          id="m-ficha"
          aria-labelledby="m-ficha-nombre"
          inert={!sheet}
          aria-hidden={!sheet}
        >
          <div className={p.spec}>
            {/* her data gives way (it scrolls) before her skill and her line do, whatever the font */}
            <div className={p.data} data-sheet-data>
              <Field label={ui("ui.m.pick.sheet.team")}>
                <b className={p.team}>{gameText(team.textKey)}</b>
              </Field>
              <Field label={ui("ui.m.pick.sheet.position")}>
                <Letters
                  rows={POSITIONS.map((k) => [gameText(`position.${k}`), f.positionAptitude[k]])}
                />
              </Field>
              {f.distanceAptitude && (
                <Field label={ui("ui.m.pick.sheet.distance")}>
                  <Letters
                    rows={DISTANCES.map((k) => [
                      ui(`ui.flight.distance.${k}`),
                      f.distanceAptitude?.[k] ?? "",
                    ])}
                  />
                </Field>
              )}
              <Field label={ui("ui.m.pick.sheet.stats")}>
                <div className={p.stats}>
                  {STATS.map((k) => (
                    <div className={p.stat} key={k}>
                      <span className={p.statK}>{ui(`ui.stat.abbr.${k}`)}</span>
                      <span className={p.statBar}>
                        <span style={{ width: `${(f.baseStats[k] / STAT_FULL) * 100}%` }} />
                      </span>
                      <span className={p.statV}>{f.baseStats[k]}</span>
                    </div>
                  ))}
                </div>
              </Field>
            </div>
            {unique !== undefined && (
              <p className={p.unique} id="m-ficha-unica">
                {ui("ui.m.pick.unique", { name: gameText(content.getSkill(unique).textKey) })}
              </p>
            )}
            <blockquote className={p.quote} id="m-ficha-frase">
              «{quote}»
            </blockquote>
          </div>
        </section>
      </div>
      <div className={p.foot}>
        <div className={p.footPick} inert={sheet}>
          <div className={p.bar}>
            <b className={p.barN}>{name}</b>
            <span className={p.barS}>
              {gameText(team.textKey)} · {gameText(`position.${f.preferredPosition}`)}
            </span>
            {more}
          </div>
          <button type="button" className={p.go} id="m-ver" onClick={onSee}>
            {ui("ui.m.pick.see", { name })} <span aria-hidden="true">▸</span>
          </button>
        </div>
        <div className={p.footSheet} inert={!sheet}>
          {sheetFoot}
        </div>
      </div>
    </div>
  );
}

/**
 * One slice of the triptych: her splash from the head down (the feet may go, the face never), her
 * face on the slice's middle. A closed slice is grey with her name on its side.
 */
function Slice({
  f,
  on,
  onPick,
}: {
  f: Falconess;
  on: boolean;
  onPick: (id: string, repeat: boolean) => void;
}) {
  const art = runnerArt(f.id);
  const theme = themeFor(f.sponsor);
  const name = gameText(f.textKey);
  const style = {
    "--sl-acc": theme.accent,
    "--sl-rgb": theme.accentRgb,
    "--sl-ar": art?.ar ?? 0.5,
    "--sl-fx": art?.fx ?? art?.cx ?? 0.5,
    "--sl-fy": art?.fy ?? 0.12,
  } as CSSProperties;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={name}
      id={`m-elegir-${f.id}`}
      className={cx(p.slice, on && p.sliceOn)}
      style={style}
      onClick={(e) => onPick(f.id, isRepeatTap(e))}
    >
      {art ? (
        <img className={p.art} src={art.splash} alt="" draggable={false} />
      ) : (
        <span className={p.initial} aria-hidden="true">
          {name[0]}
        </span>
      )}
      <span className={p.sliceN} aria-hidden="true">
        {name}
      </span>
    </button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={p.field}>
      <div className={p.fieldL}>{label}</div>
      {children}
    </div>
  );
}

function Letters({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <div className={p.letters}>
      {rows.map(([label, grade]) => (
        <span className={p.letter} key={label}>
          <span className={p.letterL}>{label}</span>
          <b data-grade={grade}>{grade}</b>
        </span>
      ))}
    </div>
  );
}
