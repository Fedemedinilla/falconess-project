/**
 * The jobs and the Markdown of `repertoire-report.ts` (docs/design/medida-repertorio.md): from the
 * sums of every Falconess and difficulty to the lists the rule chooses and the table behind each
 * one. Pure: the same saved run renders the same text.
 */
import { Difficulty, type Position } from "@falconess/schema";
import { content } from "../balance/field.js";
import { mergeSums, rate, total, type UniqueSums } from "../unique/measure.js";
import { dec, head, mCell, nameOf, POS_ES, pct, row } from "../unique/report.js";
import {
  chooseRepertoires,
  type InReason,
  MAX_OWN,
  MAX_SECOND,
  MAX_SHARED,
  MAX_WHITES,
  MIN_FIRES,
  MIN_METRES,
  MIN_WHITES,
  type OutReason,
  type Repertoire,
  type Runner,
  type White,
} from "./choose.js";
import { byPosition, CONTROL, type RepertoireJob, type RepertoireSums } from "./measure.js";

/** The rule adds both up: a repertoire serves Normal and Exigente. */
export const DIFFICULTIES: readonly Difficulty[] = Difficulty.options;

/**
 * The run the approved lists came from (docs/design/medida-repertorio.md): half of its seasons
 * already move six whites.
 */
export const APPROVED_RUN = { seasons: 60, bases: ["v3a", "v3b"] } as const;

/** A saved run: what was measured, what the rule reads of the content, and the sums. */
export type SavedRun = {
  readonly schema: "falconess-repertoire-report/1";
  readonly commit: string;
  readonly ruleset: string;
  readonly bases: readonly string[];
  readonly difficulties: readonly Difficulty[];
  /** Seasons per Falconess, difficulty and base. */
  readonly seasons: number;
  /** ‰ on her stats in the goal races of Exigente. */
  readonly statScalePm: number;
  readonly seconds: number;
  /** Every Falconess of the content, measured or not, as she was when the run was made. */
  readonly runners: readonly Runner[];
  readonly whites: readonly White[];
  /** Keyed `<falconess>/<difficulty>`, the bases added up. */
  readonly cells: Readonly<Record<string, RepertoireSums>>;
};

export const cellKey = (falconess: string, difficulty: Difficulty): string =>
  `${falconess}/${difficulty}`;

/** The jobs of a run, in shards of `shard` seasons; Exigente races at the owner's level. */
export function repertoireJobs(o: {
  readonly ruleset: string;
  readonly falconess: readonly string[];
  readonly difficulties: readonly Difficulty[];
  readonly bases: readonly string[];
  readonly seasons: number;
  readonly shard: number;
  readonly statScalePm: number;
}): RepertoireJob[] {
  const jobs: RepertoireJob[] = [];
  for (let k0 = 0; k0 < o.seasons; k0 += o.shard)
    for (const falconess of o.falconess)
      for (const difficulty of o.difficulties)
        for (const base of o.bases)
          jobs.push({
            ruleset: o.ruleset,
            falconess,
            difficulty,
            base,
            k0,
            k1: Math.min(o.seasons, k0 + o.shard),
            ...(difficulty === "exigente" ? { statScalePm: o.statScalePm } : {}),
          });
  return jobs;
}

/** The cells the rule needs and the run does not have: every Falconess in both difficulties. */
export function missingCells(run: SavedRun): string[] {
  return run.runners
    .flatMap((r) => DIFFICULTIES.map((d) => cellKey(r.id, d)))
    .filter((k) => run.cells[k] === undefined);
}

/** The same for a reader: a name for the Falconess with nothing, the difficulty when one is there. */
export function missingText(run: SavedRun): string {
  const missing = new Set(missingCells(run));
  return run.runners
    .flatMap((r) => {
      const out = DIFFICULTIES.filter((d) => missing.has(cellKey(r.id, d)));
      if (out.length === 0) return [];
      const name = falconessName(r.id);
      return [out.length === DIFFICULTIES.length ? name : `${name} en ${out.join(", ")}`];
    })
    .join(", ");
}

