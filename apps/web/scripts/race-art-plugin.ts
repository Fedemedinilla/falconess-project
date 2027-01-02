import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

/** The mode of the private page that shows the race with its art. Nothing publishes it. */
export const ART_MODE = "arte";

const NAME = "virtual:race-art";
const DEMO = fileURLToPath(new URL("../src/race/art/demo", import.meta.url));

/**
 * The builds with the art: the private page, and the site's, where only the trial of the new race
 * reads it, behind its button (ADR-0057, «El botón de prueba»).
 */
const WITH_ART = new Set([ART_MODE, "production", "development"]);

/**
 * `virtual:race-art`: the art package of the Demo, and null in the builds without it. It is still
 * provisional, so no module of the app names its files: this is the only door, and
 * `player-build.test.ts` watches what goes through it.
 */
export const raceArt = (mode: string): Plugin => ({
  name: "race-art",
  resolveId: (id) => (id === NAME ? `\0${NAME}` : null),
  load(id) {
    if (id !== `\0${NAME}`) return null;
    if (!WITH_ART.has(mode)) return "export default null;";
    const from = (file: string) => JSON.stringify(`${DEMO}/${file}`);
    return [
      `import manifest from ${from("manifest.json")};`,
      `import sheets from ${from("sheets.json")};`,
      `import runners from ${from("runners.webp?inline")};`,
      "export default { manifest, sheets, runners };",
    ].join("\n");
  },
});
