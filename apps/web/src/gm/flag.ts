/**
 * The game-master build (`vite build --mode gm`, owner 2026-12-01): a copy of the demo with buttons
 * to test items and consumables (energy bottles, black boxes made to order) without playing for
 * them. Published apart from the demo, with its own browser storage (`GM_PREFIX`, game/storage.ts);
 * a normal build never shows them. `env` is missing outside Vite (the native `web-flow` tests).
 */
export const GM: boolean = import.meta.env?.MODE === "gm";