/** Her sums by position, the difficulties measured added up. */
const sumsOf = (run: SavedRun, id: string): UniqueSums =>
  DIFFICULTIES.reduce<UniqueSums>(
    (acc, d) => mergeSums(acc, byPosition(run.cells[cellKey(id, d)] ?? {})),
    {},
  );

/** The lists the rule chooses, or undefined when the run lacks a cell it needs. */
export function repertoires(run: SavedRun): Record<string, Repertoire> | undefined {
  if (missingCells(run).length > 0) return undefined;
  const sums = Object.fromEntries(run.runners.map((r) => [r.id, sumsOf(run, r.id)]));
  return chooseRepertoires(run.runners, run.whites, sums);
}

const IN_ES: Record<InReason, string> = {
  kit: "kit aprobado",
  "kit-swap": "kit, en lugar de una que no sirve",
  own: "suya",
  second: "de su segunda posición",
  fill: "del resto",
  minimum: `kit aprobado, por quedar en menos de ${MIN_WHITES}`,
};
const OUT_ES: Record<OutReason, string> = {
  silent: "no se dispara",
  "few-fires": `se dispara en menos del ${pct(MIN_FIRES)}`,
  "few-metres": `rinde menos de ${dec(MIN_METRES, 2)} m`,
  noise: "el intervalo llega a 0",
  "own-full": `ya tiene ${MAX_OWN} suyas`,
  "second-full": `ya tiene ${MAX_SECOND} de su segunda posición`,
  "second-only": "es de distancia y solo sirve en su segunda posición",
  cap: `ya está en ${MAX_SHARED} repertorios`,
  full: `ya tiene ${MAX_WHITES}`,
};
const whyText = (r: Repertoire, id: string): string => {
  const why = r.reasons[id];
  if (why === undefined) return "—";
  return why in IN_ES ? `entra: ${IN_ES[why as InReason]}` : `afuera: ${OUT_ES[why as OutReason]}`;
};

const falconessName = (id: string) => content.text.get(`falconess.${id}`) ?? id;
const names = (ids: readonly string[]) => ids.map(nameOf).join(", ") || "—";

/** What to know before reading the lists of a run as the approved ones; none for a run without lists. */
export function warnings(run: SavedRun): string[] {
  const chosen = repertoires(run);
  if (!chosen) return [];
  const lists = run.runners.flatMap(({ id }) => {
    const r = chosen[id];
    return r ? [{ name: falconessName(id), ...r }] : [];
  });
  const short = lists.filter((r) => r.whites.length < MIN_WHITES);
  const blank = lists.filter((r) => r.knows.length === 0);
  const { seasons, bases } = APPROVED_RUN;
  return [
    ...(run.seasons < seasons || run.bases.length < bases.length
      ? [
          `Con menos temporadas o bases que la corrida aprobada (${seasons} por base, en ${bases.join(" y ")}), las listas se mueven por azar: no las leas como un cambio.`,
        ]
      : []),
    ...(short.length > 0
      ? [
          `Con menos de ${MIN_WHITES} blancas: ${short.map((r) => `${r.name} (${r.whites.length})`).join(", ")}.`,
        ]
      : []),
    ...(blank.length > 0
      ? [`Sin una blanca para saber al empezar: ${blank.map((r) => r.name).join(", ")}.`]
      : []),
  ];
}

