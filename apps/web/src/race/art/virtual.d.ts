/** The art of the Demo in the private page, null in the others (`scripts/race-art-plugin.ts`). */
declare module "virtual:race-art" {
  const art: import("./look").RaceArt | null;
  export default art;
}
