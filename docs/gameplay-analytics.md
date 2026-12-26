# Gameplay analytics

Idle Dyson Swarm collects optional, anonymous gameplay balance telemetry to inform progression and challenge tuning. No account identity, email, name, IP address, or ad tracking ID is stored.

## Architecture

- **Client reporter:** [src/telemetry/analytics.ts](../src/telemetry/analytics.ts) (wired in [ReadyDysonSlice.tsx](../src/ui/gameplay/dyson/ReadyDysonSlice.tsx))
- **Player opt-out:** Settings → **Gameplay stats** → **Share anonymous gameplay stats** (`localStorage` key `idle-dyson-swarm.analytics.enabled.v1`, defaults to enabled).
- **Production collector:** `https://www.blindsidedgames.com/api/ids/analytics` (Cloudflare Pages Function in the BlindsidedGames website repository writing to Cloudflare Workers Analytics Engine dataset `ids_gameplay_events`, 90-day rolling retention).
- **Local testing override:** In development, reporting is disabled unless `localStorage['idle-dyson-swarm.analytics.dev-endpoint']` is set to a local collector URL.

## Querying live stats

Run the local CLI + HTML report generator from the repository root:

```bash
npm run analytics:report
```

Required environment variables (kept outside git):

- `CLOUDFLARE_API_TOKEN` (Cloudflare token with Workers Analytics Engine SQL read access)
- `CLOUDFLARE_ACCOUNT_ID`

Supported flags (pass after `--` with npm, e.g. `npm run analytics:report -- --days=7 --platform=android`):

- `--days=<1..90>` — rolling lookback window (default `30`)
- `--platform=<all|android|ios|steam|desktop|web>` — platform filter
- `--version=<all|x.y.z>` — app version filter
- `--demo` — generate a sample HTML report without calling Cloudflare

The command prints a Markdown summary to stdout and writes a visual dashboard to `output/ids-analytics-dashboard.html`.

## Dataset schema (`ids_gameplay_events`)

| Column | Meaning |
| --- | --- |
| `blob1` | Event type: `session_start`, `goal_reached`, `milestone`, `transcendence_purchase`, `challenge_event`, `skill_fracture` |
| `blob2` | Platform (`android`, `ios`, `steam`, `desktop`, `web`) |
| `blob3` | App version (e.g. `4.2.7`) |
| `blob4` | Random app-local install UUID (resets on reinstall) |
| `blob5` | Subject (e.g. `goal_1`, `firstInfinity`, `blank-slate`, `reality`, skill ID) |
| `blob6` | Action (`open`, `reached`, `unlock`, `upgrade`, `start`, `complete`, `abandon`, `fracture`) |
| `blob7` | Assist flags (`none`, `offline`, `boost`, `offline+boost`, `debug`; `debug` rows are excluded from reports) |
| `double1` | Duration in seconds (run time, milestone time, or challenge completion time) |
| `double2` | Primary numeric value (goal stage, transcendence count, unlock order, etc.) |
| `double3` | Offline / stored time seconds used |
| `double4` | Secondary numeric value (e.g. fractured skill count) |

### Shattered

The Shattered section groups `challenge_event` rows by the number of Fractured Fragment bases
(`double2`, 0–7) and event. `double4` counts assigned Fragment augments (0–14). Starts use
the loadout immediately before entering. Completions and abandons use the loadout immediately
before leaving and the elapsed simulated Quantum seconds in `double1`. An Overflow reset during
the challenge counts as an abandon. Players can Fracture and reassign skills during a run,
so totals at a given Fracture count do not form a matched completion rate.

Every accepted Shattered run counts, including replays. Saved best times are never backfilled
for Shattered because they do not record a loadout. No skill list or preset contents are sent.

> [!NOTE]
> When existing players upgrade into `4.2.7` for the first time, previously completed goals, milestones, and challenges are reported once on first load. Early challenge completion counts can therefore exceed new `start` counts until new runs accumulate.
