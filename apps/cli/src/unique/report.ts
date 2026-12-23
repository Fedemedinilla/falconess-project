/**
 * The Markdown of `unique-report.ts` (docs/design/medida-unica-heredada.md): from the sums of every
 * cell (seed base × track × level) to the tables. Pure: the same saved run renders the same text.
 */
import type { Position } from "@falconess/schema";
import { content, POS } from "../balance/field.js";
import {
  mergeSums,
  metres,
  POSITION_CUTS,
  rate,
  total,
  type UniqueSums,
  type Variant,
} from "./measure.js";

/** A saved run: what was measured and the sums of every cell, keyed `<base>|<track>|<level>`. */
export type SavedRun = {
  readonly schema: "falconess-unique-report/1";
  readonly commit: string;
  /** The ruleset raced; absent in runs saved before it was a flag (`UNIQUE_RULESET` then). */
  readonly ruleset?: string;
  readonly bases: readonly string[];
  readonly levels: readonly number[];
  readonly tracks: readonly string[];
  readonly races: number;
  readonly variants: readonly Variant[];
  readonly seconds: number;
  readonly cells: Readonly<Record<string, UniqueSums>>;
};

export const cellKey = (base: string, track: string, level: number): string =>
  `${base}|${track}|${level}`;

// Spanish decimals and a real minus sign, as the barandas report
export const dec = (x: number, d: number) =>
  x
    .toFixed(d)
    .replace(".", ",")
    .replace(/^-(0,0*)$/, "$1")
    .replace(/^-/, "−");
export const signed = (x: number, d = 2) => {
  const s = dec(x, d);
  return x > 0 && !/^0,0*$/.test(s) ? `+${s}` : s;
};
export const pct = (x: number) => `${dec(100 * x, 0)} %`;
export const nameOf = (id: string) => content.text.get(`skill.${id}`) ?? id;
export const POS_ES: Record<Position, string> = {
  lead: "Punta",
  pack: "Pelotón",
  stalk: "Acecho",
  closer: "Remate",
};
export const row = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;
export const head = (cells: readonly string[]) =>
  `${row(cells)}\n${row(cells.map((_, i) => (i === 0 ? "---" : "---:")))}`;

/** The positions where the Falconess `owner` has an A. */
export function homes(owner: string | undefined): Position[] {
  if (owner === undefined) return [];
  const apt = content.getFalconess(owner).positionAptitude;
  return POS.filter((p) => apt[p] === "A");
}

/** Metres with their 95 % half-width, or a dash with no pair. */
export function mCell(s: UniqueSums, id: string, cuts: readonly string[]): string {
  const m = metres(s, id, cuts);
  return m.n === 0 ? "—" : `${signed(m.mean)} ± ${dec(m.half, 2)}`;
}
function mShort(s: UniqueSums, id: string, cuts: readonly string[]): string {
  const m = metres(s, id, cuts);
  return m.n === 0 ? "—" : signed(m.mean);
}
const ratio = (a: number, b: number) => (a === 0 ? "—" : pct(b / a));

/** «sprint ×3, overlook ×2»: the goal tracks in order of first appearance, with their count. */
function trackList(tracks: readonly string[]): string {
  const n = new Map<string, number>();
  for (const t of tracks) n.set(t, (n.get(t) ?? 0) + 1);
  return [...n].map(([t, k]) => (k > 1 ? `${t} ×${k}` : t)).join(", ");
}

/**
 * The report of a saved run. `goals` (Falconess → the tracks of her goal races, one per race) adds
 * each unique at her owner's home over her own goals, next to the inherited version and two
 * generic actives measured the same way.
 */
