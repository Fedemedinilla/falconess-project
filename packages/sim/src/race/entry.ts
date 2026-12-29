import { clamp, floorDiv, toPermille } from "@falconess/rng";
import type {
  ContentIndex,
  Course,
  Distance,
  EntryInput,
  Position,
  RaceEntry,
  RaceSkill,
  RaceStats,
  Slug,
} from "@falconess/schema";
import { DEFAULT_POSITION, STAT_NAMES } from "@falconess/schema";
import { resolveFrameBuild } from "../frame-build.js";
import type { Ruleset } from "../rulesets/index.js";
import { effectiveStats } from "../stats.js";
import { distanceOfLength, flightOf } from "./flight.js";
import { compileTraits, statDeltas } from "./modifiers.js";
import { strengthen, widePm } from "./wide.js";

/**
 * ADR-0020 §4: the id a skill races as for `falconessId`. Another Falconess's unique runs as its
 * inherited version (`inheritOf`, 60 % of the effect, docs/formulas.md); her own unique, a generic
 * skill, an inherited version, a unique without one, or any skill of a runner without a
 * Falconess (a neutral fixture) stay as they are.
 */
export function raceSkillId(content: ContentIndex, falconessId: string | null, id: Slug): Slug {
  const skill = content.getSkill(id);
  if (falconessId === null || skill.uniqueTo === undefined || skill.uniqueTo === falconessId)
    return id;
  for (const s of content.skills.values()) if (s.inheritOf === id) return s.id;
  return id;
}

/**
 * Freeze one active skill for the race (docs/race-engine.md 3.2). Content decimals become ‰ or
 * milli-units here, with `toPermille` as the only rounding: `positionRange` → ‰; `heatAbove`,
 * `energyBelow`, `energyRefund`, `heatCool` × 1000; `speed` m/s → mm/s; `accel` m/s² → mm/s²;
 * `activationBase` → ‰. A passive id throws. `uniqueTo` is copied, not checked (freezeEntry
 * checks it), so the batch can measure a unique skill on a neutral fixture. `disabled` is false.
 */
export function freezeSkill(content: ContentIndex, id: Slug): RaceSkill {
  const skill = content.getSkill(id);
  if (skill.kind !== "active") throw new Error(`skill "${id}" is passive: it never enters a race`);
  const { trigger: tr, effect: ef } = skill;
  return {
    id: skill.id,
    uniqueTo: skill.uniqueTo ?? null,
    activationBasePm: toPermille(skill.activationBase),
    trigger: {
      phase: tr.phase,
      segment: tr.segment ?? null,
      posLoPm: tr.positionRange ? toPermille(tr.positionRange[0]) : null,
      posHiPm: tr.positionRange ? toPermille(tr.positionRange[1]) : null,
      heatAboveMilli: tr.heatAbove !== undefined ? tr.heatAbove * 1000 : null,
      energyBelowMilli: tr.energyBelow !== undefined ? tr.energyBelow * 1000 : null,
      once: tr.once,
    },
    effect: {
      speedMms: toPermille(ef.speed),
      accelMms2: toPermille(ef.accel),
      energyRefundMilli: ef.energyRefund * 1000,
      heatCoolMilli: ef.heatCool * 1000,
      durabilityGuard: ef.durabilityGuard,
      durationTicks: ef.durationTicks,
    },
    disabled: false,
  };
}

/** Plain string order ("id order", 0.1); never locale-dependent. */
export function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** `clamp(stat + delta, 1, R.maxEffectiveStat)` per stat (3.1 step 3). */
export function addStatDeltas(ruleset: Ruleset, stats: RaceStats, delta: RaceStats): RaceStats {
  const out = { ...stats };
  for (const k of STAT_NAMES) out[k] = clamp(stats[k] + delta[k], 1, ruleset.race.maxEffectiveStat);
  return out;
}

/** `RaceSkillEffect.durationTicks` max: a longer stretched skill is a content error, not a clamp. */
const MAX_SKILL_TICKS = 600;

/** ADR-0028 §7: whether an active's position and distance conditions let it enter this race. */
export function firesIn(
  trigger: {
    readonly runningPosition?: Position | undefined;
    readonly distance?: Distance | undefined;
  },
  position: Position,
  distance: Distance,
): boolean {
  return (
    (trigger.runningPosition === undefined || trigger.runningPosition === position) &&
    (trigger.distance === undefined || trigger.distance === distance)
  );
}

