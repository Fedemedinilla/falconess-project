import { loadCalendar, loadCatalogueCourses, loadRawContent } from "@falconess/content";
import { buildContentIndex, ContentError, withCalendar } from "@falconess/schema";

/** The rulesets with a season calendar (`calendars/<version>.json`). */
const CALENDAR_VERSIONS = ["v3", "v4", "v5"] as const;

try {
  const idx = buildContentIndex(loadRawContent());
  const counts = {
    falconess: idx.falconess.size,
    manufacturers: idx.manufacturers.size,
    frames: idx.frames.size,
    parts: idx.parts.size,
    quirks: idx.quirks.size,
    skills: idx.skills.size,
    events: idx.events.size,
    courses: idx.courses.size,
    textKeys: idx.text.size,
  };
  // ADR-0011 §6: the v3 catalogue tracks (outside the index) and the v3 calendar
  const catalogue = loadCatalogueCourses();
  const known = new Set([...idx.courses.keys(), ...catalogue.map((c) => c.id)]);
  const problems: string[] = [];
  for (const c of catalogue) {
    if (idx.courses.has(c.id)) problems.push(`courses-v3/${c.id}: id also in courses/`);
    if (!idx.text.has(c.textKey)) problems.push(`courses-v3/${c.id}: missing text ${c.textKey}`);
  }
  // every ruleset with a calendar (v3, v4 since ADR-0027, v5 since ADR-0028)
  const calendars = CALENDAR_VERSIONS.map((v) => {
    const c = loadCalendar(v);
    if (c.rulesetVersion !== v) problems.push(`calendars/${v}: rulesetVersion ${c.rulesetVersion}`);
    for (const t of c.catalogue)
      if (!known.has(t)) problems.push(`calendars/${v}: unknown track ${t}`);
    return c;
  });
  if (problems.length > 0) throw new ContentError(problems);
  // the goals of each Falconess (calendar «goals») name known Falconess and tracks
  for (const c of calendars) withCalendar(idx, c, catalogue);
  const calendar = loadCalendar("v3");
  const v3 = withCalendar(idx, calendar, catalogue);
  console.log(
    "content: OK",
    JSON.stringify({
      ...counts,
      catalogueV3: catalogue.length,
      calendarV3: calendar.catalogue.length,
      calendars: CALENDAR_VERSIONS,
      goalsV3: [...v3.falconess.values()].reduce((n, f) => n + f.seasonGoals.length, 0),
    }),
  );
} catch (e) {
  if (e instanceof ContentError) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}
