import type { BlackBox, StatName } from "@falconess/schema";
import { STAT_NAMES } from "@falconess/schema";
import { type SimContext, skillAvailable, uniqueSkillsOf } from "@falconess/sim";
import { boxText } from "../../mobile/boxText";
import { ui } from "../../text/ui";
import { type GmBoxOrder, gmBox } from "../boxes";
import s from "./Creator.module.css";
import { nameOf, positionName, skillName, statName, tx } from "./text";

type Stars = 1 | 2 | 3;
const STARS: readonly Stars[] = [1, 2, 3];
const starsOf = (n: number | undefined): Stars => (n === 1 ? 1 : n === 2 ? 2 : 3);

const HAND = "mano";
const isHand = (b: BlackBox | null) => b?.id.startsWith("gm-") === true && b.seed === `gm-${HAND}`;

/** The order that makes a box again: its fields are the box's own, so nothing is kept twice. */
function orderOf(b: BlackBox): GmBoxOrder {
  const f = b.factors;
  return {
    falconessId: b.falconessId,
    grade: b.grade,
    stat: f.stat.stat,
    stars: starsOf(f.stat.stars),
    skills: f.skills.map((id, i) => ({ id, stars: starsOf(f.skillStars?.[i] ?? 1) })),
    unique: f.unique !== undefined,
    uniqueStars: starsOf(f.unique?.stars),
    grandparents: b.ancestors?.length === 2 ? 2 : b.ancestors?.length === 1 ? 1 : 0,
    charges: 2,
    tag: HAND,
  };
}

/** One of her two parent boxes: a kept one, a test one, or one made here with its stars. */
export function ParentPicker({
  ctx,
  n,
  value,
  onChange,
  kept,
  test,
  avoid,
}: {
  ctx: SimContext;
  n: 1 | 2;
  value: BlackBox | null;
  onChange: (b: BlackBox | null) => void;
  kept: readonly BlackBox[];
  test: readonly BlackBox[];
  /** Whose boxes cannot go here: her own and the other parent's. */
  avoid: readonly string[];
}) {
  const id = `pvp-padre-${n}`;
  const hand = isHand(value);
  const listed = [...kept, ...test].find((b) => b.id === value?.id);
  const choose = (v: string) => {
    if (v === "") return onChange(null);
    if (v !== HAND) return onChange([...kept, ...test].find((b) => b.id === v) ?? value);
    const falconessId =
      [...ctx.content.falconess.keys()].find((f) => !avoid.includes(f)) ?? "peregrina";
    onChange(
      gmBox(ctx, {
        falconessId,
        grade: "S",
        stat: "agility",
        stars: 3,
        skills: [],
        unique: false,
        grandparents: 0,
        charges: 2,
        tag: HAND,
      }),
    );
  };
  const option = (b: BlackBox) => (
    <option key={b.id} value={b.id}>
      {nameOf(b.falconessId)} · {boxText(b)}
    </option>
  );
  return (
    <fieldset className={s.box} id={id}>
      <legend>{tx("parent", { n })}</legend>
      <select
        id={`${id}-caja`}
        aria-label={tx("parent", { n })}
        value={value === null ? "" : hand ? HAND : value.id}
        onChange={(e) => choose(e.currentTarget.value)}
      >
        <option value="">{tx("parent.none")}</option>
        <option value={HAND}>{tx("parent.hand")}</option>
        {value !== null && !hand && listed === undefined && (
          <option value={value.id}>{tx("parent.current")}</option>
        )}
        {kept.length > 0 && <optgroup label={tx("parent.kept")}>{kept.map(option)}</optgroup>}
        <optgroup label={tx("parent.test")}>{test.map(option)}</optgroup>
      </select>
      {value !== null && !hand && (
        <p className={s.hint}>
          <b>{nameOf(value.falconessId)}</b> · {boxText(value)}
        </p>
      )}
      {value !== null && hand && (
        <HandBox ctx={ctx} id={id} box={value} avoid={avoid} onChange={onChange} />
      )}
    </fieldset>
  );
}

function StarSelect({
  id,
  label,
  value,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  value: Stars;
  onChange: (n: Stars) => void;
  disabled?: boolean;
}) {
  return (
    <select
      id={id}
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(starsOf(Number(e.currentTarget.value)))}
    >
      {STARS.map((k) => (
        <option key={k} value={k}>
          {"★".repeat(k)}
        </option>
      ))}
    </select>
  );
}

