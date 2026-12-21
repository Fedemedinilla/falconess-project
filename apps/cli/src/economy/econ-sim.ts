/**
 * `pnpm econ:sim [-- --durations 10,20,30,40 --agents 200 --days 84 --seed econ]`: the economy
 * simulator of E0 (docs/design/economia-e0.md). Plays every profile of `model.ts` with the current
 * content's economy (`packages/content/gacha.json`) and prints, per season length: seasons a day,
 * boxes a week, silver feathers earned and spent a week, sinks/faucets, the banner day the featured
 * arrives (median, p90, share within the banner), box grades made and kept, the Gini of the feathers
 * and the correlation of bought bottles with boxes. Writes `out/econ-sim.json`.
 *
 * Proposals are measured with flags, never by editing the content: `--pull-cost n`, `--pity n`,
 * `--feathers-scale pm` (×pm/1000 on v3's feathers, `feathersByRuleset.v3`), `--dismantle-scale pm`,
 * `--featured-share pm` (default 500), `--featured id|none` (default: the pool's own, none on the
 * even launch banner, ADR-0026 §7), `--extra-copies 1,3,5` (the copies of cosmetic levels 2, 3, 4),
 * `--pulls all|until-featured` (every profile pulls that way, to measure the levels of a free
 * player who keeps pulling for her favorite), `--pool id`, `--bought-bottles n` (daily cap, default 2), `--banner-days n` (default 42),
 * `--out file`. On an even banner the report also gives the day each agent owns all of the pool,
 * the day her favorite reaches each cosmetic level, and the spark exchanges.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSeasonContent } from "@falconess/content";
import type { AccountEconomy, Economy, Grade } from "@falconess/schema";
import { CURRENT_RULESET, rarityOfContent, topRarity } from "@falconess/sim";
import { argString, parseArgs } from "../args.js";
import {
  type EconParams,
  ENERGY,
  type GradeFixture,
  type PopulationReport,
  PROFILES,
  type Profile,
  runPopulation,
} from "./model.js";

const num = (args: Record<string, string | true>, key: string, fallback: number) =>
  Number.parseInt(argString(args, key, String(fallback)), 10);

const scale = (rec: Record<string, number>, pm: number) =>
  Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, Math.round((v * pm) / 1000)]));

/** The parameters of one run, from the content and the flags (`seasonMinutes` set per duration). */
export function paramsFrom(args: Record<string, string | true>, seasonMinutes: number): EconParams {
  // the ruleset new seasons start on (ADR-0027: v4 once CURRENT_RULESET moves)
  const content = loadSeasonContent(CURRENT_RULESET.version);
  const base = content.economy;
  if (!base?.account) throw new Error("the content's economy has no account section");
  const account: AccountEconomy = {
    ...base.account,
    dismantlePerCharge: scale(
      base.account.dismantlePerCharge,
      num(args, "dismantle-scale", 1000),
    ) as Record<Grade, number>,
  };
  const economy: Economy & { account: AccountEconomy } = {
    ...base,
    pullCost: num(args, "pull-cost", base.pullCost),
    feathersByGrade: scale(
      base.feathersByRuleset?.[CURRENT_RULESET.version] ?? base.feathersByGrade,
      num(args, "feathers-scale", 1000),
    ) as Record<Grade, number>,
    account,
  };
  const poolId = argString(args, "pool", "falconess-standard");
  const pool = base.pools.find((p) => p.id === poolId);
  if (!pool) throw new Error(`no pool ${poolId}`);
  const grades: GradeFixture = JSON.parse(
    readFileSync(fileURLToPath(new URL("./grades.json", import.meta.url)), "utf8"),
  );
  return {
    seasonMinutes,
    days: num(args, "days", 84),
    bannerDays: num(args, "banner-days", 42),
    boughtBottlesPerDay: num(args, "bought-bottles", 2),
    energy: ENERGY,
    economy,
    pool: {
      ...pool,
      pity: num(args, "pity", pool.pity),
      featured: featuredOf(argString(args, "featured", pool.featured.join(",") || "none")),
      featuredSharePm: num(args, "featured-share", 500),
    },
    rarityOf: rarityOfContent(content),
    grades,
    // the principals the players farm (ADR-0026 §8; the others have no grade fixture yet)
    falconess: [...(content.economy?.account?.starters ?? [])].sort(),
    starters: [...(base.account.starters ?? [])],
    extraCopies: argString(
      args,
      "extra-copies",
      (base.account.levels?.ssrExtraCopies ?? []).join(","),
    )
      .split(",")
      .filter((x) => x !== "")
      .map((x) => Number.parseInt(x, 10)),
  };
}

/** The profiles, with every one pulling as `--pulls` says when it is given. */
export function profilesFrom(args: Record<string, string | true>): readonly Profile[] {
  const pulls = argString(args, "pulls", "");
  if (pulls === "") return PROFILES;
  if (pulls !== "all" && pulls !== "until-featured") throw new Error(`--pulls: bad ${pulls}`);
  return PROFILES.map((p) => ({ ...p, pulls }));
}

