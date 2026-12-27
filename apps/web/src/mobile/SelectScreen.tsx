import type { BlackBox, Difficulty } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import { dismantleValue } from "@falconess/sim";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { addFeathers, readAccount } from "../game/account";
import { clearBoxes, MAX_BOXES, readHeritableBoxes, readPending, removeBox } from "../game/boxes";
import { readEnergy, SEASON_COST, spendForSeason, writeEnergy } from "../game/energy";
import { randomSeed } from "../game/seed";
import { browserStore } from "../game/storage";
import { useGame } from "../game/useGame";
import { GM } from "../gm/flag";
import { defaultHangar } from "../screens/model/new-season";
import { type RankRecommendation, rankRecommendation } from "../screens/model/rank";
import { gameText, ui } from "../text/ui";
import { cx } from "../ui/cx";
import { isRepeatTap } from "../ui/tap";
import { runnerArt } from "./art";
import { type ExportItem, ExportSheet, entryItem, HistorySheet } from "./Export";
import { Glyph } from "./Glyph";
import { GmPanel } from "./GmPanel";
import { COMPANIONS, Companions } from "./home/Companions";
import { TileFace, tileLabel } from "./home/Home";
import h from "./home/Home.module.css";
import { type PickStage, PickSteps } from "./home/Pick";
import p from "./home/Pick.module.css";
import { LangButton } from "./LangButton";
import s from "./Mobile.module.css";
import { ErrorNotice } from "./NoticeHost";
import { LAUNCH_ROSTER } from "./roster";

/**
 * The start of a season in three steps (owner 2026-12-04, R3): pick her in the triptych, read her
 * sheet and the difficulty (the open slice becomes the sheet, `PickSteps`), then her two companions
 * (ADR-0049) and last the inheritance, a screen of its own that a new player without boxes does not
 * see: she starts from the companions. «Empezar» starts a season
 * on the current ruleset with the default hangar and a random seed (the test view keeps the full
 * setup: seed and hangar). A run in storage can be continued from step 1; one that no longer loads
 * says so (`snap.error`, critic b).
 */
