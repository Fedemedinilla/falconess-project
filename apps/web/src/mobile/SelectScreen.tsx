import type { BlackBox, Difficulty } from "@falconess/schema";
import type { SimContext } from "@falconess/sim";
import { dismantleValue } from "@falconess/sim";
import { useState } from "react";
import { addFeathers, readAccount } from "../game/account";
import { clearBoxes, MAX_BOXES, readBoxes, readPending, removeBox } from "../game/boxes";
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
import { BoxFactors } from "./BoxCard";
import { type ExportItem, ExportSheet, entryItem, HistorySheet } from "./Export";
import { Glyph } from "./Glyph";
import { GmPanel } from "./GmPanel";
import { LangButton } from "./LangButton";
import s from "./Mobile.module.css";
import { ErrorNotice } from "./NoticeHost";

/**
 * Character select: the three Falconess with their art, her school and wings' style and one line
 * of who she is. «Empezar» starts a season on the current ruleset with the default hangar and a
 * random seed (the test view keeps the full setup: seed and hangar). A run in storage can be
 * continued; one that no longer loads says so (`snap.error`, critic b).
 */
export function SelectScreen({
  onTests,
  onPick,
}: {
  onTests: () => void;
  /** The Falconess picked: the home's theme follows her team. */
  onPick?: (falconessId: string) => void;
}) {
  const { game, snap } = useGame();
  const ctx = game.newRunContext();
  const content = ctx.content;
  // ADR-0022: SR come from the gacha; until it exists only the game-master build offers them
  const roster = [...content.falconess.values()].filter((f) => GM || f.rarity !== "SR");
  const [picked, setPicked] = useState<string | undefined>();
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [exporting, setExporting] = useState<ExportItem>();
  // ADR-0013: this browser's v3 boxes, up to two chosen as parents
  const readMine = () => readBoxes().filter((b) => b.rulesetVersion === ctx.ruleset.version);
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
  const pick = (id: string) => {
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
    if (!picked || full) return;
    if (GM) {
      const spent = spendForSeason(readEnergy(browserStore(), Date.now()), Date.now());
      if (!spent) return;
      writeEnergy(browserStore(), spent);
      setEnergy(spent);
    }
    const chosen = boxes.filter((b) => parents.includes(b.id));
    game.start(
      picked,
      defaultHangar(content),
      randomSeed(),
      hasExigente ? difficulty : undefined,
      chosen,
    );
  };

  return (
    <div className={s.screen}>
      <div className={s.body}>
        <h1 className={s.title}>{ui("ui.m.pick.title")}</h1>
        <p className={s.sub}>
          {ui("ui.m.pick.sub", {
            turns: ctx.ruleset.season.turns,
            goals:
              (difficulty === "exigente"
                ? roster[0]?.exigenteGoals?.length
                : roster[0]?.seasonGoals.length) ?? 0,
          })}
        </p>
        {/* a notice (a «Continuar» that cannot load) sits just over the choices: on the heading */}
        <div className={s.pickList} data-toast-anchor>
          {roster.map((f) => {
            const art = runnerArt(f.id);
            const sponsor = content.getManufacturer(f.sponsor);
            const position = f.preferredPosition;
            const on = picked === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                id={`m-elegir-${f.id}`}
                className={cx(s.pickc, on && s.pickOn)}
                style={{ "--c": sponsor.palette.primary }}
                onClick={() => pick(f.id)}
              >
                <span className={s.pickSw} aria-hidden="true" />
                <span className={s.pickPic} aria-hidden="true">
                  {art && <img src={art.chibi} alt="" draggable={false} />}
                </span>
                <span className={s.pickT}>
                  <span className={s.pickN}>{gameText(f.textKey)}</span>
                  <span className={s.pickS}>
                    {gameText(sponsor.textKey)}
                    {` · ${gameText(`position.${position}`)}`}
                  </span>
                  <span className={s.pickP}>{ui(`ui.m.pick.line.${f.id}`)}</span>
                </span>
                {on && (
                  <span className={s.check} aria-hidden="true">
                    <Glyph name="check" size={16} color="#1d1704" weight={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {hasExigente && (
          <fieldset className={s.diff} id="m-dificultad" aria-label={ui("ui.m.difficulty")}>
            {(["normal", "exigente"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={difficulty === d}
                id={`m-dificultad-${d}`}
                className={cx(s.diffB, difficulty === d && s.diffOn)}
                onClick={() => setDifficulty(d)}
              >
                <span className={s.diffN}>{ui(`ui.m.difficulty.${d}`)}</span>
                <span className={s.diffS}>{ui(`ui.m.difficulty.${d}.line`)}</span>
              </button>
            ))}
          </fieldset>
        )}
        {hasExigente && difficulty === "exigente" && picked && (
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
            <p className={s.heirT}>
              <b>{ui("ui.m.box.title")}</b> {ui("ui.m.box.sub", { n: parents.length })}
            </p>
            {dropped !== undefined && (
              <p className={s.heirNote} id="m-herencia-aviso" role="status">
                {ui("ui.m.box.kin.dropped", { name: nameOf(dropped) })}
              </p>
            )}
            {boxes.map((b) => {
              const on = parents.includes(b.id);
              const kin = kinOf(b);
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={on}
                  className={cx(s.heirB, on && s.diffOn)}
                  data-box={b.id}
                  data-kin={kin}
                  disabled={!on && (parents.length >= 2 || kin !== undefined)}
                  onClick={() => toggleParent(b.id)}
                >
                  <span className={s.heirN}>
                    {nameOf(b.falconessId)} · {b.grade}
                  </span>
                  <BoxFactors box={b} />
                  {kin !== undefined && (
                    <span className={s.heirWhy}>
                      {ui(`ui.m.box.kin.${kin}`, { name: nameOf(b.falconessId) })}
                    </span>
                  )}
                </button>
              );
            })}
          </fieldset>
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
        <p className={s.aitag}>{ui("ui.m.aiArt")}</p>
        {saved && savedName && (
          <button
            type="button"
            className={cx(s.btn, s.btnWide)}
            id="m-continuar"
            onClick={() => game.continueSaved()}
          >
            {ui("ui.m.pick.continue", { name: savedName })}
          </button>
        )}
        <button
          type="button"
          className={s.linkBtn}
          id="m-temporadas-inicio"
          onClick={() => setHistoryOpen(true)}
        >
          {ui("ui.m.history.title")}
        </button>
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
        <LangButton className={s.linkBtn} id="m-idioma-inicio" />
        <button type="button" className={s.linkBtn} id="m-pruebas-inicio" onClick={onTests}>
          {ui("ui.m.tests")}
        </button>
      </div>
      <div className={s.foot}>
        <button
          type="button"
          className={cx(s.btn, s.btnMain)}
          id="m-empezar"
          disabled={!picked || short || full}
          onClick={start}
        >
          {full
            ? ui("ui.m.inv.blocked")
            : short
              ? ui("ui.gm.energy.short", { cost: SEASON_COST, points: energy.points })
              : picked
                ? ui("ui.m.pick.start", { name: gameText(content.getFalconess(picked).textKey) })
                : ui("ui.m.pick.none")}
        </button>
      </div>
      <ErrorNotice error={snap.error} onClose={() => game.clearError()} />
    </div>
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
      <div key={b.id} className={s.heirB} data-box={b.id} data-new={isNew || undefined}>
        <span className={s.heirN}>
          {isNew && `${ui("ui.m.inv.new")} · `}
          {f ? gameText(f.textKey) : b.falconessId} · {b.grade}
        </span>
        <BoxFactors box={b} />
        <span className={s.diff}>
          <button
            type="button"
            className={s.diffB}
            data-action="dismantle"
            onClick={() => onTakeOut(b.id, true)}
          >
            {ui("ui.m.inv.dismantle", { n: value })}
          </button>
          <button
            type="button"
            className={s.diffB}
            data-action="break"
            onClick={() => onTakeOut(b.id, false)}
          >
            {ui("ui.m.inv.break")}
          </button>
        </span>
      </div>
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
