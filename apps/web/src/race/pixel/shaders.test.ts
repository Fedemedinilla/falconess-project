import { describe, expect, it } from "vitest";
import {
  GROUND_FRAGMENT,
  MARK_FRAGMENT,
  PICTURE_FRAGMENT,
  SKY_FRAGMENT,
  SPRAY_FRAGMENT,
  STAND_FRAGMENT,
  VEIL_FRAGMENT,
} from "./shaders";

/** What a program writes, without the magenta of a picture whose numbers never arrived. */
const written = (shader: string) =>
  [...shader.matchAll(/outColor=vec4\((.*?)\);/g)]
    .map(([, colour = ""]) => colour)
    .filter((colour) => colour !== "1.,0.,1.,1.");

describe("the light of the scene in the shaders", () => {
  it("the ground, the stands, the sky and the marks go dark with it", () => {
    for (const shader of [GROUND_FRAGMENT, STAND_FRAGMENT, SKY_FRAGMENT, MARK_FRAGMENT]) {
      expect(shader).toContain("vec3 lit(vec3 c){ return c*(1.-uSize.w*");
      expect(written(shader).length).toBeGreaterThan(0);
      for (const colour of written(shader)) expect(colour).toMatch(/^lit\(/);
    }
  });

  it("of the pictures only the posts do: the runners and the fire keep their colours", () => {
    const colours = written(PICTURE_FRAGMENT);
    expect(colours.filter((c) => c.startsWith("lit("))).toHaveLength(1);
    expect(colours.length).toBeGreaterThan(1);
    for (const shader of [VEIL_FRAGMENT, SPRAY_FRAGMENT])
      for (const colour of written(shader)) expect(colour).not.toContain("lit(");
  });
});
