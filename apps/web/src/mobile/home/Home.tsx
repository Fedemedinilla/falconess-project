import type { BlackBox, Grade, StatName } from "@falconess/schema";
import { dismantleValue, type SimContext } from "@falconess/sim";
import { type CSSProperties, type ReactNode, useState } from "react";
import { addFeathers, readAccount } from "../../game/account";
import { MAX_BOXES, readHeritableBoxes, readPending, removeBox } from "../../game/boxes";
import { readEnergy } from "../../game/energy";
import { browserStore } from "../../game/storage";
import { gameText, ui } from "../../text/ui";
import { cx } from "../../ui/cx";
import { isRepeatTap } from "../../ui/tap";
import { useModalDialog } from "../../ui/useModalDialog";
import { runnerArt } from "../art";
import { BoxFactors } from "../BoxCard";
import { Glyph, type GlyphName } from "../Glyph";
import m from "../Mobile.module.css";
import {
  activeFilters,
  type BoxFilter,
  type BoxSort,
  filterBoxes,
  NO_FILTER,
  type SortDir,
  sortBoxes,
} from "./boxGrid";
import h from "./Home.module.css";
import { themeFor, themeVars } from "./theme";

/** The home's sections (owner 2026-12-03): the tab bar outside a season, «Inicio» in the middle. */
export type HomeTab = "boxes" | "story" | "home" | "collection" | "gacha";
const TABS: readonly { readonly id: HomeTab; readonly glyph: GlyphName }[] = [
  { id: "boxes", glyph: "box" },
  { id: "story", glyph: "book" },
  { id: "home", glyph: "home" },
  { id: "collection", glyph: "grid" },
  { id: "gacha", glyph: "spark" },
];

/**
 * The home outside a season (owner 2026-12-03, design «E · Velocidad»): a dark ground with speed
 * bands in the team color of the Falconess the player runs with, the account's strip on top, the
 * tab's content and the tab bar at the foot. `children` is the tab's content.
 */
export function HomeShell({
  ctx,
  runner,
  tab,
  onTab,
  children,
  bare = false,
}: {
  ctx: SimContext;
  /** The Falconess the theme follows: the one picked, or the one of the saved run. */
  runner: string;
  tab: HomeTab;
  onTab: (tab: HomeTab) => void;
  children: ReactNode;
  /** Without the strip and the tab bar: the starter choice, before there is a home. */
  bare?: boolean;
}) {
  const f = ctx.content.falconess.get(runner);
  const theme = themeFor(f?.sponsor);
  const econ = ctx.content.economy?.account;
  const account = readAccount();
  const bottles = readEnergy(browserStore(), Date.now()).bottles;
  return (
    <div className={h.home} style={themeVars(theme) as CSSProperties} data-home={tab}>
      <div className={h.bands} aria-hidden="true">
        <span className={h.band1} />
        <span className={h.band2} />
        <span className={h.band3} />
        <span className={h.band4} />
      </div>
      {econ && !bare && (
        <p className={h.strip} id="m-franja">
          <span className={h.res}>
            <Glyph name="feather" size={16} />
            <span className={h.vh}>{ui("ui.m.home.feathers")}: </span>
            {account.feathers}
          </span>
          <span className={h.res}>
            <Glyph name="bottle" size={16} />
            <span className={h.vh}>{ui("ui.m.home.bottles")}: </span>
            {bottles}
          </span>
        </p>
      )}
      <div className={cx(h.main, tab === "home" && h.mainHome)}>{children}</div>
      {!bare && <TabBar tab={tab} onTab={onTab} />}
    </div>
  );
}

function TabBar({ tab, onTab }: { tab: HomeTab; onTab: (tab: HomeTab) => void }) {
  return (
    <nav className={h.tabs} aria-label={ui("ui.m.tabs")} id="m-pestanas">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={cx(h.tab, t.id === "home" && h.tabHome)}
          id={`m-pestana-${t.id}`}
          aria-current={tab === t.id ? "page" : undefined}
          onClick={() => onTab(t.id)}
        >
          <span className={h.tabIcon}>
            <Glyph name={t.glyph} size={t.id === "home" ? 28 : 24} />
          </span>
          <span className={h.tabLabel}>{ui(`ui.m.tab.${t.id}`)}</span>
        </button>
      ))}
    </nav>
  );
}

