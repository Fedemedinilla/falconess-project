import type { SimContext } from "@falconess/sim";
import { type CSSProperties, useState } from "react";
import { readAccount } from "../../game/account";
import { gameText, ui, uiCount } from "../../text/ui";
import { cx } from "../../ui/cx";
import { useModalDialog } from "../../ui/useModalDialog";
import { runnerArt, wallpaperOf } from "../art";
import { Glyph } from "../Glyph";
import m from "../Mobile.module.css";
import { LAUNCH_ROSTER } from "../roster";
import c from "./Collection.module.css";
import {
  type CollectionCard,
  collectionCards,
  DISTANCE_GROUPS,
  type DistanceGroup,
  levelBar,
  maxLevel,
  WALLPAPER_LEVEL,
  withStarters,
} from "./collection";
import h from "./Home.module.css";
import { themeFor, themeVars } from "./theme";

/** Without the content's levels (`economy.account.levels`) there is only level 1. */
const NO_LEVELS = { ssrExtraCopies: [] };

/**
 * «Colección» (R4, owner 2026-12-21; mocks B for the cards and A for her sheet): the five, with no
 * rarity, each in her team's colors, grey while she is not hers. Her copies raise cosmetic levels
 * (ADR-0026 §6), never power; level 2 shows her wallpaper. The starters count as hers from the
 * first day (owner 2026-12-21: «las tres iniciales»).
 */
export function CollectionTab({
  ctx,
  onRun,
  onStory,
}: {
  ctx: SimContext;
  /** «Correr» on her sheet: «Inicio» with her picked. */
  onRun: (falconessId: string) => void;
  onStory: () => void;
}) {
  const content = ctx.content;
  const econ = content.economy?.account;
  const levels = econ?.levels ?? NO_LEVELS;
  const account = withStarters(readAccount(), econ?.starters ?? []);
  // in the roster's order: the three starters first
  const roster = [...LAUNCH_ROSTER].flatMap((id) => content.falconess.get(id) ?? []);
  const cards = collectionCards(roster, account, levels);
  const [group, setGroup] = useState<DistanceGroup>();
  const [open, setOpen] = useState<string>();
  const [help, setHelp] = useState(false);
  const shown = group ? cards.filter((k) => k.groups.includes(group)) : cards;
  const owned = cards.filter((k) => k.copies > 0).length;
  const card = cards.find((k) => k.id === open);

  return (
    <div className={h.page} id="m-coleccion">
      {card ? (
        <Sheet
          ctx={ctx}
          card={card}
          max={maxLevel(levels)}
          bar={levelBar(levels, card.copies)}
          onBack={() => setOpen(undefined)}
          onHelp={() => setHelp(true)}
          onRun={() => onRun(card.id)}
          onStory={onStory}
        />
      ) : (
        <>
          <div className={c.head}>
            <div className={h.plate}>
              <h1 className={h.title}>{ui("ui.m.tab.collection")}</h1>
              <p className={h.plateLine} id="m-coleccion-cuenta">
                {ui("ui.m.coll.count", { n: owned, max: cards.length })}
              </p>
            </div>
            <HelpButton onClick={() => setHelp(true)} id="m-coleccion-ayuda" />
          </div>
          <fieldset className={c.filters}>
            <legend className={c.vh}>{ui("ui.m.coll.filters")}</legend>
            <Seg
              on={group === undefined}
              id="m-coleccion-todas"
              onClick={() => setGroup(undefined)}
            >
              {ui("ui.m.coll.filter.all")}
            </Seg>
            {DISTANCE_GROUPS.map((g) => (
              <Seg
                key={g}
                on={group === g}
                id={`m-coleccion-${g}`}
                onClick={() => setGroup(group === g ? undefined : g)}
              >
                {ui(`ui.m.coll.filter.${g}`)}
              </Seg>
            ))}
          </fieldset>
          <div className={c.scroll}>
            <div className={c.grid} id="m-coleccion-grilla">
              {shown.map((k) => (
                <Card key={k.id} ctx={ctx} card={k} onOpen={() => setOpen(k.id)} />
              ))}
            </div>
          </div>
        </>
      )}
      <HelpSheet open={help} onClose={() => setHelp(false)} />
    </div>
  );
}

