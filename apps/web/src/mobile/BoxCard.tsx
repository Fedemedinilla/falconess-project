import type { BlackBox } from "@falconess/schema";
import { gameText, gameTextOr, ui } from "../text/ui";
import { cx } from "../ui/cx";
import s from "./Mobile.module.css";

/** What a factor row gives, by its color (owner 2026-12-03, as Umamusume's sparks). */
export type FactorKind = "stat" | "aptitude" | "unique" | "skill";

const MAX_STARS = 3;

/** Filled stars, then the empty ones up to three; none for a factor without stars. */
function Stars({ n }: { n: number | undefined }) {
  if (n === undefined) return null;
  return (
    <span className={s.fxStars} data-stars={n}>
      <span className={s.fxStarOn}>{"★".repeat(n)}</span>
      <span className={s.fxStarOff}>{"★".repeat(Math.max(0, MAX_STARS - n))}</span>
    </span>
  );
}

type Row = { kind: FactorKind; label: string; stars?: number | undefined };

/** A box's factors as rows, in the order Umamusume shows them: stat, aptitudes, unique, skills. */
export function factorRows(box: BlackBox): Row[] {
  const f = box.factors;
  const rows: Row[] = [
    { kind: "stat", label: gameText(`stat.${f.stat.stat}`), stars: f.stat.stars },
    {
      kind: "aptitude",
      label: `${gameText(`position.${f.aptitude.key}`)} ${f.aptitude.letter}`,
      stars: f.aptitude.stars,
    },
  ];
  // a farming season's box (ADR-0020) carries its distance, with no stars
  if (f.distance !== undefined && box.charges !== undefined)
    rows.push({
      kind: "aptitude",
      label: `${ui(`ui.flight.distance.${f.distance.key}`)} ${f.distance.letter}`,
    });
  if (f.unique !== undefined)
    rows.push({
      kind: "unique",
      label: gameTextOr(`skill.${f.unique.skill}`, f.unique.skill),
      stars: f.unique.stars,
    });
  if (f.skillStars !== undefined)
    f.skills.forEach((id, i) => {
      rows.push({ kind: "skill", label: gameTextOr(`skill.${id}`, id), stars: f.skillStars?.[i] });
    });
  return rows;
}

const KIND_CLASS: Readonly<Record<FactorKind, string | undefined>> = {
  stat: s.fxStat,
  aptitude: s.fxApt,
  unique: s.fxUnique,
  skill: s.fxSkill,
};

/**
 * A black box read at a glance (owner 2026-12-03): one colored row per factor (blue a stat, pink
 * an aptitude, green the unique skill, grey a skill) with its stars on the right, and the parents
 * it carries under them. Phrasing content only, so it can sit inside a button.
 */
export function BoxFactors({ box }: { box: BlackBox }) {
  const ancestors = box.ancestors?.length ?? 0;
  return (
    <span className={s.fxList}>
      {factorRows(box).map((r) => (
        <span
          key={`${r.kind}:${r.label}`}
          className={cx(s.fx, KIND_CLASS[r.kind])}
          data-factor={r.kind}
        >
          <span className={s.fxL}>{r.label}</span>
          <Stars n={r.stars} />
        </span>
      ))}
      {ancestors > 0 && (
        <span className={s.fxMore}>{ui("ui.m.box.more.ancestors", { n: ancestors })}</span>
      )}
    </span>
  );
}
