# Agent instructions

## Working in the repo

- Before editing, verify the fetch and push URLs point to
  [BlindsidedGames/IdleDysonSwarm](https://github.com/BlindsidedGames/IdleDysonSwarm).
  Fetch `origin/main`, inspect `git status -sb` and `git worktree list`, and
  start each task on a short `Matt/<kebab-case>` feature branch from that tip.
  Resume the existing branch and checkout when continuing the same task.
- Use the primary checkout when free. If another task, playtest or unrelated
  changes would be disturbed, use a separate linked worktree. Never switch
  another task's branch or stash its changes. See the
  [Git workflow](.agents/workflows/git-auto-pr.md) for commands.
- Verify the affected game flows below. A worktree isolates source files only.
  Use an isolated browser profile or debug app with a disposable save. Keep
  player saves, Cloud data, signing files and release artifacts intact.
- Review and merge through a PR to `main` on sign-off. Use `$finish` when
  requested. If unfinished, report the branch, checkout, commit, uncommitted
  work and next step. Merging does not authorize a build upload or deployment.

## Testing policy

- The only approved automated tests are the minimal save-safety suite explicitly
  listed in `vitest.save-safety.config.ts`, run with `npm run test:save-safety`.
  Its scope is lossless saves, interrupted publication, startup recovery,
  Classic/Modern isolation and migration/import safety, stale-writer and Cloud
  conflict protection, and the two offline cases (credit once after restart and
  retry after failed publication). Maintain these focused cases and their small
  storage/Cloud fakes; do not add unrelated tests or restore the wider suite.
  Expanding this exception requires Matthew's explicit request.
- Outside that suite, only write a temporary, disposable test very rarely, when it is genuinely
  needed to investigate something that cannot reasonably be checked in the
  actual game. Keep it out of commits and remove it after the investigation.
- Verify changes in the running game, using the affected player flows and
  representative saves, screen sizes, and states. Report what was actually
  checked and any remaining gaps.
- The implementation is the contract for how the game works. Do not preserve
  obsolete behavior or constrain a requested change to satisfy unit tests.
- TypeScript, lint, build, data-integrity, and packaging checks may remain;
  they do not replace validation in the game.
- The rest of the former automated suite remains on `test-archive-2026-10-16`.
  The approved tests complement actual-game validation; do not add test-only
  production APIs or freeze gameplay balance to satisfy them.

## UI and player-facing text

- Before UI/layout/copy work, apply the project [IDS UI skill](.agents/skills/ids-ui/SKILL.md),
  which loads the [compact mandatory core](docs/ui-style-guide.md).
  Then open only applicable linked reference sections and component source; do
  not routinely load the full reference, audit, history or unrelated screen specs.
- For Simulations work only, also read the [current specification](docs/plans/simulations-current-specification-2026-10-08.md).
- Reuse the named reference pattern; record a justified genuinely new exception
  and its approval status. Prototypes/assistant proposals are not approvals.
- Complete the core's reference comparison and visual checklist, including
  applicable app scales, mobile/long locale, actual targets and touch/keyboard
  meaning. Tests alone are not visual acceptance; report unverified hosts/states.
- Update the guide when Matthew approves shared conventions; preserve protected
  screen-specific designs. Documentation is a review hook, not automated enforcement.

## Deployment shorthand

Every release requires current, translated in-game Wiki patch notes. Follow the
[patch notes checklist](docs/platform/release-candidate-workflow.md#required-patch-notes)
before packaging and again before promotion. Store notes do not satisfy this requirement.

Use the [internal release runbook](docs/platform/internal-release.md) for staging, retries and verification.

- **“Deploy”** means release to players on Google Play, the Apple App Store
  and Steam. Verify each public release separately. Report pending reviews
  and any actions needed before players can get the update.
- The playable website beta (`/play/`) is permanently cancelled. Keep browser
  builds for local development and testing only.
- When Matthew says **“deploy to internal”**, deploy the current changes to all
  three destinations: upload and release to **Google Play internal testing**;
  upload to **App Store Connect** and make the build available to **Internal
  TestFlight** testers; and upload and activate the build on the **Steam beta
  branch**. No separate request for each platform is needed.
  Verify tester availability on each platform and report any blockers. An
  internal-only request excludes production, App Review and Steam live promotion.
- An explicit narrower scope overrides this shorthand.

## Game artwork

- Before creating or changing skill/augment icons or related game symbols, read
  [the icon artwork workflow](docs/skill-icon-artwork.md). Start with the original
  high-resolution masters and reuse their shapes; do not imitate runtime thumbnails.

## Automated browser testing on macOS

- Launch Chrome or Chromium used for automated game tests, performance checks,
  screenshots, or visual QA with `--use-mock-keychain` on macOS.
- Use a disposable, isolated browser profile for these checks. Ensure custom
  launchers and scripts pass the flag; do not assume the automation framework
  supplies it.
- If a test launcher omits the flag, update it before running browser checks.
  These tests must not request access to the user's real macOS Keychain or rely
  on the user repeatedly selecting “Always Allow”.
- Keep this setting scoped to isolated test browsers; do not apply it to the
  user's personal browser profile or sessions that need existing signed-in data.

## App promotions

- Before changing the game catalog, banner workflow, or offline promotion cache, read [docs/website-managed-promotions.md](docs/website-managed-promotions.md). The website owns catalog content; IDS ships a verified fallback.

## Gameplay analytics

- Anonymous gameplay balance stats (90-day rolling) are collected in Cloudflare Workers Analytics Engine (`ids_gameplay_events`) and queried with `npm run analytics:report` (requires `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the local environment).
- See [docs/gameplay-analytics.md](docs/gameplay-analytics.md) for the event schema, report flags, and privacy boundaries.

## Local Apple sign-in

- Before App Store Connect browser sign-in on this PC, read `AGENTS.local.md`
  if present. It points to the shared Windows credential helper; never put
  credential values in this repository or tool output.
