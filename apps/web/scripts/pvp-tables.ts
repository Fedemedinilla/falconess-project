/**
 * The five example tables of the PvP report (`docs/design/pvp-mesas.md`), printed as Markdown:
 * `pnpm exec tsx apps/web/scripts/pvp-tables.ts [a|b|c|e|suerte|amplio] [races]`. Table (d) is (a) on its
 * three courses, and `suerte` is (a) again with other luck in every inheritance.
 * `amplio` is the wide repertoire (ADR-0054). The same call prints the same numbers.
 */
import { loadSeasonContent } from "@falconess/content";
import { STAT_NAMES } from "@falconess/schema";
import { RULESET_V5, type SimContext } from "@falconess/sim";
import { type Creation, inheritanceOf } from "../src/gm/pvp/creation";
import { type Breed, breed, heiress, PEREGRINAS, THREE } from "../src/gm/pvp/examples";
import { raceRunner, SEATS, totals } from "../src/gm/pvp/table";

const ctx: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const COURSES = ["sprint", "ridge", "crossing"] as const;
const [only, count] = process.argv.slice(2);
const RACES = count === undefined ? 1000 : Number(count);

const fixed = (v: number, digits = 1) => v.toFixed(digits).replace(".", ",");
const signed = (v: number) => `${v > 0 ? "+" : ""}${fixed(v)}`;
const line = (cells: readonly string[]) => console.log(`| ${cells.join(" | ")} |`);
const head = (cells: readonly string[]) => {
  line(cells);
  line(cells.map(() => "---"));
};

function table(id: string, seats: readonly Creation[]) {
  for (const courseId of COURSES) {
    const race = raceRunner(ctx, { seats, courseId, seed: `informe-${id}` });
    const rows = totals(Array.from({ length: RACES }, (_, n) => race(n)));
    console.log(`\n(${id}) ${courseId}, ${RACES} races\n`);
    head(["Falconess", "Victorias", "Wilson 95 %", "Puesto medio", "Metros contra la media"]);
    for (const r of rows)
      line([
        seats[r.seat]?.name ?? "",
        `${fixed(r.share * 100)} %`,
        `${fixed(r.lo * 100)} a ${fixed(r.hi * 100)}`,
        fixed(r.place, 2),
        r.metres === null ? "–" : `${signed(r.metres)} ± ${fixed(r.metresHalf)}`,
      ]);
  }
}

const made = (all: readonly Breed[]) => all.map((b) => breed(ctx, b));

/** Mean of `values` and half its 95 % interval. */
function mean(values: readonly number[]) {
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  const spread = values.reduce((a, b) => a + (b - m) * (b - m), 0) / (values.length - 1);
  return { m, half: 1.96 * Math.sqrt(spread / values.length) };
}

/**
 * (e): one heiress among seven alike of 2★, with boxes of 3★ and again with boxes of 1★, on the
 * same seeds and lanes. The inspirations are luck, so it is done over many seasons' luck, and each
 * luck is one sample: its races are not independent of each other.
 */
function heritage() {
  const perLuck = SEATS * 3;
  const lucks = Math.max(2, Math.round(RACES / perLuck));
  const rival = breed(ctx, heiress(2));
  const run = (stars: 1 | 3, courseId: string, luck: number) => {
    const her = breed(ctx, heiress(stars), `herencia-${luck}`);
    const seats = [her, ...Array.from({ length: SEATS - 1 }, () => rival)];
    const race = raceRunner(ctx, { seats, courseId, seed: `informe-e-${luck}` });
    const [mine] = totals(Array.from({ length: perLuck }, (_, n) => race(n)));
    // against the seven others: the mean of the eight has her in it
    return { wins: (mine?.share ?? 0) * 100, metres: ((mine?.metres ?? 0) * SEATS) / (SEATS - 1) };
  };
  console.log(`\n(e) ${lucks} lucks × ${perLuck} paired races\n`);
  head(["Pista", "Gana con 3★", "Gana con 1★", "Diferencia en victorias", "Diferencia en metros"]);
  for (const courseId of COURSES) {
    const good = Array.from({ length: lucks }, (_, i) => run(3, courseId, i));
    const bad = Array.from({ length: lucks }, (_, i) => run(1, courseId, i));
    const wins = mean(good.map((g, i) => g.wins - (bad[i]?.wins ?? 0)));
    const metres = mean(good.map((g, i) => g.metres - (bad[i]?.metres ?? 0)));
    line([
      courseId,
      `${fixed(mean(good.map((g) => g.wins)).m)} %`,
      `${fixed(mean(bad.map((g) => g.wins)).m)} %`,
      `${signed(wins.m)} ± ${fixed(wins.half)} puntos`,
      `${signed(metres.m)} ± ${fixed(metres.half)} m`,
    ]);
  }
  for (const stars of [3, 1] as const) {
    const gifts = Array.from({ length: lucks }, (_, i) =>
      inheritanceOf(ctx, breed(ctx, heiress(stars), `herencia-${i}`)),
    );
    const base = breed(ctx, heiress(stars)).stats;
    const given = mean(
      gifts.map((g) => STAT_NAMES.reduce((a, k) => a + g.final[k] - base[k], 0)),
    ).m;
    const lost = mean(gifts.map((g) => STAT_NAMES.reduce((a, k) => a + g.lost[k], 0))).m;
    console.log(
      `\n${stars}★: +${fixed(given, 0)} points on average, ${fixed(lost, 0)} lost to the cap`,
    );
  }
}

