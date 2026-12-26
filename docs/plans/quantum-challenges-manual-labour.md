# Quantum challenges and Manual Labour

## Scope and decisions

Eight Quantum challenges each grant two Catalysts once.
All Quantum challenges suppress Division, Quantum
Double IP and Quantum Entanglement without removing ownership or resetting Reality. Purchased boosts, Discovery, Avocato,
Fractured skills and Fracturing remain available. Infinity challenges retain
their previous rules. Reality-earned skill points remain available, including
points from upgrades purchased during a challenge. Older active saves recover
previously withheld Reality points once on load.

| Challenge | Rule |
| --- | --- |
| No Science | Existing Science/Research restriction |
| Short Circuit | Fixed two-second panel lifetime |
| Grounded | Planets and all megastructures cannot be purchased, generated or produce |
| Built by Hand | All facilities disabled, including starter/retained facilities and Manual Labour Assembly Lines |
| Hands Off | No facility purchases, including automation; one starter Assembly Line each reset; generated facilities work |
| Commitment Issues | No skill refunds, clear-all or replacement presets within an Infinity; edit preset queues for the next reset |
| Supply Shortage | Facility purchase growth factor is 2; generated facilities do not affect cost |
| Shattered | Unlock Fragments in Quantum, then complete a Quantum run using only Fragments and their augments |

Built by Hand requires Fractured Manual Labour before entry. Its first ten Bots
earn one SP, enough to assign Hand Assembly. The two impossible facility goals
become **50 Tinkers** and **250 Tinkers**, each still awarding one SP. Patient
Hands stored work counts. All other goals remain unchanged. Completion uses the
existing work counter and goal stage, so refunds/reload cannot repeat awards;
Infinity resets the ladder normally. No bonus starting SP is granted.

## Manual Labour tuning

The four Bot-work augments cost one SP. Hand Assembly requires Manual Labour; the other
three require Hand Assembly. All require the parent to be Fractured, and are
refundable. Their counters survive refunds/save/load but reset with Infinity and
Quantum. No new persistence service or save schema is needed.

- Each Hand Assembly activation completes two sequential actions every 0.2 game
  seconds. Each action grants `(completed Hand Assemblies + 1)^5` Bots,
  capped at `1e17` base Bots per action. No current-Bot input, no AI Manager
  requirement. Existing Assembly Line tinkering remains available alongside Bots. Completed work uses the existing
  augment runtime counter. Rapid clicking receives no initial-progress shortcut.
- Practice Makes Perfect: `2n / (n + 500)` additive yield bonus, where `n` is
  work completed while assigned. Approaches +200% rather than growing forever.
- Working Smarter: `min(2, 0.25 × log10(1 + levels))` additive yield bonus.
  Assembly Line research supplies levels before Discovery; completed Discoveries
  afterward. Research-disabled challenges suppress the retired research input.
- Patient Hands stores up to 42 gameplay seconds while idle. The next activation
  completes up to 420, 630 or 840 stored work actions plus the two fresh actions. Stored work
  follows the same increasing work/practice curve as holding, with 25% more Bots
  on the stored actions only. Both counters advance accordingly. The charge is
  consumed once; repeating cannot reuse it. Stored Time can fill the charge but
  never activates the button or produces manual Bots by itself.

Practice and Working Smarter add together, bounding their combined yield factor
at 5×. These are prototype tuning values, not a guarantee of final challenge
pacing. The removed current-Bot percentage was a positive feedback loop: ordinary
production and every manual payout made the next payout larger. Neither input
can compound the replacement curve.

Initial tuning is centralized in `manualLabourAugments.ts`. Existing paid Bot
boost applies once. Ordinary production multipliers are not silently applied to
manual grants. Artwork follows the original high-resolution masters.

Two refundable, one-point Cash & Science augments change the rate. Paid Overtime
adds 50%. Applied Science adds 50% while Working Smarter is assigned. At 0, 1 or
2 active bonuses the rate is 10, 15 or 20 Hand Assemblies per game second. The
original rate was 5. Neither augment changes ordinary Tinkering or awards passive
work. Hand Assembly and Practice count the individual actions in order. Outside
Built by Hand, eligible facility work still pays once per activation. Holding
the faster button with Hand Assembly assigned also speeds up those grants.
Patient Hands never stores facility grants.