const featuredOf = (s: string) => (s === "none" ? [] : s.split(",").filter((x) => x !== ""));

const f1 = (x: number) => x.toFixed(1);
const f2 = (x: number) => x.toFixed(2);
const day = (d: number | null) => (d === null ? "—" : String(d));
const pad = (s: string, n: number) => s.padStart(n);

export function renderReport(r: PopulationReport, params: EconParams): string[] {
  const head = [
    "perfil".padEnd(14),
    pad("temp/d", 7),
    pad("cajas/s", 8),
    pad("gana/s", 8),
    pad("desarm/s", 9),
    pad("gasta/s", 8),
    pad("s/f", 5),
    pad("bot$/d", 7),
    pad("dest p50", 9),
    pad("p90", 4),
    pad("en banner", 10),
    pad("nota/caja", 10),
    pad("guardada", 9),
    pad("≥S guard", 9),
  ].join(" ");
  const lines = [
    `temporada ${r.seasonMinutes} min · ${params.days} días · banner ${params.bannerDays} días · tirada ${params.economy.pullCost} · spark ${params.pool.pity} · destacada ${params.pool.featuredSharePm ?? 0}‰ del ${topRate(params)}‰`,
    head,
  ];
  for (const p of r.profiles)
    lines.push(
      [
        p.profile.padEnd(14),
        pad(f2(p.seasonsPerDay), 7),
        pad(f1(p.boxesPerWeek), 8),
        pad(String(Math.round(p.earnedPerWeek)), 8),
        pad(String(Math.round(p.dismantlePerWeek)), 9),
        pad(String(Math.round(p.spentPerWeek)), 8),
        pad(f2(p.sinkFaucet), 5),
        pad(f2(p.bottlesBoughtPerDay), 7),
        pad(day(p.featuredMedian), 9),
        pad(day(p.featuredP90), 4),
        pad(`${f1(p.featuredWithinPm / 10)}%`, 10),
        pad(f2(p.gradePerBox), 10),
        pad(f2(p.keptGrade), 9),
        pad(`${f1(p.keptSOrBetterPm / 10)}%`, 9),
      ].join(" "),
    );
  if (params.pool.featured.length === 0) {
    lines.push(
      `banner parejo · niveles con ${params.extraCopies.join("/")} copias extra de la favorita`,
    );
    lines.push(
      [
        "perfil".padEnd(14),
        pad("las 5 p50", 10),
        pad("p90", 5),
        pad("tiene", 7),
        ...params.extraCopies.flatMap((_, i) => [
          pad(`N${i + 2} p50`, 8),
          pad("p90", 5),
          pad("llega", 7),
        ]),
        pad("canjes", 7),
      ].join(" "),
    );
    for (const p of r.profiles)
      lines.push(
        [
          p.profile.padEnd(14),
          pad(day(p.completeMedian), 10),
          pad(day(p.completeP90), 5),
          pad(`${f1(p.completePm / 10)}%`, 7),
          ...p.levels.flatMap((l) => [
            pad(day(l.median), 8),
            pad(day(l.p90), 5),
            pad(`${f1(l.pm / 10)}%`, 7),
          ]),
          pad(f2(p.sparkPerAgent), 7),
        ].join(" "),
      );
  }
  lines.push(
    `mezcla: s/f ${f2(r.sinkFaucetMix)} · Gini plumas ganadas ${f2(r.giniEarned)} · saldos ${f2(r.giniBalance)} · misma habilidad: corr(botellas compradas, cajas) ${f2(r.corrMoneyBoxes)} · (…, nota por caja) ${f2(r.corrMoneyGrade)} · (…, nota guardada) ${f2(r.corrMoneyKept)}`,
  );
  return lines;
}

const topRate = (p: EconParams) => p.pool.rates[topRarity(p.pool)] ?? 0;

const isMain = process.argv[1]?.endsWith("econ-sim.ts") || process.argv[1]?.endsWith("econ-sim.js");
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const durations = argString(args, "durations", "10,20,30,40")
    .split(",")
    .map((s) => Number.parseInt(s, 10));
  const agents = num(args, "agents", 200);
  const seed = argString(args, "seed", "econ");
  const profiles = profilesFrom(args);
  const reports: { params: Omit<EconParams, "grades">; report: PopulationReport }[] = [];
  for (const minutes of durations) {
    const params = paramsFrom(args, minutes);
    const report = runPopulation(params, profiles, agents, seed);
    console.log(renderReport(report, params).join("\n"));
    console.log("");
    const { grades: _, ...rest } = params;
    reports.push({ params: rest, report });
  }
  const out = argString(args, "out", "out/econ-sim.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(
    out,
    `${JSON.stringify({ seed, agents, profiles, gradesFrom: paramsFrom(args, 0).grades.command, reports }, null, 2)}\n`,
  );
  console.log(`wrote ${out}`);
}
