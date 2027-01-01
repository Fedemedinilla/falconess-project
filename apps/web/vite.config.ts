import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { artifactPage } from "./scripts/artifact-plugin.ts";
import { pixiWithoutNetwork } from "./scripts/pixi-plugin.ts";

/** The game-master build starts at its own entry, so the players' never sees its tools. */
const gmEntry: Plugin = {
  name: "gm-entry",
  transformIndexHtml: {
    order: "pre",
    handler: (html) => html.replace("/src/main.tsx", "/src/gm/pvp/main.tsx"),
  },
};

/**
 * `vite` / `vite build`: the standard app (dist/). `vite build --mode artifact`: one HTML fragment
 * with everything inlined, for the claude.ai Artifact testers open (dist-artifact/).
 * `vite build --mode gm`: the game-master build (dist-gm/), the app with the panel of
 * `src/gm/flag.ts` and the PvP tool at `#creador`, published apart from the demo.
 */
export default defineConfig(({ mode }) => {
  const artifact = mode === "artifact";
  return {
    base: "./",
    // public/ (the story-mode demo, its music) ships with the site, never inside the single page
    publicDir: artifact ? false : "public",
    plugins: [
      react(),
      pixiWithoutNetwork(),
      ...(artifact ? [viteSingleFile(), artifactPage()] : mode === "gm" ? [gmEntry] : []),
    ],
    build: {
      outDir: artifact ? "dist-artifact" : mode === "gm" ? "dist-gm" : "dist",
      emptyOutDir: true,
      target: "es2022",
      // no modulepreload polyfill: the page has one script and must not fetch anything
      modulePreload: { polyfill: false },
    },
  };
});