## Shattered and Fragment augments

The [challenge contract](../contracts/infinity-challenges-contract.md) describes
assignment and reset rules. Augments also work in ordinary runs. Each one adds
one to the assigned Fragment count, including the two existing Production Scaling
augments. All 14 cost 26 Skill Points together. The maximum is 21 Fragments.

| Fractured base | First augment | Second augment |
| --- | --- | --- |
| Production Scaling | Compound Fragments (3 SP), existing production scaling | Reductive Scaling (3 SP), existing price reduction |
| Progressive Assembly | Parallel Lines (2 SP) doubles Assembly Line output | Shared Blueprints (1 SP) adds 25% AI Manager output per Fragment |
| Monetary Policy | Compound Interest (2 SP) doubles Cash for each group of four Fragments | Government Funding (1 SP) adds 10% of final Cash production as Science, or +10% Discovery speed |
| Panel Warranty | Extended Coverage (2 SP) doubles the added lifetime | Insurance Claim (1 SP) adds one decay credit per Fragment for each decayed panel |
| Regulated Academia | Peer Review (2 SP) doubles its bonus | Research Grants (1 SP) adds 50% Science or 5% Discovery speed per Fragment |
| Terraforming Protocols | Rapid Colonisation (2 SP) doubles the Planets from this skill | Industrial Expansion (2 SP) generates one Data Center per game second per Fragment |
| Fragment Assembly | Missing Pieces (1 SP) lowers the threshold from five Fragments to three | Complete Picture (3 SP) changes ×3 to ×6 when all seven **base** Fragments are assigned |

Terraforming Protocols works independently and contributes once when Scientific
Planets is also active. Short Circuit still fixes panel lifetime at two seconds.
No Science suppresses the extra Science. Grounded blocks Planets but permits
direct Data Centers. Built by Hand blocks both.

