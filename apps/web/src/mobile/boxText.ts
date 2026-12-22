import type { BlackBox } from "@falconess/schema";
import { gameText, gameTextOr, ui } from "../text/ui";

/**
 * «Caja negra: Agilidad ★★ · Remate A», then what a farming season's box adds (ADR-0020): its
 * distance, its skills and their stars, its unique skill and its parents («· Sprint A · 2
 * habilidades (★★ ★) · única: Golpe en picada ★ · +2 de sus padres»).
 */
export function boxText(box: BlackBox): string {
  const f = box.factors;
  const parts = [
    ui("ui.m.box.line", {
      stat: gameText(`stat.${f.stat.stat}`),
      stars: "★".repeat(f.stat.stars),
      position: gameText(`position.${f.aptitude.key}`),
      letter: f.aptitude.letter,
    }),
  ];
  if (f.distance !== undefined && box.charges !== undefined)
    parts.push(
      ui("ui.m.box.more.distance", {
        distance: ui(`ui.flight.distance.${f.distance.key}`),
        letter: f.distance.letter,
      }),
    );
  if (f.skills.length > 0 && f.skillStars !== undefined)
    parts.push(
      ui("ui.m.box.more.skills", {
        n: f.skills.length,
        stars: f.skillStars.map((n) => "★".repeat(n)).join(" "),
      }),
    );
  if (f.unique !== undefined)
    parts.push(
      ui("ui.m.box.more.unique", {
        skill: gameTextOr(`skill.${f.unique.skill}`, f.unique.skill),
        stars: "★".repeat(f.unique.stars),
      }),
    );
  if (box.ancestors !== undefined && box.ancestors.length > 0)
    parts.push(ui("ui.m.box.more.ancestors", { n: box.ancestors.length }));
  return parts.join(" · ");
}