export function SelectScreen({
  runner,
  onTests,
  onPick,
}: {
  /** The Falconess the slices open on: the last one picked, or the saved season's. */
  runner?: string;
  onTests: () => void;
  /** The Falconess picked: the home's theme follows her team. */
  onPick?: (falconessId: string) => void;
}) {
  const { game, snap } = useGame();
  const ctx = game.newRunContext();
  const content = ctx.content;
  // the demo offers the principals (ADR-0026 §8) and the two SR the owner already drew (owner
  // 2026-12-05); the game-master build offers them all
  const roster = [...content.falconess.values()].filter((f) => GM || LAUNCH_ROSTER.has(f.id));
  // paso 8 (owner 2026-12-21): a season runs only with one she owns; the others stay on the deck,
  // grey, with «Llega con la gacha» on their sheet. The game-master build runs them all.
  const [locked] = useState<ReadonlySet<string>>(() => {
    const owned = readAccount().owned;
    return new Set(GM ? [] : roster.filter((f) => (owned[f.id] ?? 0) < 1).map((f) => f.id));
  });
  const [picked, setPicked] = useState<string>(() =>
    // the last one picked, unless she is not hers: then the first one she owns
    roster.some((f) => f.id === runner) && !locked.has(runner as string)
      ? (runner as string)
      : (roster.find((f) => !locked.has(f.id))?.id ?? roster[0]?.id ?? "peregrina"),
  );
  const isLocked = locked.has(picked);
  // the home's theme follows the one the deck opens on, when the last one picked was not hers
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, on mount
  useEffect(() => {
    if (picked !== runner) onPick?.(picked);
  }, []);
  // owner 2026-12-04: pick (the slices), her sheet (the open slice becomes it), the inheritance
  const [stage, setStage] = useState<PickStage | "heirs" | "mates">("pick");
  const [dir, setDir] = useState<"in" | "out">();
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [exporting, setExporting] = useState<ExportItem>();
  // ADR-0013: this browser's boxes (v3 and later, ADR-0027: they cross versions), up to two
  // chosen as parents
  const readMine = () => readHeritableBoxes();
  const [boxes, setBoxes] = useState(readMine);
  // ADR-0021: the account's silver feathers, and the new boxes waiting for a free slot
  const econ = content.economy?.account;
  const slots = econ?.boxSlots ?? MAX_BOXES;
  const [account, setAccount] = useState(() => readAccount());
  const [pending, setPending] = useState(() => readPending());
  const full = pending.length > 0;
  const refreshBoxes = () => {
    setBoxes(readMine());
    setPending(readPending());
    setAccount(readAccount());
    setParents([]);
  };
  const takeOut = (id: string, dismantle: boolean) => {
    const gone = removeBox(id, undefined, slots);
    if (gone && dismantle && econ) addFeathers(dismantleValue(econ, gone));
    refreshBoxes();
  };
  // the game-master build (owner 2026-12-01): energy gates a season, and its panel makes boxes
  const [energy, setEnergy] = useState(() => readEnergy(browserStore(), Date.now()));
  const short = GM && energy.points < SEASON_COST;
  const [parents, setParents] = useState<readonly string[]>([]);
  const toggleParent = (id: string) =>
    setParents((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 2 ? [...p, id] : p));
  // ADR-0022 §5: a box of the Falconess that runs, or a second one of the same Falconess, may not
  // be a parent; picking her takes her own boxes off, and says so
  const [dropped, setDropped] = useState<string>();
  const ownerOf = (id: string) => boxes.find((b) => b.id === id)?.falconessId;
  const hangar = defaultHangar(content);
  const [mates, setMates] = useState<readonly string[]>([]);
  const pick = (id: string) => {
    // another Falconess, another choice: what one crew trains is worth something else to her
    if (id !== picked) setMates([]);
    setPicked(id);
    onPick?.(id);
    const kept = parents.filter((p) => ownerOf(p) !== id);
    setDropped(kept.length < parents.length ? id : undefined);
    setParents(kept);
  };
  const kinOf = (b: BlackBox): "self" | "twin" | undefined => {
    if (parents.includes(b.id)) return undefined;
    if (picked !== undefined && b.falconessId === picked) return "self";
    return parents.some((p) => ownerOf(p) === b.falconessId) ? "twin" : undefined;
  };
  const nameOf = (falconessId: string) => {
    const f = content.falconess.get(falconessId);
    return f ? gameText(f.textKey) : falconessId;
  };
  const hasExigente = ctx.ruleset.season.statCapByDifficulty !== undefined;
  const saved = game.savedRun();
  const savedName = (() => {
    const first = saved?.inputs[0];
    if (first?.kind !== "start") return undefined;
    const f = content.falconess.get(first.falconessId);
    return f ? gameText(f.textKey) : undefined;
  })();

  const start = () => {
    if (full || locked.has(picked) || mates.length !== COMPANIONS) return;
    if (GM) {
      const spent = spendForSeason(readEnergy(browserStore(), Date.now()), Date.now());
      if (!spent) return;
      writeEnergy(browserStore(), spent);
      setEnergy(spent);
    }
    const chosen = boxes.filter((b) => parents.includes(b.id));
    game.start(picked, hangar, randomSeed(), hasExigente ? difficulty : undefined, chosen, mates);
  };

  const name = (id: string) => gameText(content.getFalconess(id).textKey);
  // the game-master build always shows step 3: its panel lives there, and it makes the boxes
  const hasBoxes = boxes.length > 0 || full || GM;
  const steps = hasBoxes ? 4 : 3;
  const toSheet = () => {
    setStage("sheet");
    setDir("in");
  };
  const toPick = () => {
    setStage("pick");
    setDir("out");
  };
  // «Volver» and Escape go one step back; the companions come back to a still sheet
  const back = () => {
    if (stage === "sheet") toPick();
    else if (stage === "heirs") setStage("mates");
    else if (stage === "mates") {
      setStage("sheet");
      setDir(undefined);
    }
  };
  useEffect(() => {
    if (stage === "pick") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      if (stage === "sheet") {
        setStage("pick");
        setDir("out");
      } else if (stage === "heirs") setStage("mates");
      else {
        setStage("sheet");
        setDir(undefined);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage]);
  const diffLabel = hasExigente ? ui(`ui.m.difficulty.${difficulty}`) : undefined;
  const sheetFoot = isLocked ? (
    <button type="button" className={p.go} id="m-ficha-bloqueada" disabled>
      {ui("ui.m.pick.locked")}
      <span className={p.goSub}>{ui("ui.m.pick.locked.sub")}</span>
    </button>
  ) : (
    <>
      {hasExigente && (
        <fieldset className={p.seg} id="m-dificultad" aria-label={ui("ui.m.difficulty")}>
          {(["normal", "exigente"] as const).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={difficulty === d}
              id={`m-dificultad-${d}`}
              className={p.segB}
              onClick={() => setDifficulty(d)}
            >
              {ui(`ui.m.difficulty.${d}`)}
            </button>
          ))}
        </fieldset>
      )}
      {hasExigente && <p className={p.segLine}>{ui(`ui.m.difficulty.${difficulty}.line`)}</p>}
      {/* without boxes there is no step 3: the power Exigente asks for reads here */}
      {hasExigente && difficulty === "exigente" && !hasBoxes && (
        <RankAdvice rec={rankRecommendation(picked, [])} />
      )}
      <button
        type="button"
        className={p.go}
        id="m-ficha-empezar"
        disabled={!hasBoxes && short}
        onClick={(e) => {
          if (isRepeatTap(e)) return;
          setStage("mates");
        }}
      >
        {!hasBoxes && short
          ? ui("ui.gm.energy.short", { cost: SEASON_COST, points: energy.points })
          : ui("ui.m.pick.season")}{" "}
        <span aria-hidden="true">▸</span>
        <span className={p.goSub}>
          {ui("ui.m.pick.sub", {
            turns: ctx.ruleset.season.turns,
            goals:
              (difficulty === "exigente"
                ? content.getFalconess(picked).exigenteGoals?.length
                : content.getFalconess(picked).seasonGoals.length) ?? 0,
          })}
        </span>
      </button>
    </>
  );
  const sheets = (
    <>
      <HistorySheet
        open={historyOpen}
        entries={historyOpen ? game.history() : []}
        onExport={(e) => {
          setHistoryOpen(false);
          setExporting(entryItem(e));
        }}
        onClose={() => setHistoryOpen(false)}
      />
      <ExportSheet item={exporting} onClose={() => setExporting(undefined)} />
      <ErrorNotice error={snap.error} onClose={() => game.clearError()} />
    </>
  );

  if (stage !== "heirs" && stage !== "mates")
    return (
      <div className={s.screen}>
        <PickSteps
          ctx={ctx}
          roster={roster}
          picked={picked}
          stage={stage}
          dir={dir}
          steps={steps}
          onPick={(id, repeat) => {
            // a tap on the open slice opens her sheet; a double tap's second click does not (it
            // lands on the slice its first click opened: one gesture, one step)
            if (id !== picked) pick(id);
            else if (stage === "pick" && !repeat) toSheet();
          }}
          onSee={toSheet}
          onBack={back}
          top={
            saved &&
            savedName && (
              <button
                type="button"
                className={p.resume}
                id="m-continuar"
                onClick={() => game.continueSaved()}
              >
                {ui("ui.m.pick.continue", { name: savedName })}
                <span aria-hidden="true">▸</span>
              </button>
            )
          }
          more={<MoreMenu onHistory={() => setHistoryOpen(true)} onTests={onTests} />}
          sheetFoot={sheetFoot}
          locked={locked}
        />
        {sheets}
      </div>
    );

  const runnerArtOf = runnerArt(picked);
  const team = content.getManufacturer(content.getFalconess(picked).sponsor);
  const mating = stage === "mates";
  const head = (
    <>
      <div className={p.heirHead}>
        <button
          type="button"
          className={p.back}
          id={mating ? "m-companeras-volver" : "m-herencia-volver"}
          aria-label={ui(mating ? "ui.m.heir.back" : "ui.m.mates.back")}
          onClick={back}
        >
          <Glyph name="back" size={20} />
        </button>
        <div className={p.plate}>
          <h1 className={p.plateT}>{ui(mating ? "ui.m.mates.title" : "ui.m.box.title")}</h1>
          <p className={p.plateS}>
            {ui("ui.m.pick.step", { n: mating ? 3 : 4, of: steps })} ·{" "}
            {ui(mating ? "ui.m.mates.hint" : "ui.m.heir.hint")}
          </p>
        </div>
      </div>
      <p className={p.runner} id={mating ? undefined : "m-herencia-corredora"}>
        <span
          className={p.bust}
          aria-hidden="true"
          style={
            {
              "--sl-ar": runnerArtOf?.ar ?? 0.5,
              "--sl-fx": runnerArtOf?.fx ?? runnerArtOf?.cx ?? 0.5,
              "--sl-fy": runnerArtOf?.fy ?? 0.12,
            } as CSSProperties
          }
        >
          {runnerArtOf && <img src={runnerArtOf.splash} alt="" draggable={false} />}
        </span>
        <span>
          {ui("ui.m.heir.runner", { name: name(picked), team: gameText(team.textKey) })}
          {diffLabel && (
            <>
              <br />
              <small>{diffLabel}</small>
            </>
          )}
        </span>
      </p>
    </>
  );
  if (mating)
    return (
      <div className={cx(s.screen, p.heirs)} id="m-companeras-paso">
        {head}
        <div className={p.heirBody}>
          <Companions
            ctx={ctx}
            falconessId={picked}
            hangar={hangar}
            chosen={mates}
            onChange={setMates}
          />
        </div>
        <button
          type="button"
          className={p.go}
          id={hasBoxes ? "m-companeras-seguir" : "m-empezar"}
          disabled={mates.length !== COMPANIONS || (!hasBoxes && short)}
          onClick={(e) => {
            if (isRepeatTap(e)) return;
            if (hasBoxes) setStage("heirs");
            else start();
          }}
        >
          {mates.length !== COMPANIONS
            ? ui("ui.m.mates.missing", { n: COMPANIONS - mates.length })
            : hasBoxes
              ? ui("ui.m.mates.go")
              : ui("ui.m.pick.start", { name: name(picked) })}{" "}
          {mates.length === COMPANIONS && <span aria-hidden="true">▸</span>}
          {diffLabel && <span className={p.goSub}>{diffLabel}</span>}
        </button>
        {sheets}
      </div>
    );
  return (
    <div className={cx(s.screen, p.heirs)} id="m-herencia-paso">
      {head}
      <div className={p.heirBody}>
        {full && (
          <InventoryFull
            ctx={ctx}
            boxes={boxes}
            pending={pending}
            slots={slots}
            onTakeOut={takeOut}
          />
        )}
        {boxes.length > 0 && !full && (
          <fieldset className={s.heir} id="m-herencia" aria-label={ui("ui.m.box.title")}>
            <p className={s.heirT}>{ui("ui.m.box.sub", { n: parents.length })}</p>
            {dropped !== undefined && (
              <p className={s.heirNote} id="m-herencia-aviso" role="status">
                {ui("ui.m.box.kin.dropped", { name: nameOf(dropped) })}
              </p>
            )}
            <div className={h.grid}>
              {boxes.map((b) => {
                const on = parents.includes(b.id);
                const kin = kinOf(b);
                const why =
                  kin === undefined
                    ? undefined
                    : ui(`ui.m.box.kin.${kin}`, { name: nameOf(b.falconessId) });
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={on}
                    aria-label={why ? `${tileLabel(ctx, b)}. ${why}` : tileLabel(ctx, b)}
                    className={cx(h.tile, h.parent)}
                    data-box={b.id}
                    data-kin={kin}
                    disabled={!on && (parents.length >= 2 || kin !== undefined)}
                    onClick={() => toggleParent(b.id)}
                  >
                    <TileFace ctx={ctx} box={b} />
                    {on && (
                      <span className={h.order} data-order aria-hidden="true">
                        {parents.indexOf(b.id) + 1}
                      </span>
                    )}
                    {kin !== undefined && (
                      <span className={h.lock} data-lock aria-hidden="true">
                        <Glyph name="lock" size={14} color="#e8edf2" weight={2.5} />
                      </span>
                    )}
                    {why && <span className={h.vh}>{why}</span>}
                  </button>
                );
              })}
            </div>
            <KinLegend lines={kinLines(boxes, kinOf, nameOf)} />
          </fieldset>
        )}
        {hasExigente && difficulty === "exigente" && (
          <RankAdvice
            rec={rankRecommendation(
              picked,
              boxes.filter((b) => parents.includes(b.id)),
            )}
          />
        )}
        {econ && (
          <p className={s.heirS} id="m-cuenta">
            {ui("ui.m.account", { feathers: account.feathers, bottles: energy.bottles })}
          </p>
        )}
        {boxes.length + pending.length > 0 && (
          <ClearBoxes
            count={boxes.length + pending.length}
            onClear={() => {
              clearBoxes();
              refreshBoxes();
            }}
          />
        )}
        {GM && <GmPanel ctx={ctx} energy={energy} onEnergy={setEnergy} onBoxes={refreshBoxes} />}
      </div>
      <button
        type="button"
        className={p.go}
        id="m-empezar"
        disabled={short || full}
        onClick={(e) => {
          if (!isRepeatTap(e)) start();
        }}
      >
        {full
          ? ui("ui.m.inv.blocked")
          : short
            ? ui("ui.gm.energy.short", { cost: SEASON_COST, points: energy.points })
            : ui("ui.m.pick.start", { name: name(picked) })}{" "}
        {!full && !short && <span aria-hidden="true">▸</span>}
        {!full && !short && (
          <span className={p.goSub}>
            {ui("ui.m.heir.sub", { n: parents.length })}
            {diffLabel ? ` · ${diffLabel}` : ""}
          </span>
        )}
      </button>
      {sheets}
    </div>
  );
}

