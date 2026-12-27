import { z } from "zod";
import { ContentError, type ContentIndex } from "./content-index.js";
import { Aptitude, RulesetVersion, Slug, StatName } from "./core.js";
import { Course } from "./course.js";
import { type Falconess, Growth, Repertoire, SeasonGoal } from "./falconess.js";

/**
 * One stat a track asks for, as a letter (owner 2026-11-10: what a track asks is shown with
 * letters, never with numbers). Derived from engine measurements by `pnpm content:track-demands`
 * (docs/formulas.md «Lo que pide una pista»).
 */
export const TrackDemand = z.strictObject({ stat: StatName, letter: Aptitude });
export type TrackDemand = z.infer<typeof TrackDemand>;

/**
 * ADR-0011 §6: a ruleset's season calendar. The goal races come from each Falconess's
 * `seasonGoals`; the optional races (T3) are offered on `offerWeeks` weeks, `offersPerWeek` tracks
 * a week, and every month has a «track of the month» (`monthTrack`, one per month) that fills
 * `monthTrackWeeks` of its offers; the other offers rotate evenly over the `catalogue`. A season
 * with the mark `optionalRaces` reads them (ADR-0045); B3 (ADR-0010) weighs the tracks as
 * `optionalRunsPerSeason` runs spread like the offers.
 */
export const Calendar = z
  .strictObject({
    id: Slug,
    rulesetVersion: RulesetVersion,
    catalogue: z.array(Slug).min(1),
    offerWeeks: z.number().int().min(1).max(48),
    offersPerWeek: z.number().int().min(1).max(8),
    monthTrackWeeks: z.number().int().min(0).max(4),
    monthTrack: z.array(Slug).length(12),
    optionalRunsPerSeason: z.number().int().min(0).max(48),
    /**
     * Each Falconess's goal races on this ruleset (balance lever «calendario/metas», ADR-0010),
     * by Falconess id; they replace her `seasonGoals` (which v1 and v2 keep) and may run on any
     * catalogue track. A Falconess absent here keeps her `seasonGoals`.
     */
    goals: z.record(Slug, z.array(SeasonGoal).min(1).max(8)).optional(),
    /**
     * Each Falconess's goals on Exigente (ADR-0012): a harder ladder in her comfort zone that ends
     * in the Copa. A Falconess absent here races her Normal goals on Exigente too.
     */
    exigenteGoals: z.record(Slug, z.array(SeasonGoal).min(1).max(8)).optional(),
    /**
     * What each catalogue track asks for (ADR-0011 §8, 2026-11-10): its 2-3 stats that matter
     * most, the most important first, each with a letter. Generated, never written by hand
     * (`pnpm content:track-demands`); shown by the game's track card. When present, every
     * catalogue track has one.
     */
    trackDemands: z.record(Slug, z.array(TrackDemand).min(2).max(3)).optional(),
    /**
     * ADR-0032: this ruleset's own version of some catalogue tracks (balance lever «pistas»), each
     * whole, with the same id and another `version`; `withCalendar` races it instead of the shared
     * track. The other rulesets keep theirs, so a track can change in one ruleset only.
     */
    courses: z.array(Course).min(1).optional(),
    /**
     * ADR-0041: a Falconess's `growth` on this ruleset, whole, by Falconess id; it replaces hers,
     * which the older rulesets keep reading (a saved season replays on the growth it trained with).
     * A Falconess absent here keeps her own.
     */
    growth: z.record(Slug, Growth).optional(),
    /**
     * ADR-0042: each Falconess's repertoire on this ruleset, by Falconess id. A Falconess absent
     * here has none, and her workshop sells every generic skill.
     */
    repertoire: z.record(Slug, Repertoire).optional(),
    /**
     * ADR-0049: the two crews the game recommends to each Falconess as companions, by Falconess id,
     * in the hangar's order. Only advice on the screen: the player chooses, and the sim never reads
     * it. Measured (docs/design/medida-companeras.md), never a rule.
     */
    companions: z.record(Slug, z.array(Slug).length(2)).optional(),
  })
  .superRefine((c, ctx) => {
    for (const t of c.monthTrack)
      if (!c.catalogue.includes(t))
        ctx.addIssue({ code: "custom", message: `month track ${t} is not in the catalogue` });
    if (new Set(c.catalogue).size !== c.catalogue.length)
      ctx.addIssue({ code: "custom", message: "catalogue repeats a track" });
    if (c.monthTrackWeeks * c.monthTrack.length > c.offerWeeks * c.offersPerWeek)
      ctx.addIssue({
        code: "custom",
        message: "the tracks of the month need more offers than exist",
      });
    for (const [f, goals] of Object.entries(c.goals ?? {})) {
      for (const g of goals)
        if (!c.catalogue.includes(g.courseId))
          ctx.addIssue({
            code: "custom",
            message: `goal ${f} T${g.turn}: ${g.courseId} is not in the catalogue`,
          });
      const turns = goals.map((g) => g.turn);
      if (turns.some((t, i) => i > 0 && t <= (turns[i - 1] ?? 0)))
        ctx.addIssue({ code: "custom", message: `goals of ${f}: turns must go up` });
    }
    const own = (c.courses ?? []).map((t) => t.id);
    if (new Set(own).size !== own.length)
      ctx.addIssue({ code: "custom", message: "courses repeats a track" });
    for (const t of own)
      if (!c.catalogue.includes(t))
        ctx.addIssue({ code: "custom", message: `courses: ${t} is not in the catalogue` });
    if (c.trackDemands) {
      for (const t of c.catalogue)
        if (!c.trackDemands[t])
          ctx.addIssue({ code: "custom", message: `trackDemands: no demands for track ${t}` });
      for (const [t, ds] of Object.entries(c.trackDemands)) {
        if (!c.catalogue.includes(t))
          ctx.addIssue({ code: "custom", message: `trackDemands: ${t} is not in the catalogue` });
        if (new Set(ds.map((d) => d.stat)).size !== ds.length)
          ctx.addIssue({ code: "custom", message: `trackDemands: ${t} repeats a stat` });
      }
    }
  });
