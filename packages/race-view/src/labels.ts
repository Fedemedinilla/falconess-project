import type { ContentIndex, Position, RaceEntry, SegmentType, Style } from "@falconess/schema";
import type { AdviceStat } from "./advice.js";
import { type SkillTier, skillTier } from "./flight-skill.js";

/** A manufacturer's livery (content `palette`): the identity of its frames and runners. */
export type Livery = { readonly primary: string; readonly secondary: string };

/**
 * What a race view needs that is not in the RaceLog: game names and liveries come from content,
 * never from code. Ids content does not know (the 3.4 fixtures: `fixture-neutral`, manufacturer
 * `none`) are shown as they are, without a livery.
 */
export type RaceLabels = {
  courseName(courseId: string): string;
  /** Falconess name when the entry has one, else its runnerId (rivals, fixtures). */
  runnerName(entry: RaceEntry): string;
  frameName(frameId: string): string;
  manufacturerName(manufacturerId: string): string;
  styleName(style: Style): string;
  /** A race position's name (ADR-0008): Punta, Pelotón, Acecho, Remate. */
  positionName(position: Position): string;
  segmentName(type: SegmentType): string;
  skillName(skillId: string): string;
  /** What a tip points to (advice.ts): a stat's name, or the workshop's. */
  adviceStatName(stat: AdviceStat): string;
  /** The manufacturer's palette; undefined for one content does not know. */
  livery(manufacturerId: string): Livery | undefined;
  /** How a skill shows in the flight replay (F-7d): white, gold, unique or inherited. */
  skillTier(skillId: string): SkillTier;
  /** Her escudería's palette (the Falconess's sponsor), for her unique's glow; undefined if none. */
  sponsorLivery(falconessId: string): Livery | undefined;
};

export function contentLabels(content: ContentIndex): RaceLabels {
  const named = (map: ReadonlyMap<string, { textKey: string }>, id: string): string => {
    const item = map.get(id);
    return item ? content.t(item.textKey) : id;
  };
  return {
    // a v3 catalogue track lives outside the index (ADR-0011 §6) but has its name in the text
    courseName: (id) =>
      content.courses.has(id) || !content.text.has(`course.${id}`)
        ? named(content.courses, id)
        : content.t(`course.${id}`),
    runnerName: (entry) =>
      entry.falconessId === null ? entry.runnerId : named(content.falconess, entry.falconessId),
    frameName: (id) => named(content.frames, id),
    manufacturerName: (id) => named(content.manufacturers, id),
    styleName: (style) => content.t(`style.${style}`),
    positionName: (position) => content.t(`position.${position}`),
    segmentName: (type) => content.t(`segment.${type}`),
    skillName: (id) => named(content.skills, id),
    adviceStatName: (stat) => content.t(stat === "workshop" ? "action.workshop" : `stat.${stat}`),
    livery: (id) => content.manufacturers.get(id)?.palette,
    skillTier: (id) => skillTier(content, id),
    sponsorLivery: (id) => {
      const sponsor = content.falconess.get(id)?.sponsor;
      return sponsor === undefined ? undefined : content.manufacturers.get(sponsor)?.palette;
    },
  };
}
