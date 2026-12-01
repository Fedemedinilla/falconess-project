import type { BlackBox } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { boxText } from "./EndScreen";

const old: BlackBox = {
  id: "b",
  rulesetVersion: "v3",
  falconessId: "peregrina",
  grade: "A",
  factors: {
    stat: { stat: "agility", stars: 2 },
    aptitude: { kind: "position", key: "closer", letter: "A", stars: 2 },
    distance: { key: "sprint", letter: "A" },
    skills: ["clean-start"],
    frameAffinity: "altair",
  },
  seed: "s",
  inputsHash: "0",
};

describe("boxText: a box in one line", () => {
  it("an older box: its stat and its letter only, as before", () => {
    expect(boxText(old)).toBe("Caja negra: Agilidad ★★ · Remate A");
  });

  it("a farming season's box (ADR-0020): also its distance, skills, unique skill and parents", () => {
    const box: BlackBox = {
      ...old,
      factors: {
        ...old.factors,
        skills: ["clean-start", "last-gasp"],
        skillStars: [2, 1],
        unique: { skill: "stoop-strike", stars: 1 },
      },
      ancestors: [{ falconessId: "caracara", factors: old.factors }],
      charges: 2,
    };
    const line = boxText(box);
    expect(line.startsWith("Caja negra: Agilidad ★★ · Remate A · ")).toBe(true);
    expect(line).toContain("2 habilidades (★★ ★)");
    expect(line).toContain("única: Golpe en picada ★");
    expect(line).toContain("+1 de sus padres");
  });
});