/** A tab that comes with the gacha (ADR-0022): its place on the bar, and a line. */
export function SoonTab({ what }: { what: "gacha" }) {
  return (
    <div className={h.page}>
      <div className={h.plate}>
        <h1 className={h.title}>{ui(`ui.m.tab.${what}`)}</h1>
        <p className={h.plateLine} id={`m-pronto-${what}`}>
          {ui(`ui.m.soon.${what}`)}
        </p>
      </div>
    </div>
  );
}

/** The portrait of a box's Falconess: her chibi, or her initial on her team's color. */
function Portrait({ ctx, falconessId }: { ctx: SimContext; falconessId: string }) {
  const f = ctx.content.falconess.get(falconessId);
  const art = runnerArt(falconessId);
  const color = f ? ctx.content.getManufacturer(f.sponsor).palette.primary : "#4a5a6a";
  return (
    <span className={h.pic} style={{ "--pc": color } as CSSProperties} aria-hidden="true">
      {art?.chibi ? (
        <img src={art.chibi} alt="" draggable={false} />
      ) : (
        <span className={h.picInitial}>{(f ? gameText(f.textKey) : falconessId).slice(0, 1)}</span>
      )}
    </span>
  );
}

function Chip({
  kind,
  label,
  stars,
}: {
  kind: "stat" | "apt" | "uni";
  label: string;
  stars: number;
}) {
  return (
    <span className={cx(h.chip, h[`chip_${kind}`])} data-chip={kind}>
      <span>{label}</span>
      <span className={h.chipStars} data-stars={stars}>
        <span>{"★".repeat(stars)}</span>
        <span className={h.chipOff}>{"★".repeat(Math.max(0, 3 - stars))}</span>
      </span>
    </span>
  );
}

/**
 * A box's face on a tile (owner 2026-12-03, design E): portrait, grade seal and the three factors
 * as short chips with stars. Phrasing content, hidden from the accessibility tree: the tile that
 * holds it says what it is. Shared by «Cajas», the parents' grid and the full inventory.
 */
export function TileFace({ ctx, box }: { ctx: SimContext; box: BlackBox }) {
  const f = box.factors;
  return (
    <>
      <span className={h.tilePic} aria-hidden="true">
        <Portrait ctx={ctx} falconessId={box.falconessId} />
        <span className={h.seal} data-seal>
          {box.grade}
        </span>
      </span>
      <span className={h.chips} aria-hidden="true">
        <Chip kind="stat" label={ui(`ui.m.chip.stat.${f.stat.stat}`)} stars={f.stat.stars} />
        <Chip
          kind="apt"
          label={`${ui(`ui.m.chip.position.${f.aptitude.key}`)} ${f.aptitude.letter}`}
          stars={f.aptitude.stars}
        />
        {f.unique && <Chip kind="uni" label={ui("ui.m.chip.unique")} stars={f.unique.stars} />}
      </span>
    </>
  );
}

/** A box's name and grade, as a tile says it. */
export function tileLabel(ctx: SimContext, box: BlackBox): string {
  const fal = ctx.content.falconess.get(box.falconessId);
  const name = fal ? gameText(fal.textKey) : box.falconessId;
  return ui("ui.m.boxes.tile", { name, grade: box.grade });
}

/** A box on the «Cajas» grid: a tap opens it in full. */
function BoxTile({ ctx, box, onOpen }: { ctx: SimContext; box: BlackBox; onOpen: () => void }) {
  return (
    <button
      type="button"
      className={h.tile}
      data-tile={box.id}
      aria-label={tileLabel(ctx, box)}
      onClick={onOpen}
    >
      <TileFace ctx={ctx} box={box} />
    </button>
  );
}

const STATS: readonly StatName[] = ["agility", "stamina", "technique", "courage", "intelligence"];
const MIN_GRADES: readonly Grade[] = ["B", "A", "S"];
const SORTS: readonly BoxSort[] = ["grade", "stars", "recent"];

/**
 * «Cajas» (owner 2026-12-03, Umamusume's legacy list): the boxes as a grid of portraits with their
 * grade and three factors, a count against the slots, filters and an order, and the full box on a
 * tap, where it can be dismantled.
 */
