import type { Falconess } from "@falconess/schema";
import { type SimContext, uniqueSkillsOf } from "@falconess/sim";
import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { rawText } from "../../content/load";
import { gameText, ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import { isRepeatTap } from "../../ui/tap";
import { useReducedMotion } from "../../ui/useMedia";
import { runnerArt } from "../art";
import { Glyph } from "../Glyph";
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
  heading,
  locked,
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
  /** Step 1's heading and hint, when they are not the season's (the starter choice). */
  heading?: { readonly title: string; readonly hint: string };
  /** The ones she does not own yet (paso 8): their slice stays grey, open or not. */
  locked?: ReadonlySet<string>;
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
  const hasTop = Boolean(top);
  // the art's size: the stage's height, which «Continuar»'s row overlays in step 1 and which never
  // changes between the steps, so her art moves with her slice and never zooms. The row's height
  // (with the gap under it) is how far the slices sit under it in step 1.
  useLayoutEffect(() => {
    const el = root.current;
    const stageEl = stageBox.current;
    if (!el || !stageEl) return;
    // whole pixels, set only when they change: a sub-pixel wobble would restyle every slice's art
    let lastH = Number.NaN;
    let lastRow = Number.NaN;
    const measure = () => {
      const h = Math.round(stageEl.getBoundingClientRect().height);
      if (!(Math.abs(h - lastH) < 2)) {
        lastH = h;
        el.style.setProperty("--pick-stage-h", `${h}px`);
      }
      const rowEl = hasTop ? topRow.current : null;
      const row = rowEl ? Math.round(rowEl.getBoundingClientRect().height) + 8 : 0;
      if (row !== lastRow) {
        lastRow = row;
        el.style.setProperty("--pick-row-h", `${row}px`);
      }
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
  // with more Falconess than fit (the game-master build) the row scrolls. Opening her sheet never
  // scrolls it: her slice slides to the sheet's left over the row's scroll (`--pick-sx`), so the
  // row is where it was when she comes back. A slice picked comes to the middle of the row.
  const reduced = useReducedMotion();
  const placed = useRef(false);
  useLayoutEffect(() => {
    const row = tri.current;
    if (!row) return;
    if (sheet) {
      root.current?.style.setProperty("--pick-sx", `${row.scrollLeft}px`);
      return;
    }
    if (row.scrollWidth <= row.clientWidth) return;
    const at = row.querySelector<HTMLElement>(`#m-elegir-${picked}`);
    const strip = row.querySelector<HTMLElement>('[aria-pressed="false"]')?.offsetWidth ?? 0;
    const index = roster.findIndex((r) => r.id === picked);
    if (!at || index < 0) return;
    const left = index * strip;
    const target = Math.min(
      Math.max(0, left - (row.clientWidth - at.offsetWidth) / 2),
      row.scrollWidth - row.clientWidth,
    );
    if (Math.abs(row.scrollLeft - target) < 1) return;
    row.scrollTo({ left: target, behavior: reduced || !placed.current ? "instant" : "smooth" });
    placed.current = true;
  }, [picked, sheet, reduced, roster]);
  const openIndex = roster.findIndex((r) => r.id === picked);
  const quote = rawText(`ui.m.pick.quote.${f.id}`) ?? ui(`ui.m.pick.line.${f.id}`);
  const unique = uniqueSkillsOf(ctx, f)[0];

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
              {heading?.title ?? ui("ui.m.pick.title")}
            </h1>
            <p className={p.plateS}>
              {ui("ui.m.pick.step", { n: 1, of: steps })} · {heading?.hint ?? ui("ui.m.pick.hint")}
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
      <div className={p.body}>
        {top && (
          <div className={p.top} inert={sheet} data-toast-anchor ref={topRow}>
            {top}
          </div>
        )}
        {/* a notice (a «Continuar» that cannot load) sits on the heading, over what comes first
          under it: «Continuar», or the slices */}
        <div className={p.stage} data-toast-anchor={top ? undefined : true} ref={stageBox}>
          <fieldset className={p.triWrap} inert={sheet}>
            <legend className={h.vh}>{heading?.title ?? ui("ui.m.pick.title")}</legend>
            <div
              className={p.tri}
              ref={tri}
              data-pick-row
              // five fit in a phone's width on 48 px strips; a row that scrolls anyway (the
              // game-master build) keeps wider strips, so most slices can come to its middle
              style={
                {
                  "--n": roster.length,
                  "--strip-min": roster.length > 5 ? "64px" : "48px",
                } as CSSProperties
              }
            >
              <div className={p.track}>
                {roster.map((r, i) => (
                  <Slice
                    key={r.id}
                    f={r}
                    index={i}
                    after={i > openIndex}
                    on={r.id === picked}
                    locked={locked?.has(r.id) === true}
                    onPick={onPick}
                  />
                ))}
              </div>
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
 *
 * The slices are a deck (owner 2026-12-05, smooth on a phone): every card is as wide as the open
 * slice and as her sheet's art, each covers the one on its left, and a closed one shows a strip.
 * Picking, opening her sheet and coming back only move cards and fade layers (`translate`,
 * `opacity`): nothing changes size or is painted again while it moves. The button is the part
 * that shows (a strip, or the whole card when open), so a tap lands on the card it hits.
 */
function Slice({
  f,
  index,
  after,
  on,
  locked,
  onPick,
}: {
  f: Falconess;
  index: number;
  /** She is right of the open slice. */
  after: boolean;
  on: boolean;
  /** Not hers yet: grey even when open. */
  locked: boolean;
  onPick: (id: string, repeat: boolean) => void;
}) {
  const art = runnerArt(f.id);
  const theme = themeFor(f.sponsor);
  const name = gameText(f.textKey);
  const style = {
    "--i": index,
    "--after": after ? 1 : 0,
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
      className={cx(p.slice, on && p.sliceOn, locked && p.sliceLocked)}
      data-locked={locked || undefined}
      style={style}
      onClick={(e) => onPick(f.id, isRepeatTap(e))}
    >
      <div className={p.card}>
        {art ? (
          <div className={p.artBox}>
            <img className={p.art} src={art.splash} alt="" draggable={false} />
            <img className={p.artGrey} src={art.splash} alt="" draggable={false} />
          </div>
        ) : (
          <span className={p.initial} aria-hidden="true">
            {name[0]}
          </span>
        )}
        <span className={p.sliceN} aria-hidden="true">
          {name}
        </span>
      </div>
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
