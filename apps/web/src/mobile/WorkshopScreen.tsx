import type { TakeoffStyle } from "@falconess/race-view";
import type { SeasonState, Style, WorkshopOp } from "@falconess/schema";
import { flightOf, type SimContext } from "@falconess/sim";
import { useLayoutEffect, useRef, useState } from "react";
import { useGame } from "../game/useGame";
import { describeActiveSkill } from "../screens/model/describe";
import {
  emptyPlan,
  type InheritedSkill,
  inheritedRows,
  type ListedSkill,
  MAX_WORKSHOP_OPS,
  planReport,
  rivalRows,
  type SkillEffectKind,
  skillGroups,
  type WorkshopPlan,
  type WorkshopSkill,
  wideBonus,
  workshopSkills,
} from "../screens/model/workshop";
import { gameBrief } from "../text/brief";
import { locale, perLang } from "../text/lang";
import { gameText, ui } from "../text/ui";
import { cx } from "../ui/cx";
import { isRepeatTap } from "../ui/tap";
import type { WorkshopTab } from "./flow/types";

const TABS: readonly WorkshopTab[] = ["skills", "wings"];
const SKILLS_ONLY: readonly WorkshopTab[] = ["skills"];

import { Glyph, type GlyphName } from "./Glyph";
import s from "./Mobile.module.css";

/** The takeoff gesture of each wing style on v3 (the test view's workshop says the same). */
const GESTURE: Record<Style, TakeoffStyle> = {
  dive: "lance",
  hover: "column",
  glide: "ramp",
  ground: "turbine",
};

/** F-10.8: the icon of a skill's main effect. */
const EFFECT_GLYPH: Record<SkillEffectKind, GlyphName> = {
  speed: "wind",
  accel: "bolt",
  energy: "heart",
  other: "check",
};

/** «Caracara y Cernícala». */
const nameList = perLang(() => new Intl.ListFormat(locale()));

/** F-10.8: «Remate A», «Media C»: the condition and her letter for it. */
function conditionLabel(k: ListedSkill): string {
  const c = k.condition;
  if (c === undefined) return "";
  const what =
    c.kind === "position" ? gameText(`position.${c.key}`) : ui(`ui.flight.distance.${c.key}`);
  return c.letter === undefined ? what : `${what} ${c.letter}`;
}

/**
 * The v3 workshop on the phone: learn skills with her points, and swap the wings (on v3 a look and
 * a takeoff gesture, and the default race position). Everything chosen goes as one order: on v3 a
 * visit that spends no week (ADR-0018, `visit`), so a race week still waits for its action; costs
 * and limits are the sim's (screens/model/workshop.ts).
 */