export function BoxesTab({
  ctx,
  runner,
  onBack,
  onAccount,
}: {
  ctx: SimContext;
  runner: string;
  onBack: () => void;
  /** The account changed (a box dismantled): the strip reads it again. */
  onAccount: () => void;
}) {
  const content = ctx.content;
  const econ = content.economy?.account;
  const slots = econ?.boxSlots ?? MAX_BOXES;
  // ADR-0027: boxes cross versions, so a v4 season sees its v3 boxes too
  const readMine = () => readHeritableBoxes();
  const [boxes, setBoxes] = useState(readMine);
  const pending = readPending().length;
  const [filter, setFilter] = useState<BoxFilter>(NO_FILTER);
  const [sort, setSort] = useState<BoxSort>("recent");
  const [dir, setDir] = useState<SortDir>("desc");
  const [panel, setPanel] = useState(false);
  const [open, setOpen] = useState<BlackBox>();
  const shown = sortBoxes(filterBoxes(boxes, filter), sort, dir);
  const nameOf = (id: string) => {
    const f = content.falconess.get(id);
    return f ? gameText(f.textKey) : id;
  };
  const runnerF = content.falconess.get(runner);
  const team = runnerF ? gameText(content.getManufacturer(runnerF.sponsor).textKey) : "";
  const owners = [...new Set(boxes.map((b) => b.falconessId))];
  const n = activeFilters(filter);
  const set = (patch: Partial<BoxFilter>) => setFilter((f) => ({ ...f, ...patch }));

  return (
    <div className={h.page} id="m-cajas">
      <div className={h.head}>
        <Portrait ctx={ctx} falconessId={runner} />
        <div className={h.plate}>
          <h1 className={h.title}>{ui("ui.m.boxes.title")}</h1>
          <p className={h.sub}>{ui("ui.m.boxes.with", { name: nameOf(runner), team })}</p>
        </div>
      </div>
      <div className={h.panelBox}>
        {boxes.length === 0 ? (
          <p className={h.soon} id="m-cajas-vacio">
            {ui("ui.m.boxes.empty")}
          </p>
        ) : shown.length === 0 ? (
          <p className={h.soon} id="m-cajas-ninguna">
            {ui("ui.m.boxes.none")}
          </p>
        ) : (
          <div className={h.grid} id="m-cajas-grilla">
            {shown.map((b) => (
              <BoxTile key={b.id} ctx={ctx} box={b} onOpen={() => setOpen(b)} />
            ))}
          </div>
        )}
      </div>
      {pending > 0 && <p className={h.sub}>{ui("ui.m.boxes.pending", { n: pending })}</p>}
      <div className={h.countRow}>
        <span className={h.count} id="m-cajas-cuenta">
          {ui("ui.m.boxes.count", { n: boxes.length, max: slots })}
        </span>
        <button
          type="button"
          className={h.pill}
          id="m-cajas-filtros"
          aria-expanded={panel}
          aria-controls="m-cajas-panel"
          onClick={() => setPanel((p) => !p)}
        >
          <Glyph name="filter" size={16} />
          {n > 0 ? ui("ui.m.boxes.filters.on", { n }) : ui("ui.m.boxes.filters")}
        </button>
        <button
          type="button"
          className={h.pill}
          id="m-cajas-volver"
          onClick={onBack}
          aria-label={ui("ui.m.back")}
        >
          <Glyph name="back" size={16} />
        </button>
      </div>
      {panel && (
        <div className={h.filters} id="m-cajas-panel">
          <FilterRow label={ui("ui.m.boxes.sort")}>
            {SORTS.map((s) => (
              <Seg key={s} on={sort === s} id={`m-orden-${s}`} onClick={() => setSort(s)}>
                {ui(`ui.m.boxes.sort.${s}`)}
              </Seg>
            ))}
            <Seg
              on={false}
              id="m-orden-sentido"
              onClick={() => setDir((d) => (d === "desc" ? "asc" : "desc"))}
            >
              {ui(`ui.m.boxes.dir.${dir}`)}
            </Seg>
          </FilterRow>
          <FilterRow label={ui("ui.m.boxes.filter.falconess")}>
            <Seg
              on={filter.falconessId === undefined}
              id="m-filtro-todas"
              onClick={() => set({ falconessId: undefined })}
            >
              {ui("ui.m.boxes.filter.all")}
            </Seg>
            {owners.map((id) => (
              <Seg
                key={id}
                on={filter.falconessId === id}
                id={`m-filtro-${id}`}
                onClick={() => set({ falconessId: filter.falconessId === id ? undefined : id })}
              >
                {nameOf(id)}
              </Seg>
            ))}
          </FilterRow>
          <FilterRow label={ui("ui.m.boxes.filter.stat")}>
            {STATS.map((st) => (
              <Seg
                key={st}
                on={filter.stat === st}
                id={`m-filtro-${st}`}
                onClick={() => set({ stat: filter.stat === st ? undefined : st })}
              >
                {gameText(`stat.${st}`)}
              </Seg>
            ))}
          </FilterRow>
          <FilterRow label={ui("ui.m.boxes.sort.grade")}>
            {MIN_GRADES.map((g) => (
              <Seg
                key={g}
                on={filter.minGrade === g}
                id={`m-filtro-nota-${g}`}
                onClick={() => set({ minGrade: filter.minGrade === g ? undefined : g })}
              >
                {ui("ui.m.boxes.filter.grade", { grade: g })}
              </Seg>
            ))}
            <Seg
              on={filter.threeStars}
              id="m-filtro-tres"
              onClick={() => set({ threeStars: !filter.threeStars })}
            >
              {ui("ui.m.boxes.filter.three")}
            </Seg>
          </FilterRow>
          {n > 0 && (
            <button
              type="button"
              className={h.link}
              id="m-filtros-quitar"
              onClick={() => setFilter(NO_FILTER)}
            >
              {ui("ui.m.boxes.filters.clear")}
            </button>
          )}
        </div>
      )}
      <BoxSheet
        ctx={ctx}
        box={open}
        onClose={() => setOpen(undefined)}
        onDismantle={(b) => {
          const gone = removeBox(b.id, undefined, slots);
          if (gone && econ) addFeathers(dismantleValue(econ, gone));
          setOpen(undefined);
          setBoxes(readMine());
          onAccount();
        }}
      />
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className={h.frow}>
      <legend className={h.flabel}>{label}</legend>
      <div className={h.fsegs}>{children}</div>
    </fieldset>
  );
}