function nameOf(ctx: SimContext, id: string): string {
  const f = ctx.content.falconess.get(id);
  return f ? gameText(f.textKey) : id;
}

function teamStyle(ctx: SimContext, id: string): CSSProperties {
  return themeVars(themeFor(ctx.content.falconess.get(id)?.sponsor)) as CSSProperties;
}

function HelpButton({ id, onClick }: { id: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className={c.round}
      id={id}
      aria-label={ui("ui.m.coll.help")}
      onClick={onClick}
    >
      ?
    </button>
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
  children: string;
}) {
  return (
    <button type="button" className={h.seg} aria-pressed={on} id={id} onClick={onClick}>
      {children}
    </button>
  );
}

/** A card (mock B): her splash on her team's colors, her name, her copies and level pips. */
function Card({
  ctx,
  card,
  onOpen,
}: {
  ctx: SimContext;
  card: CollectionCard;
  onOpen: () => void;
}) {
  const name = nameOf(ctx, card.id);
  const art = runnerArt(card.id);
  const mine = card.copies > 0;
  return (
    <button
      type="button"
      className={cx(c.card, !mine && c.cardOff)}
      style={teamStyle(ctx, card.id)}
      data-card={card.id}
      data-owned={mine || undefined}
      aria-label={
        mine
          ? ui("ui.m.coll.card", { name, level: card.level })
          : ui("ui.m.coll.card.locked", { name })
      }
      onClick={onOpen}
    >
      <span className={c.cardArt} aria-hidden="true">
        {art ? (
          <img src={art.splash} alt="" draggable={false} />
        ) : (
          <span className={c.initial}>{name.slice(0, 1)}</span>
        )}
      </span>
      <span className={c.cardPlate} aria-hidden="true">
        <span className={c.cardName}>{name}</span>
        <span className={c.cardMeta}>
          {mine ? (
            <span>{ui("ui.m.coll.copies.short", { n: card.copies })}</span>
          ) : (
            <Glyph name="lock" size={14} />
          )}
          <span className={c.pips}>
            {[1, 2, 3, 4].map((l) => (
              <span key={l} className={cx(c.pip, l <= card.level && c.pipOn)} />
            ))}
          </span>
        </span>
      </span>
    </button>
  );
}

