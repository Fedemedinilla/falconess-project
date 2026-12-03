/**
 * The home's look (owner 2026-12-03, design «E · Velocidad»): a dark ground with diagonal speed
 * bands in the color of the team of the Falconess the player runs with. A team's content palette
 * is made for light screens; these are its colors as they read on the dark ground (Boneyard goes
 * green, the owner's pick; Lumière's ivory and Steinhaus's slate give way to their gold and
 * silver). Presentation only: the season never reads it.
 */
export type HomeTheme = {
  /** The bands, the active tab, the glow and the portraits' ring. */
  readonly accent: string;
  /** `accent` as «r g b», for its glow. */
  readonly accentRgb: string;
  /** The thin band under the big one. */
  readonly thin: string;
  /** A filled button and the grade seal, and the text on it. */
  readonly fill: string;
  readonly fillFg: string;
  /** The ground and the subtitle's color on it. */
  readonly bg: string;
  readonly sub: string;
};

/** The tab bar's ground, the same under every team. */
export const HOME_BG = "#07090d";

export const THEMES: Readonly<Record<string, HomeTheme>> = {
  koryu: {
    accent: "#e2402f",
    accentRgb: "226 64 47",
    thin: "#f1c40f",
    fill: "#c0392b",
    fillFg: "#ffffff",
    bg: "#10151d",
    sub: "#ffc9c2",
  },
  altair: {
    accent: "#2ec4f1",
    accentRgb: "46 196 241",
    thin: "#ffffff",
    fill: "#2ec4f1",
    fillFg: "#0e1726",
    bg: "#0b1322",
    sub: "#b9e9fb",
  },
  boneyard: {
    accent: "#8fa04a",
    accentRgb: "143 160 74",
    thin: "#b5541f",
    fill: "#8fa04a",
    fillFg: "#14202b",
    bg: "#12130d",
    sub: "#d3ddb0",
  },
  lumiere: {
    accent: "#c9a227",
    accentRgb: "201 162 39",
    thin: "#f5f0e1",
    fill: "#c9a227",
    fillFg: "#1d1704",
    bg: "#12100c",
    sub: "#f0e2b0",
  },
  steinhaus: {
    accent: "#c8d0d8",
    accentRgb: "200 208 216",
    thin: "#8a9bad",
    fill: "#c8d0d8",
    fillFg: "#14202b",
    bg: "#0f1317",
    sub: "#d9dfe5",
  },
};

/** A team's theme; Kōryū's for a team without one (or none yet). */
export function themeFor(teamId: string | undefined): HomeTheme {
  return (teamId !== undefined ? THEMES[teamId] : undefined) ?? (THEMES.koryu as HomeTheme);
}

/** The theme as the custom properties the home's styles read. */
export function themeVars(t: HomeTheme): Record<string, string> {
  return {
    "--h-acc": t.accent,
    "--h-acc-rgb": t.accentRgb,
    "--h-thin": t.thin,
    "--h-fill": t.fill,
    "--h-fill-fg": t.fillFg,
    "--h-bg": t.bg,
    "--h-sub": t.sub,
  };
}
