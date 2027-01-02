/** The art of the Demo in the builds that bring it, null in the others (`scripts/race-art-plugin.ts`). */
declare module "virtual:race-art" {
  const art: import("./look").RaceArt | null;
  export default art;
}
