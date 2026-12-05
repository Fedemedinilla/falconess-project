/**
 * The art is there before a screen shows it (owner 2026-12-05): on the published page every image
 * is a file of its own, fetched the first time a screen shows it, so the boxes' chibis came in
 * late. At boot the game fetches and decodes the Falconess' art, in the order the screens need it
 * (the splashes of the pick first), while the title screen waits for its tap. The images are held
 * here so the browser keeps them decoded.
 */
const held: HTMLImageElement[] = [];

export function preloadImages(urls: readonly string[]): void {
  for (const src of new Set(urls)) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    // an image that fails here shows its error where a screen uses it, not twice
    img.decode().catch(() => undefined);
    held.push(img);
  }
}
