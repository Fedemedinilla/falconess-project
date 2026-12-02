import type { Grade } from "@falconess/schema";
import type { SimContext } from "./context.js";

/**
 * The silver feathers a finished season pays for `grade` (ADR-0021, «Números aplicados»): the
 * ruleset's own table when the economy has one (`feathersByRuleset`), else `feathersByGrade`, which
 * v1 and v2 keep so their recorded runs do not move (B8).
 */
export function seasonFeathers(ctx: Pick<SimContext, "ruleset" | "content">, grade: Grade): number {
  const economy = ctx.content.economy;
  if (!economy) return 0;
  return (
    economy.feathersByRuleset?.[ctx.ruleset.version]?.[grade] ?? economy.feathersByGrade[grade] ?? 0
  );
}