export type Calendar = z.infer<typeof Calendar>;

/**
 * Expected optional runs per season on each catalogue track: `optionalRunsPerSeason` spread like
 * the offer slots (track of the month `monthTrackWeeks` per month, the rest even).
 */
export function calendarOptionalRuns(c: Calendar): Record<string, number> {
  const slots = c.offerWeeks * c.offersPerWeek;
  const even = (slots - c.monthTrackWeeks * c.monthTrack.length) / c.catalogue.length;
  const out: Record<string, number> = {};
  for (const t of c.catalogue) {
    const months = c.monthTrack.filter((x) => x === t).length;
    out[t] = (c.optionalRunsPerSeason * (even + c.monthTrackWeeks * months)) / slots;
  }
  return out;
}

/**
 * What is wrong with a calendar's repertoires (ADR-0042): an unknown Falconess, a skill that is not
 * a generic active white of the calendar's ruleset, or a kit skill with no gold there. The skills a
 * ruleset retires live in the sim, so this does not see them: `startSeason` rejects those.
 */
function repertoireProblems(base: ContentIndex, calendar: Calendar): string[] {
  const problems: string[] = [];
  const v = calendar.rulesetVersion;
  const exists = (s: { rulesets?: readonly string[] | undefined }) =>
    s.rulesets === undefined || s.rulesets.includes(v);
  const golds = new Set<string>();
  for (const s of base.skills.values())
    if (s.upgradeOf !== undefined && exists(s)) golds.add(s.upgradeOf);
  for (const [id, r] of Object.entries(calendar.repertoire ?? {})) {
    if (!base.falconess.has(id)) {
      problems.push(`calendars/${calendar.id}: repertoire: unknown falconess "${id}"`);
      continue;
    }
    const w = `calendars/${calendar.id}: repertoire of ${id}`;
    for (const white of r.whites) {
      const s = base.skills.get(white);
      if (s === undefined) problems.push(`${w}: unknown skill "${white}"`);
      else if (
        s.kind !== "active" ||
        s.upgradeOf !== undefined ||
        s.uniqueTo !== undefined ||
        s.inheritOf !== undefined
      )
        problems.push(`${w}: "${white}" is not a generic active white`);
      else if (!exists(s)) problems.push(`${w}: "${white}" is not in ruleset ${v}`);
    }
    for (const white of r.kit)
      if (!golds.has(white)) problems.push(`${w}: kit skill "${white}" has no gold`);
  }
  return problems;
}

