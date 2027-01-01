import type { Plugin } from "vite";

/** The ways Pixi's own code could ask the network for something. */
const CALLS = /\bfetch(?=\s*\(|:)|\b(?:Worker|XMLHttpRequest|importScripts)(?=\s*\()/g;

/** `code` with every one of them under a name nobody defines: calling it throws. */
export const withoutNetwork = (code: string): string => code.replace(CALLS, "noNetwork");

/**
 * The pages load nothing, and Pixi's loaders come along even if nobody uses them: in the built pages
 * they cannot reach the network (ADR-0056). Art gets in as bytes that are already in the page.
 */
export const pixiWithoutNetwork = (): Plugin => ({
  name: "pixi-without-network",
  apply: "build",
  transform(code, id) {
    if (!/\/node_modules\/pixi\.js\//.test(id.replaceAll("\\", "/"))) return null;
    const safe = withoutNetwork(code);
    return safe === code ? null : { code: safe, map: null };
  },
});
