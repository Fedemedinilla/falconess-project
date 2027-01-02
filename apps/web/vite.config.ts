import { execFileSync } from "node:child_process";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { artifactPage } from "./scripts/artifact-plugin.ts";
import { pixiWithoutNetwork } from "./scripts/pixi-plugin.ts";
import { ART_MODE, raceArt } from "./scripts/race-art-plugin.ts";

/** The game-master build and the private page start at their own entry: the players' sees neither. */
const startsAt = (entry: string): Plugin => ({
  name: "own-entry",
  transformIndexHtml: {
    order: "pre",
    handler: (html) => html.replace("/src/main.tsx", entry),
  },
});

/** The commit a page is made of, and whether something in it was not committed. */
const builtFrom = () =>
  execFileSync("git", ["describe", "--always", "--dirty"], { encoding: "utf8" }).trim();

/**
 * `vite` / `vite build`: the standard app (dist/). `vite build --mode artifact`: one HTML fragment
 * with everything inlined, for the claude.ai Artifact testers open (dist-artifact/).
 * `vite build --mode gm`: the game-master build (dist-gm/), the app with the panel of
 * `src/gm/flag.ts` and the PvP tool at `#creador`, published apart from the demo.
 * `vite build --mode arte`: the full-screen race with its art, still provisional, in one file to look
 * at in private (out/arte/, never published).
 */
export default defineConfig(({ mode }) => {
  const artifact = mode === "artifact";
  const art = mode === ART_MODE;
  return {
    base: "./",
    // one file has no version.txt next to it: the frame meter says this
    ...(art ? { define: { "import.meta.env.VITE_BUILD": JSON.stringify(builtFrom()) } } : {}),
    // public/ (the story-mode demo, its music) ships with the site, never inside the single page
    publicDir: artifact || art ? false : "public",
    plugins: [
      react(),
      pixiWithoutNetwork(),
      raceArt(mode),
      ...(artifact ? [viteSingleFile(), artifactPage()] : []),
      ...(mode === "gm" ? [startsAt("/src/gm/pvp/main.tsx")] : []),
      ...(art ? [startsAt("/src/gm/carrera/main.tsx"), viteSingleFile()] : []),
    ],
    build: {
      outDir: artifact
        ? "dist-artifact"
        : art
          ? "../../out/arte"
          : mode === "gm"
            ? "dist-gm"
            : "dist",
      emptyOutDir: true,
      target: "es2022",
      // no modulepreload polyfill: the page has one script and must not fetch anything
      modulePreload: { polyfill: false },
    },
  };
});