/**
 * The content index a season of the calendar's ruleset plays on: the catalogue tracks join the
 * courses, the calendar's own tracks (`courses`, ADR-0032) replace theirs, each Falconess named in
 * `calendar.goals` races those goals instead of her `seasonGoals`, each one named in
 * `calendar.growth` trains with it (ADR-0041), and each one named in `calendar.repertoire` has it
 * (ADR-0042). Pure; the base index is not changed. Throws ContentError if a goal names an unknown
 * Falconess or track, a catalogue track has no text, or a repertoire names what it may not.
 */
export function withCalendar(
  base: ContentIndex,
  calendar: Calendar,
  catalogue: readonly Course[],
): ContentIndex {
  const problems: string[] = [];
  const courses = new Map(base.courses);
  for (const c of catalogue) {
    if (!courses.has(c.id)) courses.set(c.id, c);
    if (!base.text.has(c.textKey)) problems.push(`courses-v3/${c.id}: missing text "${c.textKey}"`);
  }
  // ADR-0032: the ruleset's own version of a track takes its place (same id, another version)
  for (const c of calendar.courses ?? []) {
    const shared = courses.get(c.id);
    if (shared === undefined) problems.push(`calendars/${calendar.id}: unknown course "${c.id}"`);
    else if (shared.version === c.version)
      problems.push(
        `calendars/${calendar.id}: course "${c.id}" keeps version ${c.version}; its own version needs another`,
      );
    if (!base.text.has(c.textKey))
      problems.push(`calendars/${calendar.id}: course ${c.id}: missing text "${c.textKey}"`);
    courses.set(c.id, c);
  }
  const falconess = new Map<string, Falconess>();
  for (const [id, f] of base.falconess) {
    const goals = calendar.goals?.[id];
    const exigente = calendar.exigenteGoals?.[id];
    const growth = calendar.growth?.[id];
    const repertoire = calendar.repertoire?.[id];
    falconess.set(id, {
      ...f,
      ...(goals === undefined ? {} : { seasonGoals: goals }),
      ...(exigente === undefined ? {} : { exigenteGoals: exigente }),
      ...(growth === undefined ? {} : { growth }),
      ...(repertoire === undefined ? {} : { repertoire }),
    });
  }
  const allGoals = [
    ...Object.entries(calendar.goals ?? {}),
    ...Object.entries(calendar.exigenteGoals ?? {}),
  ];
  for (const [id, goals] of allGoals) {
    if (!base.falconess.has(id))
      problems.push(`calendars/${calendar.id}: unknown falconess "${id}"`);
    for (const g of goals)
      if (!courses.has(g.courseId))
        problems.push(
          `calendars/${calendar.id}: goal ${id} T${g.turn}: unknown course "${g.courseId}"`,
        );
  }
  for (const id of Object.keys(calendar.growth ?? {}))
    if (!base.falconess.has(id))
      problems.push(`calendars/${calendar.id}: growth: unknown falconess "${id}"`);
  for (const [id, pair] of Object.entries(calendar.companions ?? {})) {
    if (!base.falconess.has(id))
      problems.push(`calendars/${calendar.id}: companions: unknown falconess "${id}"`);
    for (const m of pair)
      if (!base.manufacturers.has(m))
        problems.push(`calendars/${calendar.id}: companions of ${id}: unknown manufacturer "${m}"`);
    if (pair[0] === pair[1])
      problems.push(`calendars/${calendar.id}: companions of ${id}: the same crew twice`);
  }
  problems.push(...repertoireProblems(base, calendar));
  if (problems.length > 0) throw new ContentError(problems);
  const getter =
    <T>(map: ReadonlyMap<string, T>, kind: string) =>
    (id: string): T => {
      const v = map.get(id);
      if (v === undefined) throw new Error(`unknown ${kind} "${id}"`);
      return v;
    };
  return {
    ...base,
    falconess,
    courses,
    raceOffers: {
      catalogue: calendar.catalogue,
      offerWeeks: calendar.offerWeeks,
      offersPerWeek: calendar.offersPerWeek,
      monthTrackWeeks: calendar.monthTrackWeeks,
      monthTrack: calendar.monthTrack,
    },
    getFalconess: getter(falconess, "falconess"),
    getCourse: getter(courses, "course"),
  };
}