/** Step 1's «⋯» (owner 2026-12-04): the seasons played, the language and the test view. */
function MoreMenu({ onHistory, onTests }: { onHistory: () => void; onTests: () => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className={p.moreWrap} ref={wrap}>
      <button
        type="button"
        className={p.moreBtn}
        id="m-mas"
        aria-label={ui("ui.m.more")}
        aria-expanded={open}
        aria-controls="m-mas-menu"
        onClick={() => setOpen((o) => !o)}
      >
        ⋯
      </button>
      <div className={p.moreMenu} id="m-mas-menu" hidden={!open}>
        <button
          type="button"
          id="m-temporadas-inicio"
          onClick={() => {
            setOpen(false);
            onHistory();
          }}
        >
          {ui("ui.m.history.title")}
        </button>
        <LangButton id="m-idioma-inicio" />
        <button type="button" id="m-pruebas-inicio" onClick={onTests}>
          {ui("ui.m.tests")}
        </button>
      </div>
    </div>
  );
}

/**
 * Why the locked boxes may not go (ADR-0022 §5), one line per reason and Falconess: the tiles only
 * show a lock, so the reasons read under the grid.
 */
function kinLines(
  boxes: readonly BlackBox[],
  kinOf: (b: BlackBox) => "self" | "twin" | undefined,
  nameOf: (falconessId: string) => string,
): string[] {
  const lines: string[] = [];
  for (const b of boxes) {
    const kin = kinOf(b);
    if (kin === undefined) continue;
    const line = ui(`ui.m.box.kin.${kin}`, { name: nameOf(b.falconessId) });
    if (!lines.includes(line)) lines.push(line);
  }
  return lines;
}