/** Her sheet (mock A): hero, level and copies, the level bar, her wallpaper, «Historia», «Correr». */
function Sheet({
  ctx,
  card,
  max,
  bar,
  onBack,
  onHelp,
  onRun,
  onStory,
}: {
  ctx: SimContext;
  card: CollectionCard;
  max: number;
  bar: readonly { readonly at: number; readonly fill: number }[];
  onBack: () => void;
  onHelp: () => void;
  onRun: () => void;
  onStory: () => void;
}) {
  const name = nameOf(ctx, card.id);
  const art = runnerArt(card.id);
  const mine = card.copies > 0;
  const wallpaper = wallpaperOf(card.id);
  const [viewing, setViewing] = useState(false);
  const wallOpen = wallpaper !== undefined && card.level >= WALLPAPER_LEVEL;
  return (
    <div className={c.sheet} id="m-ficha" data-ficha={card.id} style={teamStyle(ctx, card.id)}>
      <div className={cx(c.hero, !mine && c.cardOff)}>
        {art && <img className={c.heroArt} src={art.splash} alt="" draggable={false} />}
        <button
          type="button"
          className={cx(c.round, c.heroBack)}
          id="m-ficha-volver"
          aria-label={ui("ui.m.back")}
          onClick={onBack}
        >
          <Glyph name="back" size={20} />
        </button>
        <span className={c.heroHelp}>
          <HelpButton id="m-ficha-ayuda" onClick={onHelp} />
        </span>
        <h1 className={c.heroName} id="m-ficha-nombre">
          {name}
        </h1>
      </div>
      <div className={c.body}>
        {mine ? (
          <>
            <div className={c.levelRow}>
              <span className={c.level} id="m-ficha-nivel">
                {ui("ui.m.coll.level", { level: card.level })}
              </span>
              <span className={c.copies} id="m-ficha-copias">
                {uiCount("ui.m.coll.copies", card.copies)}
              </span>
            </div>
            <div
              className={c.bar}
              role="img"
              id="m-ficha-barra"
              aria-label={ui("ui.m.coll.level.label", { level: card.level, max })}
            >
              {bar.map((s) => (
                <span
                  key={s.at}
                  className={c.seg}
                  data-fill={s.fill}
                  style={{ "--fill": `${Math.round(s.fill * 100)}%` } as CSSProperties}
                />
              ))}
              {bar.map((s) => (
                <span key={`n${s.at}`} className={cx(c.need, card.copies >= s.at && c.needOn)}>
                  {s.at}
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className={c.note} id="m-ficha-no-tuya">
            {ui("ui.m.coll.notYours")}
          </p>
        )}
        {wallpaper && (
          <button
            type="button"
            className={c.row}
            id="m-ficha-fondo"
            disabled={!wallOpen}
            onClick={() => setViewing(true)}
          >
            <Glyph name={wallOpen ? "screen" : "lock"} size={20} />
            <span className={c.rowText}>
              <span>{ui("ui.m.coll.wallpaper")}</span>
              {!wallOpen && (
                <span className={c.rowSub}>
                  {ui("ui.m.coll.wallpaper.locked", { level: WALLPAPER_LEVEL })}
                </span>
              )}
            </span>
            {wallOpen && <Glyph name="right" size={18} />}
          </button>
        )}
      </div>
      <div className={c.acts}>
        <button
          type="button"
          className={c.roundBig}
          id="m-ficha-historia"
          aria-label={ui("ui.m.coll.story")}
          onClick={onStory}
        >
          <Glyph name="book" size={24} />
        </button>
        {mine && (
          <button type="button" className={c.run} id="m-ficha-correr" onClick={onRun}>
            {ui("ui.m.coll.run")}
          </button>
        )}
      </div>
      {wallpaper && wallOpen && (
        <WallpaperView
          src={wallpaper}
          file={`falconess-${card.id}.webp`}
          name={name}
          open={viewing}
          onClose={() => setViewing(false)}
        />
      )}
    </div>
  );
}

/** «Copias y niveles» (mock «Ayuda»): one line, cosmetics only. */
function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ref, mounted } = useModalDialog(open, onClose);
  if (!mounted) return null;
  return (
    <dialog
      ref={ref}
      className={m.sheet}
      id="m-coleccion-hoja"
      aria-labelledby="m-coleccion-hoja-t"
    >
      <div className={m.dl}>
        <h2 className={m.dlTitle} id="m-coleccion-hoja-t" tabIndex={-1}>
          {ui("ui.m.coll.help.title")}
        </h2>
        <p className={c.helpText}>{ui("ui.m.coll.help.body")}</p>
        <button
          type="button"
          className={cx(m.btn, m.btnMain)}
          id="m-coleccion-hoja-ok"
          onClick={onClose}
        >
          {ui("ui.m.coll.help.ok")}
        </button>
      </div>
    </dialog>
  );
}

/** Her wallpaper in full, with a link that saves it. */
function WallpaperView({
  src,
  file,
  name,
  open,
  onClose,
}: {
  src: string;
  file: string;
  name: string;
  open: boolean;
  onClose: () => void;
}) {
  const { ref, mounted } = useModalDialog(open, onClose);
  if (!mounted) return null;
  return (
    <dialog ref={ref} className={cx(m.sheet, c.wall)} id="m-fondo" aria-labelledby="m-fondo-t">
      <h2 className={c.vh} id="m-fondo-t" tabIndex={-1}>
        {ui("ui.m.coll.wallpaper.of", { name })}
      </h2>
      <img className={c.wallImg} src={src} alt={ui("ui.m.coll.wallpaper.of", { name })} />
      <div className={c.wallActs}>
        <a className={cx(m.btn, m.btnMain)} id="m-fondo-bajar" href={src} download={file}>
          {ui("ui.m.coll.wallpaper.download")}
        </a>
        <button
          type="button"
          className={cx(m.btn, m.btnDark)}
          id="m-fondo-cerrar"
          onClick={onClose}
        >
          {ui("ui.m.close")}
        </button>
      </div>
    </dialog>
  );
}