export function WorkshopScreen({
  ctx,
  state,
  tab,
  onTab,
  onConfirm,
  onBack,
}: {
  ctx: SimContext;
  state: SeasonState;
  tab: WorkshopTab;
  onTab: (tab: WorkshopTab) => void;
  onConfirm: (ops: WorkshopOp[]) => void;
  onBack: () => void;
}) {
  const { game, snap } = useGame();
  const [plan, setPlan] = useState<WorkshopPlan>(() => emptyPlan(state));
  const content = ctx.content;
  const report = planReport(ctx, state, plan);
  // F-10.7a (v5): her kit first, the hint's price, the golds she cannot learn yet greyed
  const skills = workshopSkills(ctx, state);
  // F-10.8 (v5, option A): by moment, with her letter for each condition; v1-v4 keep the flat list
  const groups = skillGroups(ctx, state);
  // ADR-0042: with her repertoire the list is hers and short, so nothing folds and there is no
  // filter; what only her boxes opened goes last, each with who brought it
  const hers = state.repertoire === true;
  const first = snap.run?.inputs[0];
  const parents = first?.kind === "start" ? first.parents : [];
  const inherited = inheritedRows(ctx, state, parents);
  // ADR-0053: what a rival taught her goes apart from what her boxes brought
  const taught = rivalRows(ctx, state, parents);
  // ADR-0054: with the skills of the order in, as the count above it
  const wide = wideBonus(ctx, state, report.learnedAfter);
  const [unfolded, setShowAll] = useState(false);
  const showAll = hers || unfolded;
  const hidden = groups?.flatMap((g) => g.skills).filter((k) => k.fit === "poor").length ?? 0;
  const nameOf = (id: string) => gameText(content.getFalconess(id).textKey);
  const name = nameOf(state.falconessId);
  const neutral = flightOf(ctx.ruleset)?.neutralFrames === true;
  // ADR-0028 (v5): the workshop only teaches skills, so it has no wings tab
  const tabs = ctx.ruleset.workshop?.skillsOnly === true ? SKILLS_ONLY : TABS;
  const shown: WorkshopTab = tabs.includes(tab) ? tab : "skills";
  const full = report.ops.length >= MAX_WORKSHOP_OPS;
  const error = snap.error?.kind === "workshop" ? snap.error : undefined;
  const update = (next: WorkshopPlan) => {
    if (snap.error) game.clearError();
    setPlan(next);
  };
  const skillRow = (skill: WorkshopSkill, listed?: ListedSkill | InheritedSkill) => {
    const on = plan.learn.includes(skill.id);
    const affordable = report.skillPointsLeft >= skill.cost;
    // ADR-0028 §7: a gold takes its white's place, it needs no room
    const room = skill.upgradeOf !== undefined || report.learnedAfter < report.cap;
    const disabled = skill.locked || (!on && (!affordable || !room || full));
    const reason = !disabled
      ? undefined
      : skill.locked
        ? ui("ui.m.skills.locked")
        : !affordable
          ? ui("ui.workshop.skills.short", { n: skill.cost - report.skillPointsLeft })
          : !room
            ? ui("ui.workshop.skills.noRoom")
            : ui("ui.workshop.skills.orderFull");
    return (
      <li
        key={skill.id}
        className={cx(s.sk, skill.locked && s.skLocked)}
        data-kit={skill.kit || undefined}
        data-locked={skill.locked || undefined}
        data-fit={listed?.fit}
      >
        {listed && (
          <span className={cx(s.skfx, s[`fx_${listed.effectKind}`])} aria-hidden="true">
            <Glyph name={EFFECT_GLYPH[listed.effectKind]} size={18} weight={2.2} />
          </span>
        )}
        <div className={s.snm}>
          <span className={s.skn}>{gameText(skill.textKey)}</span>
          {(skill.kit || skill.hintPm > 0 || (listed && skill.upgradeOf !== undefined)) && (
            <span className={s.sktags}>
              {listed && skill.upgradeOf !== undefined && (
                <span className={s.goldTag}>{ui("ui.m.skills.gold")}</span>
              )}
              {skill.kit && <span className={s.kitTag}>{ui("ui.m.skills.kit")}</span>}
              {skill.hintPm > 0 && (
                <span className={s.hintTag}>
                  {ui("ui.m.skills.hint", { pct: Math.round(skill.hintPm / 10) })}
                </span>
              )}
            </span>
          )}
          {/* what it does, before buying: the same line as the notice after the purchase (WeekFx) */}
          <span className={s.skd} data-brief>
            {gameBrief(skill.textKey) ?? describeActiveSkill(skill)}
          </span>
          {listed && "from" in listed && listed.from.length > 0 && (
            <b className={s.skd} data-from>
              {ui("ui.m.skills.inherited.from", {
                names: nameList().format(listed.from.map(nameOf)),
              })}
            </b>
          )}
          {listed && (
            <span className={s.sktags}>
              {listed.condition && (
                <span className={cx(s.condTag, s[`fit_${listed.fit}`])} data-cond>
                  {conditionLabel(listed)}
                </span>
              )}
              <span className={s.fxTag}>{ui(`ui.m.skills.effect.${listed.effectKind}`)}</span>
            </span>
          )}
        </div>
        <button
          type="button"
          id={`m-habilidad-${skill.id}`}
          className={cx(s.learn, on && s.learnOn)}
          aria-pressed={on}
          disabled={disabled}
          onClick={() =>
            update({
              ...plan,
              learn: on ? plan.learn.filter((k) => k !== skill.id) : [...plan.learn, skill.id],
            })
          }
        >
          {skill.locked ? (
            <Glyph name="lock" size={18} weight={2.2} />
          ) : (
            <>
              {skill.listPrice > skill.cost && (
                // the button's own colour: the grey of `.was` is too faint on the yellow (axe)
                <s className={s.was} style={{ color: "inherit" }}>
                  {skill.listPrice}
                </s>
              )}
              <b>{ui("ui.workshop.skills.cost", { cost: skill.cost })}</b>
            </>
          )}
          <span>{reason ?? ui(on ? "ui.m.skills.planned" : "ui.m.skills.learn")}</span>
        </button>
      </li>
    );
  };

  // the two tabs share one scrolling body: a tab opens at its top (L6), not where the other was
  const body = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: on a change of tab only
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [tab]);

  return (
    <div className={s.screen}>
      <div className={s.body} ref={body}>
        <h1 className={s.title}>{ui("ui.m.workshop")}</h1>
        <div className={s.tabs} role="tablist" aria-label={ui("ui.m.workshop")}>
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`m-taller-${t}`}
              aria-selected={shown === t}
              className={cx(s.tab, shown === t && s.tabOn)}
              onClick={() => onTab(t)}
            >
              {ui(`ui.m.workshop.tab.${t}`)}
            </button>
          ))}
        </div>
        <div className={s.chips}>
          <span className={s.tchip} id="m-taller-puntos">
            <span>{ui("ui.m.points.long")}</span>
            <b>
              {state.skillPoints}
              {report.skillPointsLeft !== state.skillPoints && ` → ${report.skillPointsLeft}`}
            </b>
          </span>
          <span className={s.tchip}>
            <span>{ui("ui.m.skills")}</span>
            <b>
              {/* ADR-0052: a ruleset with no limit shows only how many she has */}
              {Number.isFinite(report.cap)
                ? ui("ui.workshop.skillCap.value", { n: report.learnedAfter, cap: report.cap })
                : report.learnedAfter}
            </b>
          </span>
        </div>
        {hers && (
          // she starts with a white: say which skills the count includes
          <p className={s.note} id="m-taller-sabe">
            {ui("ui.m.skills.known", {
              list: state.learnedSkills
                .map((k) => gameText(content.getSkill(k).textKey))
                .join(", "),
            })}
          </p>
        )}
        {wide && (
          <p className={s.note} id="m-taller-amplio" data-bonus={wide.bonusPm}>
            {wide.bonusPm === 0
              ? ui("ui.m.skills.wide.none", { n: wide.from + 1, step: wide.nextPm / 10 })
              : wide.nextPm === 0
                ? ui("ui.m.skills.wide.max", { pct: wide.bonusPm / 10 })
                : ui("ui.m.skills.wide", { pct: wide.bonusPm / 10, step: wide.nextPm / 10 })}
          </p>
        )}

        {shown === "skills" ? (
          groups ? (
            <>
              {!hers && (
                <fieldset className={s.fitTabs} aria-label={ui("ui.m.skills.show")}>
                  <button
                    type="button"
                    id="m-taller-para-ella"
                    aria-pressed={!showAll}
                    className={cx(s.fitTab, !showAll && s.fitTabOn)}
                    onClick={() => setShowAll(false)}
                  >
                    {ui("ui.m.skills.forHer", { name })}
                  </button>
                  <button
                    type="button"
                    id="m-taller-todas"
                    aria-pressed={showAll}
                    className={cx(s.fitTab, showAll && s.fitTabOn)}
                    onClick={() => setShowAll(true)}
                  >
                    {ui("ui.m.skills.all")}
                  </button>
                </fieldset>
              )}
              {groups.length === 0 && inherited.length === 0 && taught.length === 0 && (
                <ul className={cx(s.panel, s.skills)} aria-label={ui("ui.m.skills")}>
                  <li className={s.sk}>{ui("ui.m.skills.none")}</li>
                </ul>
              )}
              {groups.map((g) => {
                const rows = showAll ? g.skills : g.skills.filter((k) => k.fit !== "poor");
                if (rows.length === 0) return null;
                return (
                  <section key={g.phase} className={s.skgroup} data-phase={g.phase}>
                    <h2 className={s.skgh} id={`m-taller-momento-${g.phase}`}>
                      {ui(`ui.m.skills.phase.${g.phase}`)}
                      <span>{ui(`ui.m.skills.phase.${g.phase}.hint`)}</span>
                    </h2>
                    <ul
                      className={cx(s.panel, s.skills)}
                      aria-labelledby={`m-taller-momento-${g.phase}`}
                    >
                      {rows.map((k) => skillRow(k, k))}
                    </ul>
                  </section>
                );
              })}
              {taught.length > 0 && (
                <section className={s.skgroup} id="m-taller-rivales">
                  <h2 className={s.skgh} id="m-taller-rivales-titulo">
                    {ui("ui.m.skills.rivals")}
                  </h2>
                  <p className={s.sub}>{ui("ui.m.skills.rivals.note")}</p>
                  <ul className={cx(s.panel, s.skills)} aria-labelledby="m-taller-rivales-titulo">
                    {taught.map((k) => skillRow(k, k))}
                  </ul>
                </section>
              )}
              {inherited.length > 0 && (
                <section className={s.skgroup} id="m-taller-herencia">
                  <h2 className={s.skgh} id="m-taller-herencia-titulo">
                    {ui("ui.m.skills.inherited")}
                  </h2>
                  <p className={s.sub}>{ui("ui.m.skills.inherited.note")}</p>
                  <ul className={cx(s.panel, s.skills)} aria-labelledby="m-taller-herencia-titulo">
                    {inherited.map((k) => skillRow(k, k))}
                  </ul>
                </section>
              )}
              {!showAll && hidden > 0 && (
                <button
                  type="button"
                  id="m-taller-ver-ocultas"
                  className={s.showHidden}
                  onClick={() => setShowAll(true)}
                >
                  {ui("ui.m.skills.hidden", { n: hidden })}
                </button>
              )}
            </>
          ) : (
            <ul className={cx(s.panel, s.skills)} aria-label={ui("ui.m.skills")}>
              {skills.length === 0 && <li className={s.sk}>{ui("ui.m.skills.none")}</li>}
              {skills.map((skill) => skillRow(skill))}
            </ul>
          )
        ) : (
          <>
            {neutral && <p className={s.note}>{ui("ui.workshop.neutral")}</p>}
            <div className={s.hangar}>
              {state.hangar.map((id) => {
                const frame = content.getFrame(id);
                const maker = content.getManufacturer(frame.manufacturer);
                const on = plan.frameId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    id={`m-ala-${id}`}
                    className={cx(s.hcard, on && s.pickOn)}
                    style={{ "--c": maker.palette.primary, "--c2": maker.palette.secondary }}
                    onClick={() => update({ ...plan, frameId: id })}
                  >
                    <span className={s.livery} aria-hidden="true" />
                    <b>{gameText(frame.textKey)}</b>
                    <span>
                      {neutral
                        ? ui("ui.workshop.gesture", {
                            style: gameText(`style.${frame.style}`),
                            gesture: ui(`ui.flight.style.${GESTURE[frame.style]}`),
                          })
                        : gameText(`style.${frame.style}`)}
                    </span>
                    {id === state.equippedFrame && (
                      <span className={s.equipTag}>{ui("ui.hangar.equipped")}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {(error || report.blocked) && (
          <p className={s.warnbox} role="alert" id="m-taller-error">
            <Glyph name="warn" size={20} />
            {error
              ? ui(`ui.error.${error.kind}`)
              : report.tooMany
                ? ui("ui.workshop.order.tooMany", { max: MAX_WORKSHOP_OPS })
                : ui("ui.m.workshop.blocked")}
          </p>
        )}
      </div>
      <div className={s.foot}>
        <button type="button" className={cx(s.btn, s.back)} id="m-volver" onClick={onBack}>
          <Glyph name="back" size={20} weight={2.4} />
          <span>{ui("ui.m.back")}</span>
        </button>
        <button
          type="button"
          className={cx(s.btn, s.btnDark)}
          id="m-taller-confirmar"
          disabled={report.ops.length === 0 || report.blocked}
          onClick={(e) => {
            if (isRepeatTap(e)) return;
            onConfirm([...report.ops]);
          }}
        >
          {report.ops.length === 0
            ? ui("ui.m.workshop.empty")
            : ui("ui.workshop.confirm", { n: report.ops.length })}
        </button>
      </div>
    </div>
  );
}
