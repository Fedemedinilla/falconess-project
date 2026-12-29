import type { TakeoffStyle } from "@falconess/race-view";
import type { PartType, Position, Style } from "@falconess/schema";
import { flightOf } from "@falconess/sim";
import { useEffect, useRef, useState } from "react";
import { useDetail } from "../app/explain";
import { useGame } from "../game/useGame";
import { gameBrief, uiAt } from "../text/brief";
import { formatFixed, formatInt, formatSigned } from "../text/format";
import { gameText, ui } from "../text/ui";
import { Button } from "../ui/Button";
import { cx } from "../ui/cx";
import { ExplainSwitch } from "../ui/ExplainSwitch";
import { Icon } from "../ui/Icon";
import type { IconName } from "../ui/icons";
import { Livery } from "../ui/Livery";
import { Panel } from "../ui/Panel";
import { Pill } from "../ui/Pill";
import { PositionMark } from "../ui/PositionMark";
import { scrollBehavior } from "../ui/useMedia";
import { workshopVigor } from "./model/actions";
import { describeActiveSkill, describeOp, describeSource } from "./model/describe";
import { raceFrame, wingsPosition } from "./model/position";
import {
  durabilityOf,
  emptyPlan,
  learnableSkills,
  MAX_WORKSHOP_OPS,
  PART_TYPE_ORDER,
  partOfType,
  planReport,
  type WorkshopPlan,
  withPart,
  workshopInput,
} from "./model/workshop";
import s from "./Workshop.module.css";

/** The takeoff gesture of each wing style on v3 (WINGS_V3N). */
const GESTURE: Record<Style, TakeoffStyle> = {
  dive: "lance",
  hover: "column",
  glide: "ramp",
  ground: "turbine",
};

export type WorkshopProps = {
  /** Back to the actions without spending the week. */
  onClose: () => void;
  /** The order went through (the week is spent). */
  onDone: () => void;
  /**
   * A goal race week: the race runs after the order, in the position chosen on the Turn screen's
   * card, else in the one of the wings she leaves the workshop with (ADR-0008).
   */
  race?: { readonly courseId: string; readonly position: Position | undefined } | undefined;
  className?: string | undefined;
};

/**
 * The workshop: everything chosen here goes as ONE workshop input when confirmed, and that input
 * is the week's action. Costs and limits are the sim's (model/workshop.ts); what the sim refuses
 * anyway comes back as a WorkshopError and is shown here.
 */