export function renderReport(
  run: SavedRun,
  label: string,
  goals: Readonly<Record<string, readonly string[]>> = {},
): string {
  const sumWhere = (keep: (base: string, track: string, level: number) => boolean) => {
    const acc: UniqueSums = {};
    for (const base of run.bases)
      for (const track of run.tracks)
        for (const level of run.levels)
          if (keep(base, track, level))
            mergeSums(acc, run.cells[cellKey(base, track, level)] ?? {});
    return acc;
  };
  const ALL = sumWhere(() => true);
  const byTrack = new Map(run.tracks.map((t) => [t, sumWhere((_, track) => track === t)]));
  const VARIANTS = run.variants;
  const costOf = (v: Variant) => {
    if (v.kind === "unique") return "única";
    if (v.kind === "inherited") return "heredada";
    const s = content.getSkill(v.id);
    return `${s.rarity} ${s.cost}`;
  };

  const md: string[] = [];
  md.push(
    `# Lo que vale cada habilidad activa en la carrera ${run.ruleset ?? "v3"} · ${label}`,
    "",
  );
  md.push(
    `Commit \`${run.commit}\`${run.ruleset ? ` · ruleset ${run.ruleset}` : ""} · \`apps/cli/src/unique-report.ts\` · bases ${run.bases.join(" y ")} · niveles ${run.levels.join(", ")} · ${run.tracks.length} pistas · ${run.races} carreras por celda (${dec(run.seconds / 60, 1)} min). Campo parejo de las barandas (ADR-0010, letras en B); en cada carrera una corredora, la sujeta (una posición distinta por carrera, cada una en un cuarto), lleva una sola habilidad y se compara con la misma carrera sin ella.`,
    "",
    "Metros: cuánto antes llega la sujeta con la habilidad, (t0 − t1) / t0 × largo, media ± IC 95 %. Puntos: cambio de su parte de las victorias, en puntos (sin habilidad, 12,5 %). Dispara: carreras en que se activó. En el aire: de esas, cuántas se activaron volando y se guardaron hasta tocar tierra (L7). A la meta: metros desde la primera activación hasta la meta.",
    "",
  );

  md.push("## Resumen", "");
  md.push(
    head([
      "Habilidad",
      "Costo",
      "Metros",
      ...POS.map((p) => POS_ES[p]),
      "Puntos",
      "Dispara",
      "En el aire",
      "A la meta",
    ]),
  );
  for (const v of VARIANTS) {
    const fired = total(ALL, "act", v.id, POSITION_CUTS) > 0;
    md.push(
      row([
        `${nameOf(v.id)} (\`${v.id}\`)`,
        costOf(v),
        mCell(ALL, v.id, POSITION_CUTS),
        ...POS.map((p) => mShort(ALL, v.id, [`p:${p}`])),
        signed(100 * rate(ALL, "dw", v.id, POSITION_CUTS)),
        pct(rate(ALL, "act", v.id, POSITION_CUTS)),
        fired ? pct(rate(ALL, "held", v.id, POSITION_CUTS, "act")) : "—",
        fired ? `${dec(rate(ALL, "left", v.id, POSITION_CUTS, "act"), 0)} m` : "—",
      ]),
    );
  }
  md.push("");

  md.push("## Por posición: dispara y metros cuando dispara", "");
  md.push(head(["Habilidad", ...POS.map((p) => POS_ES[p])]));
  for (const v of VARIANTS)
    md.push(
      row([
        nameOf(v.id),
        ...POS.map((p) => {
          const c = [`p:${p}`];
          const fired = total(ALL, "act", v.id, c);
          const per = fired === 0 ? 0 : total(ALL, "m", v.id, c) / fired;
          return `${pct(rate(ALL, "act", v.id, c))} · ${fired === 0 ? "—" : signed(per)}`;
        }),
      ]),
    );
  md.push("");

  md.push("## Únicas contra heredadas", "");
  md.push(
    head([
      "Única",
      "Dueña (posición A)",
      "Original",
      "Heredada",
      "Razón",
      "En su casa: original",
      "Heredada",
      "Razón",
      "Puntos orig. / hered.",
    ]),
  );
  for (const v of VARIANTS.filter((x) => x.kind === "inherited")) {
    const of = v.of ?? "";
    const home = homes(v.owner).map((p) => `p:${p}`);
    const o = metres(ALL, of, POSITION_CUTS);
    const h = metres(ALL, v.id, POSITION_CUTS);
    md.push(
      row([
        nameOf(of),
        `${v.owner ?? "?"} (${homes(v.owner)
          .map((p) => POS_ES[p])
          .join(", ")})`,
        mCell(ALL, of, POSITION_CUTS),
        mCell(ALL, v.id, POSITION_CUTS),
        ratio(o.mean, h.mean),
        home.length ? mCell(ALL, of, home) : "—",
        home.length ? mCell(ALL, v.id, home) : "—",
        home.length ? ratio(metres(ALL, of, home).mean, metres(ALL, v.id, home).mean) : "—",
        `${signed(100 * rate(ALL, "dw", of, POSITION_CUTS))} / ${signed(100 * rate(ALL, "dw", v.id, POSITION_CUTS))}`,
      ]),
    );
  }
  md.push("");

  const owned = VARIANTS.filter((v) => v.kind === "unique" && goals[v.owner ?? ""] !== undefined);
  if (owned.length > 0) {
    md.push("## Cada única en la casa de su dueña, sobre sus metas", "");
    md.push(
      "Su posición A y las pistas de sus metas (una suma por meta), con la heredada y dos activas del taller medidas igual.",
      "",
    );
    md.push(
      head([
        "Dueña",
        "Casa",
        "Metas",
        "Su única",
        "Dispara",
        "Heredada",
        "Salida limpia",
        "Último suspiro",
      ]),
    );
    for (const v of owned) {
      const owner = v.owner ?? "";
      const tracks = goals[owner] ?? [];
      const home = homes(owner).map((p) => `p:${p}`);
      const acc: UniqueSums = {};
      for (const t of tracks) mergeSums(acc, byTrack.get(t) ?? {});
      const inherited = VARIANTS.find((x) => x.of === v.id)?.id ?? "";
      md.push(
        row([
          owner,
          homes(owner)
            .map((p) => POS_ES[p])
            .join(", "),
          trackList(tracks),
          mCell(acc, v.id, home),
          pct(rate(acc, "act", v.id, home)),
          mShort(acc, inherited, home),
          mShort(acc, "clean-start", home),
          mShort(acc, "last-gasp", home),
        ]),
      );
    }
    md.push("");
  }

  md.push("## Por pista: metros (todas las posiciones)", "");
  md.push(head(["Habilidad", ...run.tracks]));
  for (const v of VARIANTS)
    md.push(
      row([
        nameOf(v.id),
        ...run.tracks.map((t) => mShort(byTrack.get(t) ?? {}, v.id, POSITION_CUTS)),
      ]),
    );
  md.push("", "## Por pista: dispara", "");
  md.push(head(["Habilidad", ...run.tracks]));
  for (const v of VARIANTS)
    md.push(
      row([
        nameOf(v.id),
        ...run.tracks.map((t) => pct(rate(byTrack.get(t) ?? {}, "act", v.id, POSITION_CUTS))),
      ]),
    );
  md.push("");

  const byLevel = new Map(run.levels.map((l) => [l, sumWhere((_, __, level) => level === l)]));
  md.push("## Por nivel de stats: metros (dispara)", "");
  md.push(head(["Habilidad", ...run.levels.map(String)]));
  for (const v of VARIANTS)
    md.push(
      row([
        nameOf(v.id),
        ...run.levels.map((l) => {
          const s = byLevel.get(l) ?? {};
          return `${mShort(s, v.id, POSITION_CUTS)} (${pct(rate(s, "act", v.id, POSITION_CUTS))})`;
        }),
      ]),
    );
  md.push("");

  md.push("## Únicas por pista y posición: metros", "");
  for (const v of VARIANTS.filter((x) => x.kind !== "generic")) {
    md.push(`### ${nameOf(v.id)}`, "");
    md.push(head(["Pista", ...POS.map((p) => POS_ES[p])]));
    for (const t of run.tracks)
      md.push(row([t, ...POS.map((p) => mCell(byTrack.get(t) ?? {}, v.id, [`p:${p}`]))]));
    md.push("");
  }

  const byBase = new Map(run.bases.map((b) => [b, sumWhere((base) => base === b)]));
  md.push("## Las dos bases de semillas: metros", "");
  md.push(head(["Habilidad", ...run.bases]));
  for (const v of VARIANTS)
    md.push(
      row([nameOf(v.id), ...run.bases.map((b) => mCell(byBase.get(b) ?? {}, v.id, POSITION_CUTS))]),
    );
  md.push("");

  const ids = VARIANTS.map((v) => v.id);
  const stray = ids.reduce((q, id) => q + (ALL[`stray|${id}`] ?? 0), 0);
  const dnf = ids.reduce((q, id) => q + (ALL[`dnf|${id}`] ?? 0), 0);
  const pairs = ids.reduce((q, id) => q + total(ALL, "n", id, POSITION_CUTS), 0);
  md.push("## Controles", "");
  md.push(
    `- Pares medidos: ${pairs}; fuera por un abandono de la sujeta: ${dnf}.`,
    `- Pares donde la habilidad no se activó y la carrera igual cambió: ${stray} (tiene que ser 0: los sorteos de una habilidad están hechos de antemano).`,
    "",
  );
  return md.join("\n");
}
