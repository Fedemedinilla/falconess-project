import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { artifactPage } from "./scripts/artifact-plugin.ts";

/**
 * `vite` / `vite build`: the standard app (dist/). `vite build --mode artifact`: one HTML fragment
 * with everything inlined, for the claude.ai Artifact testers open (dist-artifact/).
 * `vite build --mode gm`: the game-master build (dist-gm/), the app with the panel of
 * `src/gm/flag.ts`, published apart from the demo.
 */
export default defineConfig(({ mode }) => {
  const artifact = mode === "artifact";
  return {
    base: "./",
    // public/ (the story-mode demo, its music) ships with the site, never inside the single page
    publicDir: artifact ? false : "public",
    plugins: [react(), ...(artifact ? [viteSingleFile(), artifactPage()] : [])],
    build: {
      outDir: artifact ? "dist-artifact" : mode === "gm" ? "dist-gm" : "dist",
      emptyOutDir: true,
      target: "es2022",
      // no modulepreload polyfill: the page has one script and must not fetch anything
      modulePreload: { polyfill: false },
    },
  };
});
