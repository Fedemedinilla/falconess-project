# Commands

Every root `pnpm` script of `package.json`, one line each (`tests/repo/commands.test.ts` keeps
this list and the scripts in sync). Arguments after `--` go to the script.

- `pnpm install --frozen-lockfile`: install the workspace exactly as locked (CI does the same).
- `pnpm typecheck`: `tsc -b` over every package plus the tests and benchmarks (tsconfig.tests.json).
- `pnpm test`: the whole Vitest suite, golden logs and determinism checks included.
- `pnpm test:watch`: Vitest in watch mode.
- `pnpm test:golden`: only the golden logs and determinism checks (`race/golden.test.ts` for
  tests/golden/v1, `race/golden-v3.test.ts` for tests/golden/v3, ADR-0011).
- `pnpm golden:update -- --yes [--set v1|v3|v4|v5] [--only g01-sprint-generic]`: rewrite
  tests/golden/v1, or tests/golden/v3 with `--set v3`, or tests/golden/v4 with `--set v4`
  (ADR-0027), or tests/golden/v5 with `--set v5` (ADR-0033 §2, on the v5's season content and its
  own tracks) (lead + ADR).
- `pnpm bench`: race benchmark; fails if the v1 canyon p95 exceeds 5 ms per race. It also
  reports v3 on the Travesía (3600 m) and the sprint; the v3 gate is B7 of `pnpm balance:barandas`
  (median of five runs), since one run's p95 swings around 5 ms.
- `pnpm lint`: Biome format and lint check, read only (CI runs it).
- `pnpm lint:fix`: Biome with `--write`; review `git diff docs/` afterwards (it formats Markdown).
- `pnpm content:validate`: parse every content JSON and check the cross references.
- `pnpm content:track-demands [-- --ruleset v3|v4] [--races 1600] [--bases v3a,v3b] [--check]`:
  measure what each catalogue track asks for (the B5 probe and the rival curve, docs/formulas.md
  «Lo que pide una pista») and write the letters into `calendars/<ruleset>.json` (`trackDemands`,
  v3 by default); `--check` only compares.
- `pnpm sim -- --seed 42 --falconess peregrina`: one season with the ruleset's reference policy
  (v2: the careful one; v1: the lowest stat), turn by turn: vigor as a draining bar, mood with its
  training multiplier, each week's causes of a mood or vigor change and its luck event (🎲, with
  its texts and the stats, mood and vigor it gives, as in the web's «Lo que pasó»).
  `--ruleset v1|v2|v3|v4` plays the old rules; the default is `CURRENT_RULESET` (v5 since
  ADR-0033: skills as a pillar, the workshop teaches only skills, no Némesis; the v4 was v3's
  flight race and season with the Technique that executes).
- `pnpm play -- --seed 42 --falconess peregrina`: interactive text season (PT0) with the same
  week summary and, next to each training, its gains, vigor cost and failure, injury and mood-drift
  chance from the sim; after a goal race finished 3rd or worse it says what to train (race-view's
  `raceAdvice`). On a goal race week it asks, after the action, for her race position (Punta,
  Pelotón, Acecho, Remate, with her letter in each; Enter, or the number of her wings' own one,
  keeps the one of the wings she races with and saves no `position`, as the web does, ADR-0008)
  and the week's race line names the position she ran. `--ruleset` as in
  `pnpm sim`; on exit it prints the run in the web's save format, ruleset version included.
- `pnpm sim:race -- --seed 1 --course ridge`: one race, classification (with each runner's
  position and letter), timeline and events; the "why" of each runner ends with what to train
  ("consejo"). `--position lead|pack|stalk|closer` sets the player's race position (default: her
  wings' one; rivals keep theirs, ADR-0008). `--ruleset v1|v2|v3|v4` (default v4, ADR-0027); on v3+
  `--course` also takes the catalogue tracks (steps, overlook, breakaway, circuit, open-sky,
  crossing) and a VUELO block lists each runner's gesture, takeoffs, dives, line fights, hp paid
  and the kick shortened on low hp (`pnpm play`'s race summary prints the player's line).
- `pnpm sim:batch -- --runs 10000`: balance batch of BRIEF §12 (docs/balance-batch.md), with the
  v1-era metrics S1-S8; CI no longer reports it (`balance.yml` runs the guardrails, ADR-0010).
  `--ruleset v1|v2|v3|v4|v5`, default `CURRENT_RULESET` (v5 since ADR-0033); S7 plays the
  ruleset's reference policy (`apps/cli/src/policy.ts:497-500`): attentive on v3 to v5, careful on
  v2, and lowest stat on v1, as `5f0fd65` did (ADR-0006 «Métrica 7 en v2 y CI»). A fail verdict is
  only reported: it exits 1 on a DNF or when the batch's wall time reaches `--max-wall-ms n`
  (`apps/cli/src/batch/gate.ts:51-66`; CI's batch-smoke uses 12000, ADR-0023,
  `.github/workflows/ci.yml:130`).