function Seg({
  on,
  id,
  onClick,
  children,
}: {
  on: boolean;
  id: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className={h.seg} aria-pressed={on} id={id} onClick={onClick}>
      {children}
    </button>
  );
}

/**
 * A box in full (its factors, skills and ancestors) and, with the account's economy, «Desarmar»:
 * two separate taps, the first asks; the second click of a double tap is ignored (`isRepeatTap`).
 */
function BoxSheet({
  ctx,
  box,
  onClose,
  onDismantle,
}: {
  ctx: SimContext;
  box: BlackBox | undefined;
  onClose: () => void;
  onDismantle: (b: BlackBox) => void;
}) {
  const { ref, mounted } = useModalDialog(box !== undefined, onClose);
  const [held, setHeld] = useState(box);
  const [asking, setAsking] = useState(false);
  if (box !== undefined && box !== held) {
    setHeld(box);
    setAsking(false);
  }
  const econ = ctx.content.economy?.account;
  if (!mounted || held === undefined) return null;
  const f = ctx.content.falconess.get(held.falconessId);
  const name = f ? gameText(f.textKey) : held.falconessId;
  return (
    <dialog ref={ref} className={m.sheet} id="m-caja" aria-labelledby="m-caja-titulo">
      <div className={m.dl}>
        <h2 className={m.dlTitle} id="m-caja-titulo" tabIndex={-1}>
          {ui("ui.m.boxes.detail", { name, grade: held.grade })}
        </h2>
        <BoxFactors box={held} />
        {econ && (
          <button
            type="button"
            className={cx(m.btn, asking && m.btnMain)}
            id="m-caja-desarmar"
            data-asking={asking || undefined}
            onClick={(e) => {
              if (isRepeatTap(e)) return;
              if (!asking) {
                setAsking(true);
                return;
              }
              onDismantle(held);
            }}
          >
            {asking
              ? ui("ui.m.boxes.dismantle.confirm")
              : ui("ui.m.inv.dismantle", { n: dismantleValue(econ, held) })}
          </button>
        )}
        <button type="button" className={cx(m.btn, m.btnDark)} id="m-caja-cerrar" onClick={onClose}>
          {ui("ui.m.close")}
        </button>
      </div>
    </dialog>
  );
}