function KinLegend({ lines }: { lines: readonly string[] }) {
  if (lines.length === 0) return null;
  return (
    <ul className={h.legend} id="m-herencia-leyenda">
      {lines.map((l) => (
        <li key={l}>
          <Glyph name="lock" size={13} color="#b4c0cf" weight={2.5} />
          {l}
        </li>
      ))}
    </ul>
  );
}

/**
 * «Borrar todas las cajas» (owner 2026-12-02): a full inventory hides everything else, so the player
 * can clear it in one go, kept and waiting boxes alike, paying nothing (it is breaking, not
 * dismantling). Two separate taps: the first asks, the second clears; the second click of a double
 * tap is ignored (`isRepeatTap`), so one gesture never deletes.
 */
function ClearBoxes({ count, onClear }: { count: number; onClear: () => void }) {
  const [asking, setAsking] = useState(false);
  return (
    <p className={s.heirS} id="m-cajas-borrar-todas" data-asking={asking || undefined}>
      <button
        type="button"
        className={s.linkBtn}
        id="m-cajas-borrar"
        onClick={(e) => {
          if (isRepeatTap(e)) return;
          if (!asking) {
            setAsking(true);
            return;
          }
          setAsking(false);
          onClear();
        }}
      >
        {asking ? ui("ui.m.box.clear.confirm", { n: count }) : ui("ui.m.box.clear")}
      </button>
      {asking && (
        <button
          type="button"
          className={s.linkBtn}
          id="m-cajas-borrar-no"
          onClick={() => setAsking(false)}
        >
          {ui("ui.m.box.clear.cancel")}
        </button>
      )}
    </p>
  );
}

