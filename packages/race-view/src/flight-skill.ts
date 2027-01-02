import type { ContentIndex, RaceLog } from "@falconess/schema";
import type { FlightTrack } from "./flight-view.js";

/**
 * The skills the flight replay stops on (F-7d, owner 2026-12-11): every activation in the log,
 * when it takes effect and how it shows. The race does not change; the page only reads the log's
 * `skill` events and content. A white skill and a gold one stop the same (≈ 0,6 s, the gold with a
 * golden glow); a unique ≈ 1 s with her escudería's color; an inherited unique glows like a unique
 * and stops like a white one. Only the player's skills stop the replay; rivals glow without it.
 */
export type SkillTier = "white" | "gold" | "unique" | "inherited";

export type SkillMoment = {
  /** The row it takes effect: its tick, or when it was released after being held in the air. */
  tick: number;
  /** The row it fired at: before `tick` when it was held in the air. */
  fired: number;
  lane: number;
  skillId: string;
  tier: SkillTier;
};

/** How a skill shows: its content says whether it is a unique, an inherited one or a gold. */
export function skillTier(content: ContentIndex, skillId: string): SkillTier {
  const skill = content.skills.get(skillId);
  if (skill === undefined) return "white";
  if (skill.inheritOf !== undefined) return "inherited";
  if (skill.uniqueTo !== undefined) return "unique";
  if (skill.upgradeOf !== undefined) return "gold";
  return "white";
}

/** Every activation of the race, in row order (then lane). */
export function skillMoments(log: RaceLog, tierOf: (skillId: string) => SkillTier): SkillMoment[] {
  const out: SkillMoment[] = [];
  for (const e of log.events ?? []) {
    if (e.kind !== "skill") continue;
    out.push({
      tick: e.tick + (e.heldTicks ?? 0),
      fired: e.tick,
      lane: e.lane,
      skillId: e.skillId,
      tier: tierOf(e.skillId),
    });
  }
  return out.sort((a, b) => a.tick - b.tick || a.lane - b.lane);
}

/**
 * It takes effect with the impact of her dive: a skill held in the air is let go as she lands. In
 * the pixel view the race stops there for the impact, not for the skill (owner 2027-01-02).
 */
export function withImpact(m: SkillMoment, track: FlightTrack | undefined): boolean {
  if (m.lane !== track?.lane) return false;
  return track.events.some(
    (e) => e.kind === "dive" && (m.tick === e.tick || m.tick === e.tick + 1),
  );
}

/**
 * The moments as the pixel view says them: one let go at her impact, on the way down, at the row it
 * fired or the one she folded her wings at if she was still holding it.
 */
export function saidInTheAir(
  moments: readonly SkillMoment[],
  tracks: readonly FlightTrack[],
): SkillMoment[] {
  return moments.map((m) => {
    const track = tracks[m.lane];
    if (!withImpact(m, track)) return m;
    const down = track?.events.filter((e) => e.kind === "diveStart" && e.tick <= m.tick).at(-1);
    return { ...m, tick: Math.max(m.fired, down?.tick ?? 0) };
  });
}

/** Seconds of wall time the replay stops for a skill of the player: unique, and the others. */
export type SkillStop = { readonly skill: number; readonly unique: number };

/** Normal pace (owner 2026-12-09): ≈ 0,6 s for a white or gold, ≈ 1 s for her unique. */
export const SKILL_STOP: SkillStop = { skill: 0.6, unique: 1 };

/** The stop of one moment: a unique's own, the rest (an inherited unique too) the short one. */
export function stopFor(m: SkillMoment, stop: SkillStop): number {
  return m.tier === "unique" ? stop.unique : stop.skill;
}

/**
 * The player's moment between two rows (`from` excluded, `to` included) the replay stops on: the
 * one with the longest stop, the earliest if two tie. Null when none falls there.
 */
export function stopBetween(
  moments: readonly SkillMoment[],
  lane: number,
  from: number,
  to: number,
  stop: SkillStop,
): SkillMoment | null {
  let best: SkillMoment | null = null;
  for (const m of moments) {
    if (m.lane !== lane || m.tick <= from || m.tick > to) continue;
    if (best === null || stopFor(m, stop) > stopFor(best, stop)) best = m;
  }
  return best;
}

/** Rows a skill's glow lasts on the stage (≈ 0,8 s of race at ×1). */
export const GLOW_ROWS = 12;

/** The moments glowing at `row`, the latest per lane. */
export function glowingAt(moments: readonly SkillMoment[], row: number): Map<number, SkillMoment> {
  const out = new Map<number, SkillMoment>();
  for (const m of moments) if (row >= m.tick && row < m.tick + GLOW_ROWS) out.set(m.lane, m);
  return out;
}
