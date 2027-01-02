/**
 * The side panels (owner 2026-11-13): Registro, Metas, Cuadrillas and Guía. The same views open
 * as a panel beside the game on a wide screen (`DeskPanel`) and as a sheet from «Menú» on a phone.
 */
import type { RunInput, SeasonState, StatName, TrainingKind } from "@falconess/schema";
import {
  advanceSeason,
  bondLevel,
  canBond,
  hangarManufacturers,
  inSync,
  type SimContext,
  startSeason,
  vigor,
} from "@falconess/sim";
import { type CSSProperties, type ReactNode, useLayoutEffect, useMemo, useRef } from "react";
import { browserStore, readKey, writeKey } from "../game/storage";
import { goalStatuses } from "../screens/model/season";
import { formatInt } from "../text/format";
import { toShown } from "../text/shown";
import { gameText, ui } from "../text/ui";
import { cx } from "../ui/cx";
import { useHeld, useModalDialog } from "../ui/useModalDialog";
import { crewGold } from "./crewGold";
import { Glyph, type GlyphName } from "./Glyph";
import s from "./Mobile.module.css";
import { crewInitials } from "./model";
import p from "./Panels.module.css";
import { GradeChip, placeText } from "./Parts";
import { trackCard } from "./track";

export type PanelTab = "menu" | "log" | "goals" | "crews" | "guide";
const PANEL_TABS: readonly PanelTab[] = ["menu", "log", "goals", "crews", "guide"];
export const PANEL_GLYPH: Readonly<Record<PanelTab, GlyphName>> = {
  menu: "menu",
  log: "log",
  goals: "flag",
  crews: "users",
  guide: "help",
};

// --- Registro ------------------------------------------------------------------------------------

type LogWeek = {
  readonly turn: number;
  readonly input: RunInput;
  readonly crews: readonly string[];
  readonly stats: readonly { readonly stat: StatName; readonly delta: number }[];
  readonly vigor: number;
  readonly mood: number;
  readonly bonds: readonly { readonly id: string; readonly delta: number }[];
  readonly race?: {
    readonly courseId: string;
    readonly place: number;
    readonly field: number;
    /** Undefined: an optional race, which has no goal to meet. */
    readonly met: boolean | undefined;
  };
  readonly skills: readonly string[];
  readonly notes: readonly string[];
};

/** Every week of the run, replayed from its inputs (the season keeps no per-week snapshot). */
function logWeeks(ctx: SimContext, seed: string, inputs: readonly RunInput[]): LogWeek[] {
  const start = inputs[0];
  if (start?.kind !== "start") return [];
  let s: SeasonState = startSeason(ctx, seed, start);
  const out: LogWeek[] = [];
  for (const input of inputs.slice(1)) {
    const before = s;
    try {
      s = advanceSeason(ctx, s, input);
    } catch {
      break;
    }
    if (input.kind === "event:choose") continue;
    const stats = (Object.keys(s.stats) as StatName[])
      .map((stat) => ({ stat, delta: s.stats[stat] - before.stats[stat] }))
      .filter((x) => x.delta !== 0);
    const bonds = Object.keys(s.bond)
      .map((id) => ({ id, delta: (s.bond[id] ?? 0) - (before.bond[id] ?? 0) }))
      .filter((x) => x.delta > 0);
    const r = s.raceResults.length > before.raceResults.length ? s.raceResults.at(-1) : undefined;
    const met =
      r && !r.optional
        ? goalStatuses(ctx, s).find((g) => g.goal.turn === r.turn)?.met !== false
        : undefined;
    const notes = s.log.filter((e) => e.turn === before.turn).flatMap((e) => e.notes);
    out.push({
      turn: before.turn,
      input,
      crews: input.kind.startsWith("train:")
        ? (before.crewPresence[input.kind as TrainingKind] ?? [])
        : [],
      stats,
      vigor: vigor(ctx.ruleset, s.fatigue) - vigor(ctx.ruleset, before.fatigue),
      mood: s.mood - before.mood,
      bonds,
      ...(r ? { race: { courseId: r.courseId, place: r.place, field: r.fieldSize, met } } : {}),
      skills: s.learnedSkills.filter((k) => !before.learnedSkills.includes(k)),
      notes,
    });
  }
  return out;
}