/**
 * ADR-0028 §7 (v5, `ruleset.skills`): the frozen actives that enter this race. A skill whose
 * `runningPosition` is not the race position, or whose `distance` is not the course's, stays out;
 * the rest last `floor(ticks × length / durationRefM)`, at least 1 tick, at most 600 (a longer one
 * throws). Activation slots follow the kept skills' id order, so a dropped skill shifts the slots
 * of the ones after it (deterministic). Without `ruleset.skills` (v1-v4) the
 * skills pass unchanged.
 */
export function skillsForRace(
  ruleset: Ruleset,
  content: ContentIndex,
  skills: readonly RaceSkill[],
  position: Position,
  lengthMm: number,
): RaceSkill[] {
  const K = ruleset.skills;
  if (K === undefined) return [...skills];
  const F = flightOf(ruleset);
  if (F === null)
    throw new Error(`ruleset ${ruleset.version}: skill conditions need flight constants`);
  const distance = distanceOfLength(F, lengthMm);
  const out: RaceSkill[] = [];
  for (const s of skills) {
    const skill = content.getSkill(s.id);
    if (skill.kind !== "active") continue;
    if (!firesIn(skill.trigger, position, distance)) continue;
    const ticks = s.effect.durationTicks;
    // a lasting skill stays lasting on a short course (0 ticks would make it instant)
    const durationTicks =
      ticks === 0 ? 0 : Math.max(1, floorDiv(ticks * lengthMm, K.durationRefM * 1000));
    if (durationTicks > MAX_SKILL_TICKS)
      throw new Error(
        `skill "${s.id}" lasts ${durationTicks} ticks on ${lengthMm / 1000} m, over ${MAX_SKILL_TICKS}`,
      );
    out.push({ ...s, effect: { ...s.effect, durationTicks } });
  }
  return out;
}

/**
 * Freeze one runner for a race on `course` (docs/race-engine.md 3.1; content side, outside the
 * pure race): frame build, the race position (the input's, else the default of the frame's style,
 * ADR-0008), effective stats with that position's letter, `falconess-stat` deltas, id-sorted frozen actives, compiled traits and starting durability.
 * Always writes the frame manufacturer's rule; only the fixtures of 3.4 write "none". The course
 * stays in the signature of 23 but no longer changes the entry (ADR-0007 removed its biome).
 */