/** (a) again, with twenty lucks in the inheritance: how often each breed is the one that wins most. */
function lucks() {
  const tables = 20;
  const races = SEATS * 5;
  console.log(`\n(suerte) ${tables} lucks × ${races} races\n`);
  head(["Pista", ...PEREGRINAS.map((b) => b.name)]);
  for (const courseId of COURSES) {
    const first = PEREGRINAS.map(() => 0);
    for (let luck = 0; luck < tables; luck++) {
      const seats = PEREGRINAS.map((b, i) => breed(ctx, b, `suerte-${luck}-${i}`));
      const race = raceRunner(ctx, { seats, courseId, seed: `v${luck}` });
      const rows = totals(Array.from({ length: races }, (_, n) => race(n)));
      const best = rows.reduce((a, r) => (r.wins > a.wins ? r : a));
      first[best.seat] = (first[best.seat] ?? 0) + 1;
    }
    line([courseId, ...first.map((n) => `${n} de ${tables}`)]);
  }
}

/** What a closer can learn that fires in her position, the most useful first. */
const CLOSER = [
  "second-wind",
  "clean-start-v5",
  "closer-kick",
  "curve-breath",
  "corner-carver",
  "closer-breath",
  "gravity-friend",
  "water-skimmer",
  "hill-lungs",
  "medium-kick",
  "long-kick",
  "canyon-sense",
  "sprint-kick",
  "long-reserve",
  "mile-kick",
];

/**
 * (amplio): the same Peregrina with 6, 9, 12 and 15 skills, two of each, as the content says and
 * again with a wide repertoire (ADR-0054). Same stats, so the table is only what the skills are worth.
 */
function wide() {
  const [first] = made(PEREGRINAS.slice(0, 1));
  if (first === undefined) return;
  const own = first.skills.filter((id) => ctx.content.getSkill(id).uniqueTo !== undefined);
  const counts = [6, 9, 12, 15];
  const { wideRepertoire: _, ...before } = first;
  const seats = (her: Creation) =>
    [...counts, ...counts].map((n) => ({ ...her, skills: [...own, ...CLOSER].slice(0, n) }));
  console.log(`\n(amplio) ${RACES} races, wins and metres against the mean of the eight\n`);
  head(["Pista", "Repertorio amplio", ...counts.map((n) => `${n} habilidades`)]);
  for (const courseId of COURSES)
    for (const on of [false, true]) {
      const race = raceRunner(ctx, {
        seats: seats(on ? first : before),
        courseId,
        seed: "informe-amplio",
      });
      const rows = totals(Array.from({ length: RACES }, (_, n) => race(n)));
      line([
        courseId,
        on ? "Sí" : "No",
        ...counts.map((_, i) => {
          const two = rows.filter((r) => r.seat % counts.length === i);
          const share = two.reduce((a, r) => a + r.share, 0) * 100;
          const metres = two.reduce((a, r) => a + (r.metres ?? 0), 0) / two.length;
          return `${fixed(share)} % · ${signed(metres)} m`;
        }),
      ]);
    }
}

if (only === undefined || only === "a") table("a", made(PEREGRINAS));
if (only === undefined || only === "b") {
  const three = made(THREE);
  table(
    "b",
    [0, 1, 2, 0, 1, 2, 0, 1].flatMap((i) => three[i] ?? []),
  );
}
if (only === undefined || only === "c") {
  const [first] = made(PEREGRINAS.slice(0, 1));
  if (first !== undefined) table("c", Array<Creation>(SEATS).fill(first));
}
if (only === undefined || only === "e") heritage();
if (only === undefined || only === "suerte") lucks();
if (only === undefined || only === "amplio") wide();
