import { type Frame, RaceArtSheets } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { getContent } from "../../content/load";
import { runnerLook } from "./look";
import { readPackage } from "./testing/package";

const sheets = RaceArtSheets.parse(readPackage("sheets.json"));
const content = getContent();
const frames = [...content.frames.values()];
const falconess = [...content.falconess.keys()];
const frame = (id: string): Frame => {
  const f = content.frames.get(id);
  if (!f) throw new Error(id);
  return f;
};
const rival = (id: string) => runnerLook(sheets, { falconessId: null, frame: frame(id) });

describe("how a runner looks", () => {
  it("every Falconess and a rival, on every frame of the game, can be drawn", () => {
    expect([frames.length, falconess.length]).toEqual([13, 10]);
    for (const falconessId of [...falconess, null])
      for (const f of frames) {
        const look = runnerLook(sheets, { falconessId, frame: f });
        const name = `${falconessId} on ${f.id}`;
        const body = sheets.bodies[look.body];
        expect([body?.wing, body?.run], name).toEqual([look.wing, look.run]);
        expect(sheets.fires, name).toHaveProperty([look.fire]);
        expect(sheets.palettes, name).toHaveProperty([look.palette]);
        expect(sheets.palettes, name).toHaveProperty([look.facePalette]);
        if (look.dive !== null) expect(sheets.dives, name).toHaveProperty([look.dive]);
        expect(look.standIns, name).not.toContain("maker");
      }
  });

  it("a frame draws its wing, or the one of its style", () => {
    expect(Object.fromEntries(frames.map((f) => [f.id, rival(f.id).wing]))).toEqual({
      "caracara-signature": "mule",
      "cernicala-signature": "nimbus",
      "peregrina-signature": "shiden",
      erzherzog: "mule",
      etoile: "shiden",
      falke: "falke",
      hayate: "mule",
      horizon: "falke",
      kite: "falke",
      mule: "mule",
      nimbus: "nimbus",
      shiden: "shiden",
      sylphe: "nimbus",
    });
    expect(rival("shiden").standIns).toEqual([]);
    expect(rival("etoile").standIns).toEqual(["wing"]);
  });

  it("a rival is the common body of her wing, in her maker's colours and fire", () => {
    expect(rival("etoile")).toEqual({
      body: "rival-mohawk",
      wing: "shiden",
      run: "piston",
      dive: null,
      fire: "lumiere",
      palette: "rival-mohawk/lumiere",
      facePalette: "face/rival-mohawk/lumiere",
      standIns: ["wing"],
    });
  });

  it("Peregrina is herself on any frame, with the wing she is drawn with", () => {
    const on = (id: string) => runnerLook(sheets, { falconessId: "peregrina", frame: frame(id) });
    expect(on("shiden")).toMatchObject({
      ...{ body: "peregrina", wing: "shiden", run: "dagger", dive: "rayo", fire: "ambar" },
      standIns: [],
    });
    expect(on("nimbus")).toEqual({ ...on("shiden"), standIns: ["wing"] });
  });

  it("a Falconess without a look runs as a common body, and says so", () => {
    const wear = { falconessId: "azora", frame: frame("nimbus") };
    expect(runnerLook(sheets, wear)).toEqual({ ...rival("nimbus"), standIns: ["body"] });
  });

  it("ids the package has never seen still draw", () => {
    const strange = { id: "constructor", style: "glide", manufacturer: "to-string" } as const;
    const look = runnerLook(sheets, { falconessId: "constructor", frame: strange });
    expect(look).toMatchObject({ wing: "falke", standIns: ["body", "wing", "maker"] });
    expect(sheets.palettes).toHaveProperty([look.palette]);
  });
});