function falconessSection(run: SavedRun, runner: Runner, chosen: Repertoire | undefined): string[] {
  const sums = sumsOf(run, runner.id);
  const positions = [runner.home, ...(runner.second === undefined ? [] : [runner.second])];
  const share = (p: Position, stat: string) => pct(rate(sums, stat, CONTROL, [`p:${p}`]));
  const inside = chosen?.whites ?? [];
  const whites = [
    ...inside.flatMap((id) => run.whites.find((w) => w.id === id) ?? []),
    ...run.whites.filter((w) => !inside.includes(w.id)),
  ];
  return [
    `### ${falconessName(runner.id)}`,
    "",
    ...positions.map(
      (p, i) =>
        `- ${i === 0 ? "Su posición" : "La segunda"}, ${POS_ES[p]}: ${total(sums, "n", CONTROL, [`p:${p}`])} carreras de meta; solo con su única pasa el ${share(p, "pass")} y la única se dispara en el ${share(p, "uniq")}.`,
    ),
    "",
    head([
      "Blanca",
      "Precio",
      ...positions.flatMap((p) => [POS_ES[p], "Dispara", "Su dorada"]),
      ...(chosen ? ["Regla"] : []),
    ]),
    ...whites.map((w) =>
      row([
        `${nameOf(w.id)} (\`${w.id}\`)`,
        String(w.price),
        ...positions.flatMap((p) => [
          mCell(sums, w.id, [`p:${p}`]),
          pct(rate(sums, "act", w.id, [`p:${p}`])),
          w.gold === undefined ? "—" : mCell(sums, w.gold, [`p:${p}`]),
        ]),
        ...(chosen ? [whyText(chosen, w.id)] : []),
      ]),
    ),
    "",
  ];
}

/** The report of a saved run. */
export function renderReport(run: SavedRun, label: string): string {
  const chosen = repertoires(run);
  const measured = run.runners.filter((r) =>
    DIFFICULTIES.some((d) => run.cells[cellKey(r.id, d)] !== undefined),
  );
  const md: string[] = [
    `# Lo que rinde cada blanca en las metas de cada Falconess · ${label}`,
    "",
    `Commit \`${run.commit}\` · ruleset ${run.ruleset} · \`apps/cli/src/repertoire-report.ts\` · bases ${run.bases.join(" y ")} · ${run.difficulties.join(" y ")} · temporadas por Falconess, dificultad y base: ${run.seasons} (${dec(run.seconds / 60, 1)} min). En Exigente, cada carrera de meta corre con sus stats × ${dec(run.statScalePm / 1000, 1)}.`,
    "",
    "Metros: cuánto antes llega con la habilidad que solo con su única, (t0 − t1) / t0 × largo, media por carrera de meta ± IC 95 %, con las metas donde no puede dispararse contadas como 0. Dispara: carreras de meta en que se activó.",
    "",
  ];
  if (chosen) {
    const columns = ["Falconess", "Sabe", "Kit", "Blancas"];
    md.push("## Los repertorios", "", row(columns), row(columns.map(() => "---")));
    for (const r of run.runners) {
      const c = chosen[r.id];
      if (c) md.push(row([falconessName(r.id), names(c.knows), names(c.kit), names(c.whites)]));
    }
    md.push("");
    const notes = warnings(run);
    if (notes.length > 0) md.push("**Avisos:**", "", ...notes.map((n) => `- ${n}`), "");
  } else
    md.push(
      `**Sin listas.** La regla necesita a las ${run.runners.length} Falconess en Normal y en Exigente: el promedio de las genéricas y su tope de repertorios salen de todas. Falta medir: ${missingText(run)}. Abajo va solo lo medido.`,
      "",
    );

  md.push("## Por Falconess", "");
  for (const r of measured) md.push(...falconessSection(run, r, chosen?.[r.id]));

  const count = { n: 0, can: 0, dnf: 0, stray: 0 };
  for (const sums of Object.values(run.cells))
    for (const [key, v] of Object.entries(sums)) {
      const [, , id, stat] = key.split("|");
      if (id === undefined || id === CONTROL) continue;
      if (stat === "n" || stat === "can" || stat === "dnf" || stat === "stray") count[stat] += v;
    }
  md.push(
    "## Controles",
    "",
    `- Carreras de meta × habilidad: ${count.n + count.dnf}. Se corrieron ${count.can} pares; en el resto la habilidad no puede dispararse y cuenta 0 sin correr. Fuera de la cuenta porque no terminó una de las dos carreras: ${count.dnf}.`,
    `- Pares donde la habilidad no se activó y la carrera igual cambió: ${count.stray}. Una habilidad que va antes que su única en el orden de ids le corre el sorteo de activación a la única. También pasa en pares donde sí se activó, que acá no se ven.`,
    "",
  );
  return md.join("\n");
}