- `pnpm sim:season-batch -- --runs 500`: seasons with the ruleset's reference policy (v2: careful,
  v1: lowest stat, byte for byte the v1 output of `5f0fd65` apart from the `ruleset v1` header
  line, until ADR-0007 removed biomes and wind), stat curve and grades, goal races won and by place, goal pass rates. `--ruleset` as in
  `pnpm sim` (default v3; on v3 metric 7 per Falconess is guardrail B4's number). `--loaded-boxes`
  (v5, ADR-0042) prints two columns per Falconess instead: her seasons with two 3★ boxes full of the
  golds her repertoire leaves out, and with the same boxes without skills
  (`apps/cli/src/season-batch.ts:366`). Report only: no guardrail plays inherited skills. Reference
  policy only: with another `--policy` it stops.
  Its seasons start as the game's (ADR-0049): the leaner stats and the reference player's two companions, Kōryū and
  Altair (`apps/cli/src/balance/new-numbers.ts`, `docs/design/medida-companeras.md`). So do the guardrails' B4 and E1,
  `race-plan-report.ts`, the repertoire measure, `pnpm sim` and `pnpm play`, which asks for the two.
- `pnpm balance:barandas`: the eight balance guardrails B1-B8 of race v3 (ADR-0010) and
  Exigente's E1 (ADR-0012; `apps/cli/src/balance-barandas.ts:2`; docs/design/barandas-balance.md),
  measured as `apps/cli/src/balance/barandas.json` says (two seed bases, 1600 races per cell,
  1000 seasons per Falconess and base; 18 min without cache on a 4-vCPU CI runner, PR #98; cached
  per engine in out/barandas/cache). Prints PASA / FALLA / FRÁGIL per guardrail, writes
  out/barandas/barandas-<label>.{json,md} and exits 1 if one fails or has no data. **Required, in
  full, for every balance change** (paste the table in the PR). `-- --quick`: small samples, the CI
  gate on B8 (0 bytes) and on the harness, never a balance verdict. `--workers n`,
  `--bench-runs n`, `--label x`, `--skip-b8`, `--out dir` (`balance-barandas.ts:8-9`);
  `--ruleset vN` (F-10.0) measures another flight ruleset (v3 or later) with the same gates and adds
  `-vN` to the label (the F-10 PRs report v5 with it while CI keeps measuring `measurement.ruleset`);
  `--record-invariance` rewrites the B8 references (lead + ADR). `--report-only <ids>`: measured and
  printed, but their FALLA does not fail the run (no data still does). B7 gates the p50 ratio
  against v2 (≤ 1.75, ADR-0030), divided by the runner CPU's factor (ADR-0031, `cpuFactors` in
  `barandas.json`), which the machine's speed does not move, so CI runs the full
  guardrails in `.github/workflows/balance.yml` with every guardrail gating, on every push to playtest-ui or main that touches their inputs
  (text, scenes and chat alone do not) and on PRs labeled `balance` (owner 2026-12-11, CI minutes:
  other PRs get the `--quick` gate of `ci.yml`, and verify prints a notice when a PR touches the
  inputs without the label). A PR that moves balance numbers carries the label, so its full run
  goes with it before the merge.
- CI minutes (owner 2026-12-11): `verify` (lint, typecheck, tests with purity and goldens, content)
  and `barandas-quick` run on every PR. On a PR, `bench` and `batch-smoke` run only when it touches
  packages/sim, schema or content, and `e2e` only when it touches what the page is built from
  (`.github/scripts/ci-paths.sh`); on push every job runs. A skipped job reports «Skipped», which a
  required check counts as passed. `demo.yml` publishes only when the page or its inputs change. No
  artifact is kept over 14 days.
- `pnpm econ:sim`: the economy simulator of E0 (docs/design/economia-e0.md): five player profiles
  play 84 days with the energy, the account's rules and the gacha; per season length (`--durations
  10,20,30,40`) seasons and boxes, silver feathers earned and spent, days to the featured, Gini.
  Flags measure proposals without editing content (`apps/cli/src/economy/econ-sim.ts:1`); writes
  out/econ-sim.json.
- `pnpm dev`: the web app (apps/web: the phone game and the tester view) on the Vite dev server.
  The phone game is `#juego` (`apps/web/src/app/App.tsx:67`).
- `pnpm web:build`: apps/web to dist/ and the single-file tester page to dist-artifact/.
- `pnpm web:e2e`: both builds of apps/web, then its browser tests in Chromium (apps/web/README.md):
  seasons played by clicks, goal-race replays, copy and load, free race, the post-race tips, the
  phone game (`apps/web/playwright.config.ts:63`), the published page.

## apps/web scripts

Run with `pnpm --filter @falconess/web <script>` (`apps/web/package.json:6-15`). Only the root
scripts above are checked by `tests/repo/commands.test.ts`.

- `dev`: the Vite dev server (what `pnpm dev` runs).
- `build`: the standard app to dist/ (`apps/web/vite.config.ts:18`).
- `build:artifact`: the single-file page to dist-artifact/falconess-playtest.html.
- `build:gm`: the game-master build to dist-gm/: the app with the panel that moves energy and makes
  black boxes to order (`apps/web/src/gm/flag.ts`); published at …/gm/ next to the demo, with its
  own account: every browser key the game keeps there starts with `gm/`
  (`apps/web/src/game/storage.ts`). The Modo Historia page shares its language with the demo's.
- `build:demo`: `build:artifact`, then dist-demo/index.html, the same page with its own doctype,
  charset and viewport, to open as a file or from a static host (`apps/web/scripts/demo.mjs:1-4`).
- `preview`: `vite preview` of dist/.
- `test:e2e`: the three builds, then the `app`, `artifact` and `gm` Playwright projects (what
  `pnpm web:e2e` runs). `gm` runs on dist-gm/ on `E2E_PORT` + 1. `E2E_PORT` moves the servers, for
  parallel worktrees.
- `test:e2e:dev`: the `app` project on the dev server, where React's warnings fail a test.
- `test:e2e:shots`: `build`, then the screenshots for review (`shots` project, never in CI;
  `playwright.config.ts:13`).

Not a script: `node apps/web/scripts/trace-motion.mjs <url> [--cpu 4] [--steps a,b,c]` traces what
an animation costs on the compositor (frames dropped, paint and raster ms per tap) on a served
build; see `docs/design/rendimiento-web.md` §4.