export function freezeEntry(
  ruleset: Ruleset,
  content: ContentIndex,
  input: EntryInput,
  course: Course,
  laneIndex: number,
): RaceEntry {
  const lanes = ruleset.race.maxRunners;
  if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex >= lanes)
    throw new Error(`laneIndex ${laneIndex} outside 0..${lanes - 1}`);

  // 1. frame build (telemetry PW cap, power-cap, clamps)
  const fb0 = resolveFrameBuild(
    content,
    input.frameId,
    input.parts,
    input.quirks,
    ruleset.race.telemetryPowerCap,
  );
  const frame = content.getFrame(input.frameId);
  // v3 (owner 2026-11-08): wings lose their stats. Every frame races on the neutral profile,
  // with no manufacturer rule, no frame passive and no part or quirk effect; the only passive is
  // the Falconess's own (her signature frame's, now her skill). The style stays: it is the gesture.
  const F = flightOf(ruleset);
  const neutral = F !== null && F.neutralFrames;
  // ADR-0037: only in the rulesets her passive's skill lists (absent: every ruleset), so a passive
  // added for v5 leaves the v3 and v4 entries, and their saved seasons, as they were
  const listed =
    neutral && input.falconessId !== null
      ? (content.getFalconess(input.falconessId).passive ?? null)
      : null;
  const runsHere = (id: string) => {
    const rs = content.getPassive(id).rulesets;
    return rs === undefined || rs.includes(ruleset.version);
  };
  const ownPassive = listed !== null && runsHere(listed) ? listed : null;
  const fb = neutral
    ? {
        ...fb0,
        rule: "none" as const,
        powerToWeight: F.neutralFrame.powerToWeight,
        energy: F.neutralFrame.energy,
        dissipation: F.neutralFrame.dissipation,
        durabilityMax: F.neutralFrame.durability,
        modifiers: ownPassive !== null ? content.getPassive(ownPassive).modifiers : [],
        parts: [],
        quirks: [],
      }
    : fb0;

  // 2. effective stats: mood on all five, the race position's letter on intelligence (ADR-0008)
  const position = input.position ?? DEFAULT_POSITION[fb.style];
  const eff = effectiveStats(
    ruleset,
    input.baseStats,
    input.mood,
    input.positionAptitude,
    position,
  );

  // 3. falconess-stat deltas after step 2, clamped to [1, maxEffectiveStat]
  const stats = addStatDeltas(ruleset, eff, statDeltas(fb.modifiers));

  // 4. skills: actives only, uniqueTo must match (another's unique runs as its inherited
  // version, ADR-0020 §4), deduplicated, id order; at most maxSkills enter this race
  const ids = [
    ...new Set(input.learnedSkills.map((id) => raceSkillId(content, input.falconessId, id))),
  ].sort(compareIds);
  const skills0 = ids.map((id) => {
    const s = freezeSkill(content, id);
    const inherited = content.getSkill(id).inheritOf !== undefined;
    if (s.uniqueTo !== null && s.uniqueTo !== input.falconessId && !inherited)
      throw new Error(`${input.runnerId}: skill "${id}" is unique to "${s.uniqueTo}"`);
    return s;
  });
  const lengthMm = course.segments.reduce((a, sg) => a + sg.length, 0) * 1000;
  // ADR-0054: how strong they are counts every skill she learned, also those that stay out here
  const pm = input.wideRepertoire === true ? widePm(ruleset, ids.length) : 1000;
  const skills = skillsForRace(ruleset, content, skills0, position, lengthMm).map((s) =>
    strengthen(s, pm),
  );
  if (skills.length > ruleset.race.maxSkills)
    throw new Error(
      `${input.runnerId}: ${skills.length} actives, at most ${ruleset.race.maxSkills} per race`,
    );

  // 5. traits; 6. starting durability
  const traits0 = compileTraits(fb.modifiers);
  // ADR-0009 (v3 with skillFlight): the passive's flight effect becomes the dive trait
  const passiveId = neutral ? ownPassive : (frame.passive ?? null);
  const flight =
    F !== null && F.skillFlight && passiveId !== null
      ? content.getPassive(passiveId).flight
      : undefined;
  // trim (owner 2026-11-09): with skillFlightDistance the passive's ‰ is the course distance's
  const skillPm =
    flight === undefined
      ? 0
      : F !== null && F.skillFlightDistance && flight.diveVPmDistance !== undefined
        ? flight.diveVPmDistance[distanceOfLength(F, lengthMm)]
        : flight.diveVPm;
  const traits =
    flight !== undefined && skillPm > 0
      ? { ...traits0, diveSkill: { fromBand: flight.diveFromBand, pm: skillPm } }
      : traits0;
  const durabilityStart =
    F !== null && F.noWear
      ? fb.durabilityMax
      : Math.min(fb.durabilityMax, input.durability ?? fb.durabilityMax);

  // v3 (owner 2026-11-09): the letter of this course's distance, only with the letters on
  const distanceLetter =
    F !== null && F.distanceLetters && input.distanceAptitude !== undefined
      ? input.distanceAptitude[distanceOfLength(F, lengthMm)]
      : undefined;

  return {
    runnerId: input.runnerId,
    kind: input.kind,
    falconessId: input.falconessId,
    laneIndex,
    frameId: fb.frameId,
    manufacturer: fb.manufacturer,
    rule: fb.rule,
    style: fb.style,
    position,
    passive: passiveId,
    parts: [...fb.parts],
    quirks: [...fb.quirks],
    mood: input.mood,
    positionAptitude: input.positionAptitude[position],
    ...(distanceLetter !== undefined ? { distanceAptitude: distanceLetter } : {}),
    stats,
    powerToWeight: fb.powerToWeight,
    energy: fb.energy,
    dissipation: fb.dissipation,
    durabilityMax: fb.durabilityMax,
    durabilityStart,
    skills,
    traits,
  };
}