function HandBox({
  ctx,
  id,
  box,
  avoid,
  onChange,
}: {
  ctx: SimContext;
  id: string;
  box: BlackBox;
  avoid: readonly string[];
  onChange: (b: BlackBox) => void;
}) {
  const order = orderOf(box);
  const set = (patch: Partial<GmBoxOrder>) => onChange(gmBox(ctx, { ...order, ...patch }));
  const generic = [...ctx.content.skills.values()].filter(
    (k) => k.kind === "active" && k.uniqueTo === undefined && skillAvailable(ctx, k.id),
  );
  const unique = uniqueSkillsOf(ctx, ctx.content.getFalconess(box.falconessId))[0];
  const setSkill = (i: number, skill: { id: string; stars: Stars } | undefined) => {
    const next = [...order.skills];
    if (skill === undefined) next.splice(i, 1);
    else next[i] = skill;
    set({ skills: next });
  };
  const { aptitude, distance } = box.factors;
  // one more row than she has skills, up to three
  const rows = Array.from({ length: Math.min(3, order.skills.length + 1) }, (_, i) => i);
  return (
    <div className={s.hand}>
      <label htmlFor={`${id}-falconess`}>{tx("parent.falconess")}</label>
      <select
        id={`${id}-falconess`}
        className={s.wide}
        value={box.falconessId}
        onChange={(e) => set({ falconessId: e.currentTarget.value })}
      >
        {[...ctx.content.falconess.keys()]
          .filter((f) => f === box.falconessId || !avoid.includes(f))
          .map((f) => (
            <option key={f} value={f}>
              {nameOf(f)}
            </option>
          ))}
      </select>
      <label htmlFor={`${id}-stat`}>{tx("parent.stat")}</label>
      <select
        id={`${id}-stat`}
        value={order.stat}
        onChange={(e) => {
          const stat: StatName | undefined = STAT_NAMES.find((x) => x === e.currentTarget.value);
          if (stat !== undefined) set({ stat });
        }}
      >
        {STAT_NAMES.map((x) => (
          <option key={x} value={x}>
            {statName(x)}
          </option>
        ))}
      </select>
      <StarSelect
        id={`${id}-stat-estrellas`}
        label={`${tx("parent.stars")}: ${tx("parent.stat")}`}
        value={order.stars}
        onChange={(stars) => set({ stars, uniqueStars: order.uniqueStars ?? stars })}
      />
      {rows.map((i) => {
        const here = order.skills[i];
        const label = tx("parent.skill", { n: i + 1 });
        return (
          <div className={s.row} key={i}>
            <label htmlFor={`${id}-habilidad-${i + 1}`}>{label}</label>
            <select
              id={`${id}-habilidad-${i + 1}`}
              value={here?.id ?? ""}
              onChange={(e) => {
                const v = e.currentTarget.value;
                setSkill(i, v === "" ? undefined : { id: v, stars: here?.stars ?? 3 });
              }}
            >
              <option value="">{tx("parent.noskill")}</option>
              {generic
                .filter((k) => k.id === here?.id || order.skills.every((o) => o.id !== k.id))
                .map((k) => (
                  <option key={k.id} value={k.id}>
                    {skillName(k.id)}
                  </option>
                ))}
            </select>
            <StarSelect
              id={`${id}-habilidad-${i + 1}-estrellas`}
              label={`${tx("parent.stars")}: ${label}`}
              value={here?.stars ?? 3}
              disabled={here === undefined}
              onChange={(stars) => here !== undefined && setSkill(i, { id: here.id, stars })}
            />
          </div>
        );
      })}
      <label htmlFor={`${id}-unica`}>{tx("parent.unique")}</label>
      <select
        id={`${id}-unica`}
        value={order.unique ? "si" : ""}
        onChange={(e) => set({ unique: e.currentTarget.value === "si" })}
      >
        <option value="">{tx("parent.nounique")}</option>
        {unique !== undefined && <option value="si">{skillName(unique)}</option>}
      </select>
      <StarSelect
        id={`${id}-unica-estrellas`}
        label={`${tx("parent.stars")}: ${tx("parent.unique")}`}
        value={order.uniqueStars ?? 3}
        disabled={!order.unique}
        onChange={(uniqueStars) => set({ uniqueStars })}
      />
      <label htmlFor={`${id}-abuelas`}>{tx("parent.grandparents")}</label>
      <select
        id={`${id}-abuelas`}
        value={order.grandparents}
        onChange={(e) => {
          const v = e.currentTarget.value;
          set({ grandparents: v === "2" ? 2 : v === "1" ? 1 : 0 });
        }}
      >
        {[0, 1, 2].map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
      <p className={s.hint}>
        {tx("parent.position", {
          position: positionName(aptitude.key),
          distance: distance === undefined ? "" : ui(`ui.flight.distance.${distance.key}`),
        })}
      </p>
    </div>
  );
}