For live observations, see [Shattered analytics](../gameplay-analytics.md#shattered).

## Balance playthroughs (25 December 2026)

Local runs used copies of the late-Quantum progression fixture with 27 Secrets,
16 starting Skill Points, level 15 Cash and Science boosters, Tier 1 Reality
(2×), automatic research and purchases, and auto-Infinity at 1 IP. The times
below are game time with stored time and the optional Bot boost off.

### Built by Hand

Each run held Tinker with Hand Assembly, Practice Makes Perfect and Working
Smarter. The time to 42 IP stops on the last automatic Infinity. The saved best
also includes the wait for autosave and the subsequent manual Quantum Leap.

| Loadout | Work per game second | First IP | 42 IP | Time saved | Saved best |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 5 | 6m 59s | 4h 51m 48s | Baseline | 4h 52m 18.97s |
| Two completions | 10 | 3m 31s | 2h 26m 03s | 49.9% | 2h 26m 43.21s |
| Paid Overtime | 15 | 2m 21s | 1h 37m 23s | 66.6% | 1h 38m 5.22s |
| Both speed augments | 20 | 1m 46s | 1h 13m 03s | 75.0% | 1h 14m 2.99s |

The final loadout reached 42 IP in 4,382.730 game seconds in both the browser
and a continuous touch hold on the Pixel 7 emulator. With 2× Reality, that
was 36m 31s of elapsed time. Separate runs at 42× stored time confirmed
that either bonus gave 15/s with Working Smarter. Applied Science alone
without Working Smarter left the rate at 10/s.

An additional check imported an old save with 42 game seconds of Patient Hands
charge. One tap moved the original work and Practice counters by 211 and gave
28.3T Bots. The same charge on the updated build gave 422 and 2.16Qa. With one
or both speed bonuses active, a full charge gave 632 or 842 completions. The
existing fifth-power curve explains the larger increase in a single payout.
Importing the old save after a tap preserved its 211 completed actions.

### Shattered

Each row adds one Fractured base to the row above. The queue prioritised
its available augment pairs in the order below, then the remaining bases.
Goal points funded additional assignments during each Infinity. The clock
includes the final Quantum Leap at 42 IP.

| Additional Fracture | Pairs available | First IP | Challenge clear |
| --- | ---: | ---: | ---: |
| No Fractures | 0 | 23m 08s | 2h 43m 32s |
| Production Scaling | 1 | 16m 22s | 1h 54m 36s |
| Progressive Assembly | 2 | 9m 43s | 1h 07m 58s |
| Terraforming Protocols | 3 | 7m 13s | 51m 36s |
| Fragment Assembly | 4 | 3m 35s | 27m 51s |
| Monetary Policy | 5 | 3m 23s | 26m 58s |
| Regulated Academia | 6 | 2m 43s | 22m 33s |
| Panel Warranty | 7 | 47s | 11m 24s |

With all seven bases Fractured but only the original Production Scaling pair
queued, the run took 1h 54m 36s. It took 11m 24s with all fourteen augments queued.
At this starting budget the points were enough to buy every base. The benefits
of a Fracture depend on which augments are assigned and when.

To isolate each new pair, six other runs kept the same seven Fractures and
the original Production Scaling pair (6 SP, 9 active Fragments). Each bought
just one additional pair, bringing the count to 11. All the queued augments
fit into the starting budget. Time saved is relative to the original pair.

| Second pair | Extra SP | First IP | Challenge clear | Time saved |
| --- | ---: | ---: | ---: | ---: |
| Fragment Assembly | 4 | 7m 50s | 55m 09s | 51.9% |
| Progressive Assembly | 3 | 9m 43s | 1h 07m 58s | 40.7% |
| Monetary Policy | 3 | 11m 40s | 1h 20m 52s | 29.4% |
| Terraforming Protocols | 4 | 12m 09s | 1h 26m 16s | 24.7% |
| Regulated Academia | 3 | 12m 43s | 1h 28m 37s | 22.7% |
| Panel Warranty | 3 | 13m 22s | 1h 33m 24s | 18.5% |

Fragment Assembly gave the fastest clear here. Progressive Assembly saved
slightly more time per point. Panel Warranty saved 18.5% as the second pair
and 49.5% as the seventh in the cumulative run. Each pair adds two Fragments
that also improve the other assigned skills.

Use the same stored-time setting for comparisons. The engine gives automation
and automatic Infinity one opportunity per update. Higher speeds shorten the
real wait but can use more game seconds to finish a production-heavy run.

## Original seven-challenge coverage and evidence

- Implemented: shared challenge IDs/completion helpers, saved completion list,
  durable entry/abandonment, one-time rewards and replay times, effect suppression,
  facility quote/automation gates, reset retention rules, Manual Labour calculations,
  repeat handling, preview values, localized UI descriptors and SVG masters.
- Focused tests: all Quantum challenge entry/Infinity/reload/completion/replay paths;
  paid versus Quantum Double IP; forbidden production and purchases; lifetime;
  retention; price growth; preset/refund restrictions; first-point bootstrap;
  augment stacking, refund/reload/reset, waiting consumption and numeric bounds.
- Checks: full suite 1,938 tests / 187 files passed, TypeScript, lint, data,
  localization, web/native bundles and first-Dyson parity passed. Disabled-facility/Discovery
  regressions also pass. Builds report the existing bundle-size warning.
- Live browser: entered and abandoned all seven Quantum challenges through their
  confirmation controls; assigned all four augments and inspected their costs,
  descriptions and production previews; held/released Tinker, observed repeated
  Bot production, navigated away to stop it, and reloaded after the normal
  30-second checkpoint to verify ownership/practice persistence.
- Visual QA: inspected desktop and 360x780 with 130% text, all four skill details,
  challenge cards/confirmations, and the original-master-based icons in the tree.
  Evidence is in `/tmp/ids-quantum-qa/` (local disposable-browser captures).
- Review fixes: invalidate skill preview eligibility when challenge state changes;
  hide refund/reset eligibility in Commitment Issues; suppress disabled facility
  intermediates so they cannot feed generated research or Discovery speed.
- The original Built by Hand live check exposed the self-compounding balance
  problem; its previous sub-200-second Infinity is superseded by the rebalance
  evidence below.
- The post-reset shop inspection revealed Infinity retention purchases also
  grant facilities immediately. These are now blocked wherever the challenge
  forbids those purchases, with an inactive label, shared eligibility and focused
  tests. Desktop/narrow interaction inspection verifies the disabled control.
- Final self-review: no known unresolved correctness findings. Long-term balance
  of the new tuning remains a playtesting task, separate from these checks.
- Native iOS/Android interaction QA has not been performed for these changes.
- No deployment or merge is part of this request.


## Original 4.1.10 augment descriptions

The descriptions below record the earlier version. See [Manual Labour tuning](#manual-labour-tuning)
for the current work count, speed and yield cap per completion.

- **Hand Assembly:** Build Bots every 0.2 seconds without an AI Manager. Base yield is (completed Hand Assemblies + 1)^5, capped at 100 quadrillion Bots per activation. Keeps Assembly Line tinkering. Work resets on Infinity.
- **Practice Makes Perfect:** Increase Hand Assembly yield by up to 200% with practice: 200% × completions / (completions + 500). Practice resets on Infinity; refunds preserve it. Bonuses are additive.
- **Working Smarter:** Increase Hand Assembly yield by 25% × log10(1 + Assembly Line research levels), capped at +200%. After unlocking Discovery, use completed Discoveries instead. Bonuses are additive.
- **Patient Hands:** While idle, store up to 42 seconds of Hand Assembly. Your next activation completes the stored work with 25% more Bots. Stored work also builds practice. Consumed on activation.

All new text is in the existing localization catalogs. 4.1.10 patch notes mention
the expanded Quantum challenges, their disabled Quantum upgrades and the four
Manual Labour augments.


### Scroll follow-up

The expanded Challenges list had `overflow-y: auto` but no constrained height,
so its parent clipped the content. Set its block size to the available route
height with a zero minimum. Live wheel scrolling now reaches Supply Shortage
at 1280x600 and 360x780 with 130% text; narrow content scrolls 1,351px while the
bottom navigation stays visible. Evidence: `/tmp/ids-quantum-qa/scroll-360.png`.


## Manual Labour rebalance evidence

Measured by repeatedly applying the production and completion functions at five
activations/second, with no paid boost, Patient Hands waits, facility production
or resets included. Threshold is the normal first Infinity, `4.2e19` Bots.

| Assigned augments | Research levels | First Infinity threshold | Bots produced in one hour without resetting |
| --- | --- | --- | --- |
| Hand Assembly only | 0 | 8m 22.6s | 1.591e21 |
| All four, continuously held | 0 | 7m 9.6s | 4.575e21 |
| All four, continuously held | 1,000 | 6m 52s | 5.768e21 |
| All four, continuously held | 100,000,000 | 6m 30.8s | 7.756e21 |

Collecting Patient Hands every 42 seconds with all four augments and no research
reached the first Infinity threshold on the tenth collection (7m 2s, including
ten 0.2-second activations). Holding reached it in 7m 9.6s. This makes waiting
competitive without the proposed 42× burst.

The normal held-output ceiling is `2.5e18` Bots/second before the existing paid
boost. Patient Hands adds at most 25% to the stored portion, not another growing
multiplier. For a normal-production comparison, the non-conflicting maximum-skills
fixture was given the deterministic mature facility/Bot seed. Its Bot rate
started at `1.205e15`/second and reached `6.501e68`/second after ten one-second
production-only steps, without new purchases or manual work. This deliberately
late-game seeded comparison is not a player playthrough or a claim that every
possible build is balanced. Manual work can still
bootstrap Infinity, but cannot sustain the former exponential route to `4e242`.
Completed work and practice restart each Infinity; later resets do not inherit a
fully charged yield curve. A full Built by Hand Quantum still needs playtesting
for pacing; this pass does not claim a complete Quantum was played manually.

Ten thousand fully charged preview calculations took about 260 ms locally;
each calculation processes at most 211 actions regardless of elapsed offline time.
Regression checks cover equivalent stored/held work, single consumption, counters,
refund/reload/Infinity/Quantum, paid boosts, numeric caps and the 42-second preview.
The final local suite passes 1,938 tests across 187 files, plus TypeScript, lint,
data, localization, first-Dyson parity, and web/native bundle builds. The build
still reports its existing chunk-size warning. Self-review found no unresolved
correctness issues in the revised work counters, capped bonuses, waiting
consumption, reward paths or previews.

Browser rebalance QA verified all four updated descriptions, costs, assignment
and 42-second preview; held repeat; stopping on navigation; autosave/reload; and
all four details at 360x780 with 130% text. A real 42-second wait showed 28.3T
Bots per activation; clicking awarded 28.3T and consumed the stored work before
subsequent repeat activations. Evidence: `/tmp/ids-patient-rebalance-qa/` and
`/tmp/ids-manual-narrow-review/`. Native interaction QA was not repeated.


The rebalanced Built by Hand live run earned its first goal point, assigned Hand
Assembly alone through the skill dialog, and ran continuously for 550 seconds.
It crossed Infinity between the 500- and 550-second samples, automatically earned
1 IP, reassigned the queued augment and resumed at the fresh work curve. Every
facility remained zero, and retention purchases stayed inactive. Evidence:
`/tmp/ids-quantum-qa/built-live-9.png`, `built-live-10.png`, and
`built-live-infinity.png`; log: `/tmp/ids-built-rebalanced-live.log`.


### Built by Hand goal follow-up

The initial bootstrap QA reached Infinity but missed that five purchased Lines
blocked the remaining goal ladder and augment choices. Both facility-dependent
goals now have shared runtime/UI targets (50 and 250 Tinkers). Regression checks
cover exact thresholds, one-time rewards after reload, ordinary goals remaining
unchanged, Patient Hands catch-up, and frontend goal projection.

Live verification: entered Built by Hand, earned/assigned Hand Assembly, observed
“50 Tinkers”, then “250 Tinkers” with 2 SP available at 30 seconds, then the normal
star goal with 4 SP available at 60 seconds. All facilities stayed zero. The
additional point came from the normal decayed-panel goal. Screenshots:
`/tmp/ids-tinker-goals-qa/built-live-start.png`, `built-live-0.png`, and
`built-live-1.png`. Full suite: 1,943 tests / 187 files; type, lint, data,
localization, first-Dyson parity and web build pass.


### Reality skill-point restriction (2026-09-27)

Historical implementation, superseded on 2026-11-01: Reality skill points now
remain active in all Quantum challenges. The other shared restrictions remain.

- All seven Quantum challenges exclude Reality upgrade SP from challenge entry
  and subsequent Infinity starting points, before automatic skill assignment.
- Reality upgrade purchases retain their ownership and other effects but defer
  their skill points until leaving the challenge. Completion and abandonment
  restore the full contribution, including upgrades bought during the challenge.
- Reality progression, goals, permanent Infinity SP and the separate Avotation
  reward are retained. Infinity challenge rules remain unchanged.
- Already-running challenges from older builds recalculate their starting points
  at the next Infinity or challenge restart; loading does not confiscate points
  or clear assigned skills mid-run.
- Challenge rules, confirmation text, Reality purchase notices and 4.1.10 notes
  are localized. Reality notices appear only on purchases with an SP reward.
- Regression coverage: every Quantum challenge's entry, purchase, manual/automatic
  Infinity, save/reload, completion and abandonment; ordinary Reality purchases,
  Infinity challenges, Avotation and frontend notice projection.
- Verification: full suite 1,966 tests / 188 files passed; after adding the purchase
  notice, the affected frontend suite passed all 13 tests. TypeScript, lint,
  localization and production build passed (existing chunk-size warning).
- Live disposable-browser QA: imported two Reality upgrades, entered No Science
  (2 Reality SP removed), bought Translation II (no new SP; the ordinary goal SP
  remained), reloaded, then abandoned (3 Reality SP restored). Reality's upgrades,
  resources and progression remained intact; the challenge-only purchase notice
  disappeared outside the challenge. Screenshot: `/tmp/reality-sp-challenge.png`.
- Self-review checked both SP award paths and target challenge state at reset.
  No native iOS/Android/Steam interaction QA or deployment was performed for this
  follow-up.


### Additional facility path (2026-09-27)

Seven sequential, refundable one-SP augments now extend Tinker from AI Managers
through Galactic Brains, retaining earlier rewards. This path is independent of
Hand Assembly. Galactic Brain rewards use the approved funded Stellar Sacrifices
cap. Patient Hands still stores Bot work only, not extra facility activations.
Successful Fracturing opens an available augment subtree automatically.

Current formulas, descriptions and verification:
[Manual facility augment QA](../qa/manual-facility-augments-2026-09-27.md).