function actionName(input: RunInput): string {
  const k = input.kind;
  if (k === "train:simulator" || k === "train:risk-flight") return ui(`ui.m.train.name.${k}`);
  if (k.startsWith("train:")) return ui("ui.m.log.train", { name: ui(`ui.m.train.name.${k}`) });
  if (k === "rest" || k === "outing" || k === "workshop" || k === "race:optional")
    return ui(`ui.m.log.act.${k}`);
  return k;
}

function crewName(ctx: SimContext, id: string): string {
  return gameText(ctx.content.getManufacturer(id).crew.textKey);
}

/**
 * Registro: every week of the run, newest first. The weeks are replayed once per run's inputs (a
 * new week replays them again, a re-render or `hideLast` does not); while her race plays, the week
 * being raced is left out, or its row would tell how the race went (no spoiler).
 */
export function LogPanel({
  ctx,
  seed,
  inputs,
  hideLast = false,
}: {
  ctx: SimContext;
  seed: string;
  inputs: readonly RunInput[];
  /** The last week is the one being raced: not shown until its result is. */
  hideLast?: boolean;
}) {
  const all = useMemo(() => logWeeks(ctx, seed, inputs), [ctx, seed, inputs]);
  const weeks = hideLast ? all.slice(0, -1) : all;
  if (weeks.length === 0) return <p className={p.note}>{ui("ui.m.log.empty")}</p>;
  return (
    <ol className={p.list} id="m-registro">
      {[...weeks].reverse().map((w, i) => {
        const sleep = ["great", "normal", "poor"].find((q) =>
          w.notes.includes(`log.vigor.rest.${q}`),
        );
        const fail = w.notes.includes("log.train.injury")
          ? "injury"
          : w.notes.includes("log.train.fail")
            ? "fail"
            : undefined;
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: one row per applied input, in order
          <li key={i} className={p.entry} data-turn={w.turn}>
            <span className={p.wk}>
              {ui("ui.m.log.week")}
              <b>{w.turn}</b>
            </span>
            <div>
              <h4 className={p.h}>
                {actionName(w.input)}
                {sleep && <span className={p.sub}> · {ui(`ui.m.log.rest.${sleep}`)}</span>}
                {fail && <span className={p.bad}> · {ui(`ui.m.log.${fail}`)}</span>}
                {w.crews.length > 0 && (
                  <span className={p.sub}>
                    {" "}
                    {ui("ui.m.log.with", {
                      crews: w.crews.map((c) => crewName(ctx, c)).join(", "),
                    })}
                  </span>
                )}
              </h4>
              <div className={p.chips}>
                {w.stats.map((x) => (
                  <span key={x.stat} className={cx(p.chip, x.delta > 0 ? p.up : p.down)}>
                    {gameText(`stat.${x.stat}`)} {x.delta > 0 ? "+" : ""}
                    {x.delta}
                  </span>
                ))}
                {w.vigor !== 0 && (
                  <span className={cx(p.chip, w.vigor > 0 ? p.vig : p.vigDown)}>
                    {ui("ui.m.log.vigor", { n: `${w.vigor > 0 ? "+" : ""}${w.vigor}` })}
                  </span>
                )}
                {w.mood !== 0 && (
                  <span className={cx(p.chip, w.mood > 0 ? p.vig : p.vigDown)}>
                    {ui(w.mood > 0 ? "ui.m.log.mood.up" : "ui.m.log.mood.down")}
                  </span>
                )}
                {w.bonds.map((b) => (
                  <span key={b.id} className={cx(p.chip, p.bond)}>
                    {ui("ui.m.log.bond", { crew: crewName(ctx, b.id), n: b.delta })}
                  </span>
                ))}
                {w.skills.length > 0 && (
                  <span className={cx(p.chip, p.up)}>
                    {ui("ui.m.log.skills", {
                      list: w.skills
                        .map((k) => gameText(ctx.content.getSkill(k).textKey))
                        .join(", "),
                    })}
                  </span>
                )}
                {w.race && (
                  <span
                    className={cx(
                      p.chip,
                      w.race.met === false ? p.down : (w.race.met || w.race.place === 1) && p.win,
                    )}
                  >
                    {ui("ui.m.log.race", {
                      course: gameText(`course.${w.race.courseId}`),
                      place: w.race.place,
                      field: w.race.field,
                    })}{" "}
                    {w.race.met !== undefined &&
                      ` · ${ui(w.race.met ? "ui.m.log.race.met" : "ui.m.log.race.missed")}`}
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// --- Metas ---------------------------------------------------------------------------------------

/**
 * Metas: her goals, met, missed or to come, as of `state` (the run's view passes the week before the
 * race while her race plays, so the goal shows as this week's, not with its place: no spoiler).
 */
export function GoalsPanel({
  ctx,
  state,
  onTrack,
}: {
  ctx: SimContext;
  state: SeasonState;
  onTrack?: (courseId: string) => void;
}) {
  const goals = goalStatuses(ctx, state);
  const next = goals.find((g) => g.result === undefined);
  const met = goals.filter((g) => g.met === true).length;
  return (
    <div className={p.stack} id="m-metas">
      <p className={p.note}>{ui("ui.m.goals.note")}</p>
      <ol className={p.list}>
        {goals.map((g) => {
          const card = trackCard(ctx, g.goal.courseId);
          const isNext = g === next;
          const left = g.goal.turn - state.turn;
          const status = g.result
            ? ui(g.met ? "ui.m.goals.done" : "ui.m.goals.failed", { place: g.result.place })
            : isNext
              ? left <= 0
                ? ui("ui.m.goals.today")
                : ui("ui.m.goals.in", { n: left })
              : ui("ui.m.goals.week", { n: g.goal.turn });
          return (
            <li key={g.goal.turn}>
              <button
                type="button"
                className={cx(
                  p.goal,
                  g.met === true && p.goalDone,
                  g.met === false && p.goalFailed,
                  isNext && p.goalNext,
                )}
                data-turn={g.goal.turn}
                onClick={() => onTrack?.(g.goal.courseId)}
              >
                <span className={p.wk}>
                  {ui("ui.m.log.week")}
                  <b>{g.goal.turn}</b>
                </span>
                <span className={p.gmain}>
                  <span className={p.h}>
                    <GradeChip grade={g.goal.grade} /> {gameText(card.nameKey)}
                  </span>
                  <small>
                    {card.distance ? `${ui(`ui.flight.distance.${card.distance}`)} · ` : ""}
                    {formatInt(toShown(card.lengthM))} m · {placeText(g.goal.minPlace)}
                  </small>
                </span>
                <span
                  className={cx(
                    p.state,
                    g.met === true && p.ok,
                    (isNext || g.met === false) && p.nx,
                  )}
                >
                  {status}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className={p.note}>
        {ui("ui.m.goals.progress", {
          turn: state.turn,
          turns: ctx.ruleset.season.turns,
          met,
          total: goals.length,
        })}
        <span className={p.bar}>
          <i style={{ width: `${(100 * state.turn) / ctx.ruleset.season.turns}%` }} />
        </span>
      </div>
    </div>
  );
}

// --- Cuadrillas ----------------------------------------------------------------------------------

export function CrewsPanel({ ctx, state }: { ctx: SimContext; state: SeasonState }) {
  const sync = ctx.ruleset.season.crewSync;
  // ADR-0047: her two companions first, the only ones with a bond
  const pays = state.companions === undefined ? undefined : ctx.ruleset.season.companions;
  const levels = Math.floor(100 / ctx.ruleset.season.bondLevelStep);
  const syncLevel = sync ? bondLevel(ctx, sync.minBond) : undefined;
  const crews = hangarManufacturers(ctx, state).sort(
    (a, b) =>
      Number(canBond(state, b)) - Number(canBond(state, a)) ||
      (state.bond[b] ?? 0) - (state.bond[a] ?? 0) ||
      a.localeCompare(b),
  );
  return (
    <div className={p.stack} id="m-cuadrillas-panel">
      <p className={p.note}>
        {!sync
          ? ui("ui.m.crews.note.v1")
          : ui(pays ? "ui.m.crews.note.companions" : "ui.m.crews.note", {
              min: sync.minBond,
              sync: (pays?.syncPm ?? 0) / 10,
              base: (pays?.basePm ?? 0) / 10,
            })}
      </p>
      <ul className={p.list}>
        {crews.map((id) => {
          const m = ctx.content.getManufacturer(id);
          const bond = state.bond[id] ?? 0;
          const lv = Math.min(levels, bondLevel(ctx, bond));
          const on = inSync(ctx, bond);
          const bonds = canBond(state, id);
          // F-10.7b (v5): the gold its bond teaches at the top
          const gold = crewGold(ctx, state, id);
          const at = (Object.keys(state.crewPresence) as TrainingKind[]).find((k) =>
            state.crewPresence[k]?.includes(id),
          );
          return (
            <li
              key={id}
              className={cx(p.crew, on && p.crewSync)}
              data-crew={id}
              data-companion={pays ? bonds : undefined}
            >
              <span
                className={p.face}
                style={{ "--bc": m.palette.primary } as CSSProperties}
                aria-hidden="true"
              >
                {crewInitials(gameText(m.textKey))}
              </span>
              <div>
                <h4 className={p.h}>
                  {gameText(m.crew.textKey)}
                  {pays && bonds && <span className={p.mate}>{ui("ui.m.crews.companion")}</span>}
                  {at && (
                    <span className={p.here}>
                      {ui("ui.m.crews.here", { training: ui(`ui.m.train.name.${at}`) })}
                    </span>
                  )}
                </h4>
                {bonds && (
                  <span
                    className={p.segs}
                    role="img"
                    aria-label={ui("ui.m.crew.bond", { n: lv, max: levels })}
                  >
                    {Array.from({ length: levels }, (_, i) => (
                      <i
                        // biome-ignore lint/suspicious/noArrayIndexKey: fixed segments of a bar
                        key={i}
                        className={cx(
                          i < lv && (on ? p.segSync : p.segOn),
                          syncLevel !== undefined && i === syncLevel - 1 && p.segGoal,
                        )}
                      />
                    ))}
                  </span>
                )}
                <small>
                  {bonds
                    ? ui("ui.m.crews.bond", { n: bond })
                    : ui("ui.m.crews.helps", { n: (pays?.basePm ?? 0) / 10 })}
                  {sync && bonds && (
                    <>
                      {" · "}
                      {on ? (
                        <b>{ui("ui.m.crews.sync")}</b>
                      ) : (
                        ui("ui.m.crews.toSync", { n: sync.minBond - bond })
                      )}
                    </>
                  )}
                  {" · "}
                  {ui("ui.m.crews.trains", {
                    stats: m.crew.stats
                      .map((st) => gameText(`stat.${st}`))
                      .join(ui("ui.m.crews.and")),
                  })}
                </small>
                {gold && (
                  <small className={p.gold} data-gold={gold.status}>
                    {ui(`ui.m.crews.gold.${gold.status}`, {
                      gold: gameText(ctx.content.getSkill(gold.gold).textKey),
                      n: gold.toGo,
                      max: ctx.ruleset.season.bondMax,
                    })}
                  </small>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// --- Guía ----------------------------------------------------------------------------------------

const GUIDE: readonly GlyphName[] = ["flag", "dumbbell", "bed", "bolt", "trophy", "book", "check"];
const GUIDE_KEY = "falconess.juego.guia";

/** Whether this browser has opened the guide (the dot on its tab until then). */
export function guideSeen(): boolean {
  const store = browserStore();
  // with no storage the dot would come back on every visit
  return store === undefined || readKey(store, GUIDE_KEY) === "1";
}
export function markGuideSeen(): void {
  writeKey(browserStore(), GUIDE_KEY, "1");
}

export function GuidePanel({ onDone }: { onDone?: () => void }) {
  return (
    <div className={p.stack} id="m-guia">
      <p className={p.step}>{ui("ui.m.guide.steps", { n: GUIDE.length })}</p>
      <ol className={p.list}>
        {GUIDE.map((glyph, i) => (
          <li key={glyph} className={p.tip}>
            <span className={p.tipIcon} aria-hidden="true">
              <Glyph name={glyph} size={26} color="#1d1704" weight={2.4} />
            </span>
            <div>
              <h4 className={p.h}>{ui(`ui.m.guide.${i + 1}.title`)}</h4>
              <p>{ui(`ui.m.guide.${i + 1}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
      {onDone && (
        <button type="button" className={p.ok2} id="m-guia-ok" onClick={onDone}>
          {ui("ui.m.guide.ok")}
        </button>
      )}
    </div>
  );
}

/** A panel's title. */
export function panelTitle(tab: PanelTab): string {
  return ui(`ui.m.panel.${tab}`);
}

/**
 * The wide screen's panel: the chosen tab's view and the tabs on the side. Locked (D4: inert and
 * dimmed) while the week plays in the column, so nothing in it (Idioma, Nueva temporada, Ritmo,
 * Chat, Historia) cuts into a beat.
 */
export function DeskPanel({
  tab,
  onTab,
  dot,
  locked,
  children,
}: {
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  dot: PanelTab | undefined;
  locked: boolean;
  children: ReactNode;
}) {
  // the tabs share one scrolling body: a tab opens at its top (L6), not where the last one was
  const body = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: on a change of tab only
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [tab]);
  return (
    <aside
      className={cx(p.desk, locked && p.deskLocked)}
      id="m-panel"
      aria-label={panelTitle(tab)}
      inert={locked || undefined}
    >
      <div className={p.deskMain}>
        <h2 className={p.deskTitle}>{panelTitle(tab)}</h2>
        <div className={p.deskBody} ref={body}>
          {children}
        </div>
      </div>
      <nav className={p.rail} aria-label={ui("ui.m.panel.tabs")}>
        {PANEL_TABS.map((t) => (
          <button
            key={t}
            type="button"
            className={cx(p.tab, t === tab && p.tabOn)}
            id={`m-panel-${t}`}
            aria-pressed={t === tab}
            onClick={() => onTab(t)}
          >
            <Glyph name={PANEL_GLYPH[t]} size={30} weight={2.2} />
            {panelTitle(t)}
            {dot === t && <span className={p.dot} aria-hidden="true" />}
          </button>
        ))}
      </nav>
    </aside>
  );
}

/** A panel as a sheet, on a phone (from «Menú»); it fades out with the panel it showed. */
export function PanelSheet({
  open,
  title: openTitle,
  onClose,
  children: openChildren,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { ref, mounted } = useModalDialog(open, onClose);
  const { title, children } = useHeld({ title: openTitle, children: openChildren }, open);
  if (!mounted) return null;
  return (
    <dialog ref={ref} className={s.sheet} id="m-panel-hoja" aria-labelledby="m-panel-hoja-titulo">
      <div className={s.dl}>
        <h2 className={s.dlTitle} id="m-panel-hoja-titulo" tabIndex={-1}>
          {title}
        </h2>
        {children}
        <button
          type="button"
          className={cx(s.btn, s.btnDark)}
          id="m-panel-hoja-cerrar"
          onClick={onClose}
        >
          {ui("ui.m.close")}
        </button>
      </div>
    </dialog>
  );
}