export function Workshop({ onClose, onDone, race, className }: WorkshopProps) {
  const { game, snap } = useGame();
  const run = snap.run;
  const state = run?.state;
  const [plan, setPlan] = useState<WorkshopPlan | undefined>(state && emptyPlan(state));
  const turn = state?.turn;
  const inputs = run?.inputs.length;
  const bodyRef = useRef<HTMLDivElement>(null);
  const [partsDetail, setPartsDetail] = useDetail("taller-piezas-explicacion");
  const [skillsDetail, setSkillsDetail] = useDetail("taller-habilidades-explicacion");

  // the panel replaces the button that opened it: the page goes to its top and focus moves in
  useEffect(() => {
    const body = bodyRef.current;
    body?.closest("section")?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    body?.focus({ preventScroll: true });
  }, []);

  // a new week (or an undo) starts a new plan
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on the week, not on every state
  useEffect(() => {
    if (state) setPlan(emptyPlan(state));
  }, [turn, inputs]);

  if (!run || !state || !plan) return null;
  const ctx = game.context();
  const content = ctx.content;
  const report = planReport(ctx, state, plan);
  const error = snap.error?.kind === "workshop" ? snap.error : undefined;

  const update = (next: WorkshopPlan) => {
    if (snap.error) game.clearError();
    setPlan(next);
  };
  const confirm = () => {
    if (report.ops.length === 0 || report.blocked) return;
    // v3 (ADR-0018): wings and skills are a visit, which spends no week, as on the phone
    const input = workshopInput(ctx.ruleset, report.ops, race?.position);
    if (game.act(input, run.inputs.length)) onDone();
  };

  const full = report.ops.length >= MAX_WORKSHOP_OPS;
  // the position of the race after the order: the one chosen, else the wings' it leaves her on
  const racePosition =
    race && (race.position ?? wingsPosition(content, raceFrame(ctx.ruleset, state, report.ops)));
  // v3 (ADR-0011): one neutral frame profile and no wear; the workshop is skills and the wings'
  // look (each style its gesture)
  const neutral = flightOf(ctx.ruleset)?.neutralFrames === true;
  const skills = learnableSkills(ctx, state);
  const builds: {
    key: string;
    icon: IconName;
    label: string;
    from: string;
    to: string;
    diff: number;
  }[] = [
    {
      key: "powerToWeight",
      icon: "framestat.powerToWeight",
      label: gameText("framestat.powerToWeight"),
      from: formatFixed(report.before.powerToWeight, 1000, 2),
      to: formatFixed(report.after.powerToWeight, 1000, 2),
      diff: report.after.powerToWeight - report.before.powerToWeight,
    },
    {
      key: "energy",
      icon: "framestat.energy",
      label: gameText("framestat.energy"),
      from: formatInt(report.before.energy),
      to: formatInt(report.after.energy),
      diff: report.after.energy - report.before.energy,
    },
    {
      key: "dissipation",
      icon: "framestat.dissipation",
      label: gameText("framestat.dissipation"),
      from: formatInt(report.before.dissipation),
      to: formatInt(report.after.dissipation),
      diff: report.after.dissipation - report.before.dissipation,
    },
    {
      key: "durability",
      icon: "framestat.durability",
      label: ui("ui.workshop.durabilityMax"),
      from: formatInt(report.before.durabilityMax),
      to: formatInt(report.after.durabilityMax),
      diff: report.after.durabilityMax - report.before.durabilityMax,
    },
    {
      key: "skills",
      icon: "skill",
      label: ui("ui.workshop.skillCap"),
      from: ui("ui.workshop.skillCap.value", {
        n: state.learnedSkills.length,
        cap: report.capNow,
      }),
      to: ui("ui.workshop.skillCap.value", { n: report.learnedAfter, cap: report.cap }),
      // no limit on both sides (ADR-0052) is no change, not Infinity − Infinity
      diff: report.cap === report.capNow ? 0 : report.cap - report.capNow,
    },
  ];

  return (
    <Panel
      title={ui("ui.screen.workshop.title")}
      icon="action.workshop"
      meta={ui("ui.workshop.meta", {
        n: report.ops.length,
        max: MAX_WORKSHOP_OPS,
        vigor: formatSigned(workshopVigor(ctx)),
      })}
      actions={
        <Button id="taller-volver" size="sm" variant="ghost" onClick={onClose}>
          {ui("ui.workshop.back")}
        </Button>
      }
      className={className}
      id="taller"
    >
      <div className={s.workshop} ref={bodyRef} tabIndex={-1}>
        <p className={s.lead}>{ui("ui.workshop.lead")}</p>
        {neutral && (
          <p className={s.hint} id="taller-alas-neutras">
            {ui("ui.workshop.neutral")}
          </p>
        )}

        {/* frame ------------------------------------------------------------------------------ */}
        <fieldset className={s.section}>
          <legend className={s.legend}>
            <Icon name="frame" />
            {ui("ui.workshop.frame")}
          </legend>
          <ul className={s.frames}>
            {state.hangar.map((id) => {
              const frame = content.getFrame(id);
              const maker = content.getManufacturer(frame.manufacturer);
              const d = durabilityOf(ctx, state, id);
              const checked = plan.frameId === id;
              return (
                <li key={id}>
                  <label
                    className={cx(s.frame, checked && s.checked)}
                    htmlFor={`taller-bastidor-${id}`}
                  >
                    <input
                      type="radio"
                      id={`taller-bastidor-${id}`}
                      name="taller-bastidor"
                      value={id}
                      checked={checked}
                      onChange={() => update({ ...plan, frameId: id })}
                      className={s.radio}
                    />
                    <Livery palette={maker.palette} size="sm" />
                    <span className={s.frameText}>
                      <span className={s.frameName}>{gameText(frame.textKey)}</span>
                      <span className={s.frameMeta}>
                        {neutral
                          ? ui("ui.workshop.gesture", {
                              style: gameText(`style.${frame.style}`),
                              gesture: ui(`ui.flight.style.${GESTURE[frame.style]}`),
                            })
                          : `${gameText(`style.${frame.style}`)} · ${ui("ui.frame.durability", { current: d.current, max: d.max })}`}
                      </span>
                    </span>
                    {id === state.equippedFrame && (
                      <Pill tone="accent">{ui("ui.hangar.equipped")}</Pill>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        {!neutral && (
          <>
            {/* parts ------------------------------------------------------------------------------ */}
            <fieldset className={cx(s.section, s.switched)}>
              <legend className={s.legend}>
                <Icon name="part" />
                {ui("ui.workshop.parts")}
              </legend>
              <ExplainSwitch
                id="taller-piezas-explicacion"
                detail={partsDetail}
                onChange={setPartsDetail}
                name={ui("ui.workshop.parts")}
                className={s.sectionSwitch}
              />
              <p className={s.hint}>{uiAt(partsDetail, "ui.workshop.parts.hint")}</p>
              <div className={s.parts}>
                {PART_TYPE_ORDER.map((type: PartType) => {
                  const chosen = partOfType(ctx, plan.parts, type);
                  const options = [...content.parts.values()].filter((p) => p.type === type);
                  const part = chosen === undefined ? undefined : content.getPart(chosen);
                  const selectId = `taller-pieza-${type}`;
                  return (
                    <div key={type} className={s.part}>
                      <label htmlFor={selectId} className={s.partLabel}>
                        {ui(`ui.part.${type}`)}
                      </label>
                      <select
                        id={selectId}
                        className={s.select}
                        value={chosen ?? ""}
                        onChange={(e) =>
                          update(
                            withPart(
                              ctx,
                              plan,
                              type,
                              e.target.value === "" ? undefined : e.target.value,
                            ),
                          )
                        }
                      >
                        <option value="">{ui("ui.workshop.parts.none")}</option>
                        {options.map((p) => (
                          <option key={p.id} value={p.id}>
                            {gameText(p.textKey)}
                          </option>
                        ))}
                      </select>
                      <p className={s.partDesc}>
                        {part
                          ? (partsDetail === "brief" && gameBrief(part.textKey)) ||
                            describeSource(part).join(" · ")
                          : ui("ui.workshop.parts.empty")}
                      </p>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            {/* build result ----------------------------------------------------------------------- */}
            <div className={s.section}>
              <p className={s.legend}>
                {ui("ui.workshop.build", {
                  frame: gameText(content.getFrame(plan.frameId).textKey),
                })}
              </p>
              <table className={s.build}>
                <caption className="visually-hidden">{ui("ui.workshop.build.caption")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{ui("ui.workshop.build.stat")}</th>
                    <th scope="col">{ui("ui.workshop.build.now")}</th>
                    <th scope="col">{ui("ui.workshop.build.after")}</th>
                  </tr>
                </thead>
                <tbody>
                  {builds.map((b) => (
                    <tr key={b.key}>
                      <th scope="row">
                        <Icon name={b.icon} />
                        {b.label}
                      </th>
                      <td>{b.from}</td>
                      <td className={cx(b.diff > 0 && s.up, b.diff < 0 && s.down)}>{b.to}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {report.rerollsFrame && <p className={s.hint}>{ui("ui.workshop.build.reroll")}</p>}
            </div>

            {/* repair ----------------------------------------------------------------------------- */}
            <div className={s.section}>
              <label className={s.check} htmlFor="taller-reparar">
                <input
                  type="checkbox"
                  id="taller-reparar"
                  checked={plan.repair}
                  disabled={!plan.repair && report.durability.current >= report.durability.max}
                  onChange={(e) => update({ ...plan, repair: e.target.checked })}
                />
                <Icon name="framestat.durability" />
                <span>
                  {report.durability.current >= report.durability.max && !plan.repair
                    ? ui("ui.workshop.repair.full", {
                        frame: gameText(content.getFrame(plan.frameId).textKey),
                      })
                    : report.rerollsFrame
                      ? ui("ui.workshop.repair.reroll", {
                          frame: gameText(content.getFrame(plan.frameId).textKey),
                          from: report.durability.current,
                        })
                      : ui("ui.workshop.repair", {
                          frame: gameText(content.getFrame(plan.frameId).textKey),
                          from: report.durability.current,
                          to: report.durability.max,
                        })}
                </span>
              </label>
            </div>
          </>
        )}

        {/* skills ----------------------------------------------------------------------------- */}
        <fieldset className={cx(s.section, s.switched)}>
          <legend className={s.legend}>
            <Icon name="skill" />
            {ui("ui.workshop.skills")}
          </legend>
          <ExplainSwitch
            id="taller-habilidades-explicacion"
            detail={skillsDetail}
            onChange={setSkillsDetail}
            name={ui("ui.workshop.skills")}
            className={s.sectionSwitch}
          />
          <p className={s.hint}>
            {uiAt(skillsDetail, "ui.workshop.skills.hint", {
              points: state.skillPoints,
              left: report.skillPointsLeft,
              n: report.learnedAfter,
              cap: report.cap,
            })}
          </p>
          {report.overCap && (
            <p className={s.warn} role="alert">
              {ui("ui.workshop.skills.overCap", { n: report.learnedAfter, cap: report.cap })}
            </p>
          )}
          <ul className={s.skills}>
            {skills.map((skill) => {
              const checked = plan.learn.includes(skill.id);
              const affordable = report.skillPointsLeft >= skill.cost;
              // ADR-0028 §7: a gold takes its white's place, it needs no room
              const room = skill.upgradeOf !== undefined || report.learnedAfter < report.cap;
              const disabled = !checked && (!affordable || !room || full);
              const id = `taller-habilidad-${skill.id}`;
              // why it cannot be added, said instead of graying the text out
              const reason = !disabled
                ? undefined
                : !affordable
                  ? ui("ui.workshop.skills.short", { n: skill.cost - report.skillPointsLeft })
                  : !room
                    ? ui("ui.workshop.skills.noRoom")
                    : ui("ui.workshop.skills.orderFull");
              return (
                <li key={skill.id}>
                  <label
                    className={cx(s.skill, checked && s.checked, disabled && s.off)}
                    htmlFor={id}
                  >
                    <input
                      type="checkbox"
                      id={id}
                      checked={checked}
                      disabled={disabled}
                      onChange={(e) =>
                        update({
                          ...plan,
                          learn: e.target.checked
                            ? [...plan.learn, skill.id]
                            : plan.learn.filter((k) => k !== skill.id),
                        })
                      }
                    />
                    <span className={s.skillName}>{gameText(skill.textKey)}</span>
                    <span className={s.skillCost}>
                      {ui("ui.workshop.skills.cost", { cost: skill.cost })}
                      {reason && <span className={s.skillReason}>{reason}</span>}
                    </span>
                    <span className={s.skillDesc}>
                      {(skillsDetail === "brief" && gameBrief(skill.textKey)) ||
                        describeActiveSkill(skill)}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        {/* order ------------------------------------------------------------------------------ */}
        <div className={s.order}>
          <p className={s.legend}>{ui("ui.workshop.order")}</p>
          {report.ops.length === 0 ? (
            <p className={s.hint}>{ui("ui.workshop.order.empty")}</p>
          ) : (
            <ol className={s.ops}>
              {report.ops.map((op, i) => (
                // ops repeat (two rerolls of one frame); their order is the input's
                // biome-ignore lint/suspicious/noArrayIndexKey: the order is the input
                <li key={i}>{describeOp(ctx, op)}</li>
              ))}
            </ol>
          )}
          {report.tooMany && (
            <p className={s.warn} role="alert">
              {ui("ui.workshop.order.tooMany", { max: MAX_WORKSHOP_OPS })}
            </p>
          )}
          {error && (
            <p className={s.error} role="alert">
              {ui("ui.error.workshop")}
              <code className={s.detail}>{error.detail}</code>
            </p>
          )}
          {race && racePosition && (
            <p className={s.race} id="taller-carrera">
              <PositionMark position={racePosition} />
              {ui("ui.workshop.race", {
                course: gameText(content.getCourse(race.courseId).textKey),
                position: gameText(`position.${racePosition}`),
              })}
            </p>
          )}
          <div className={s.buttons}>
            <Button id="taller-descartar" variant="ghost" onClick={onClose}>
              {ui("ui.workshop.discard")}
            </Button>
            <Button
              id="taller-confirmar"
              variant="primary"
              disabled={report.ops.length === 0 || report.blocked}
              onClick={confirm}
            >
              {ui("ui.workshop.confirm", { n: report.ops.length })}
            </Button>
          </div>
        </div>
      </div>
    </Panel>
  );
}
