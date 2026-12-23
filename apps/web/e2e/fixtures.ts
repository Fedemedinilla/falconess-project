import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type BrowserContext, test as base, expect, type Page } from "@playwright/test";

/** The interface and game texts, read from the same es.json the page shows. */
const ES: Readonly<Record<string, string>> = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../../packages/content/text/es.json", import.meta.url)),
    "utf8",
  ),
);

/** An es.json text with its `{name}` placeholders filled (small integers only). */
export function t(key: string, vars: Readonly<Record<string, string | number>> = {}): string {
  const template = ES[key];
  if (template === undefined) throw new Error(`es.json has no key ${key}`);
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (whole, name: string) =>
    vars[name] === undefined ? whole : String(vars[name]),
  );
}

/** A regular expression for an es.json text whose placeholders can be anything. */
export function textPattern(key: string): RegExp {
  const escaped = t(key).replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped.replace(/\{[A-Za-z0-9_]+\}/g, ".+?")}$`);
}

export const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"] as const;

export function isFontUrl(url: string): boolean {
  try {
    return (FONT_HOSTS as readonly string[]).includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Everything the page says is wrong: console errors and uncaught exceptions. Each test that uses
 * the `page` fixture fails on any of them.
 */
export function watchErrors(page: Page, options: { allowFontFailures?: boolean } = {}): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    if (options.allowFontFailures && isFontUrl(message.location().url)) return;
    errors.push(`console: ${message.text()} (${message.location().url})`);
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

/** Answer Google Fonts with an empty stylesheet: the tests do not need the network. */
export async function stubFonts(page: Page): Promise<void> {
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: "text/css", body: "" }),
  );
}

/** What the game-master build puts before every browser key (src/game/storage.ts). */
export const GM_PREFIX = "gm/";

/**
 * A player who already chose her starter (ADR-0026 §8), so the tests open on the home as before:
 * before each page loads, an account without a starter gets `id` and her first copy. Its own spec
 * (`mobile-starter.spec.ts`) turns it off with `test.use({ starter: null })`.
 */
/**
 * The five at launch: a test account has them all (paso 8 lets a season start only with one she
 * owns), so every spec can run any of them; the Colección and Gacha specs write their own account.
 */
export const LAUNCH_FIVE = ["peregrina", "cernicala", "caracara", "alcotana", "eleonora"];

export async function seedStarter(
  context: BrowserContext,
  id: string,
  owns: readonly string[] = LAUNCH_FIVE,
  prefix = "",
): Promise<void> {
  await context.addInitScript(
    ({ starter, owns, prefix }) => {
      const key = `${prefix}falconess.juego.cuenta`;
      let account: Record<string, unknown> = { v: 1, feathers: 0, credited: [], firstGrade: [] };
      try {
        const raw = localStorage.getItem(key);
        if (raw !== null) account = JSON.parse(raw);
      } catch {
        return;
      }
      if (account.starter !== undefined) return;
      const owned = (account.owned ?? {}) as Record<string, number>;
      for (const f of [starter, ...owns]) owned[f] = Math.max(owned[f] ?? 0, 1);
      localStorage.setItem(key, JSON.stringify({ ...account, starter, owned }));
    },
    { starter: id, owns, prefix },
  );
}

type Fixtures = {
  /** Console errors and page errors seen so far (the fixture fails the test on any). */
  errors: string[];
  /** The starter the account already has (`seedStarter`); null: none, the choice shows. */
  starter: string | null;
};

/** The app tests: fonts stubbed, clipboard allowed, failing on any console error. */
export const test = base.extend<Fixtures>({
  starter: ["peregrina", { option: true }],
  errors: [
    async ({ page }, use) => {
      const errors = watchErrors(page);
      await use(errors);
      expect(errors, "console errors or uncaught exceptions").toEqual([]);
    },
    { auto: true },
  ],
  page: async ({ page, context, starter }, use, testInfo) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await stubFonts(page);
    const prefix = testInfo.project.name === "gm" ? GM_PREFIX : "";
    if (starter !== null) await seedStarter(context, starter, LAUNCH_FIVE, prefix);
    await use(page);
  },
});

export { expect };