/**
 * The full inventory (ADR-0021 §5): the new box waits until the player dismantles or breaks a box,
 * one kept or the new one. Dismantling pays silver feathers by grade and charges left.
 */
function InventoryFull({
  ctx,
  boxes,
  pending,
  slots,
  onTakeOut,
}: {
  ctx: SimContext;
  boxes: readonly BlackBox[];
  pending: readonly BlackBox[];
  slots: number;
  onTakeOut: (id: string, dismantle: boolean) => void;
}) {
  const econ = ctx.content.economy?.account;
  const row = (b: BlackBox, isNew: boolean) => {
    const f = ctx.content.falconess.get(b.falconessId);
    const value = econ ? dismantleValue(econ, b) : 0;
    return (
      <fieldset key={b.id} className={h.invRow} data-box={b.id} data-new={isNew || undefined}>
        <legend className={h.vh}>
          {isNew ? `${ui("ui.m.inv.new")} · ${tileLabel(ctx, b)}` : tileLabel(ctx, b)}
        </legend>
        <span className={h.invFace}>
          <TileFace ctx={ctx} box={b} />
        </span>
        <span className={h.invSide}>
          <span className={h.invName}>
            {isNew && <span className={h.invNew}>{ui("ui.m.inv.new")}</span>}
            {f ? gameText(f.textKey) : b.falconessId}
          </span>
          <span className={h.invActs}>
            <button
              type="button"
              className={h.pill}
              data-action="dismantle"
              onClick={(e) => {
                if (!isRepeatTap(e)) onTakeOut(b.id, true);
              }}
            >
              {ui("ui.m.inv.dismantle", { n: value })}
            </button>
            <button
              type="button"
              className={h.pill}
              data-action="break"
              onClick={(e) => {
                if (!isRepeatTap(e)) onTakeOut(b.id, false);
              }}
            >
              {ui("ui.m.inv.break")}
            </button>
          </span>
        </span>
      </fieldset>
    );
  };
  return (
    <fieldset className={s.heir} id="m-inventario-lleno" aria-label={ui("ui.m.inv.full")}>
      <p className={s.heirT}>
        <b>{ui("ui.m.inv.full")}</b> {ui("ui.m.inv.full.sub", { n: boxes.length, max: slots })}
      </p>
      {pending.map((b) => row(b, true))}
      {boxes.map((b) => row(b, false))}
    </fieldset>
  );
}

/**
 * The rank-1200 season's advice (temporada-de-farmeo §3): never a lock, the power it asks for and
 * what the chosen parents bring.
 */
function RankAdvice({ rec }: { rec: RankRecommendation }) {
  const have =
    rec.have.length === 0 ? ui("ui.m.rank.none") : rec.have.map((n) => "★".repeat(n)).join(" + ");
  return (
    <p className={s.heirS} id="m-rango-recomendado" data-met={rec.met}>
      {ui("ui.m.rank.recommend", { stars: "★".repeat(rec.stars) })} {ui("ui.m.rank.have", { have })}
    </p>
  );
}
