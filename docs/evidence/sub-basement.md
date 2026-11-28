# The Sub-basement: build evidence (D254)

Date: 2026-11-28 · Simulation version 1 · Content v33 · Achievement catalog version 16 · Harness: `pnpm balance --heroes 40 --days 240 --content v33 --json docs/evidence/balance-v33-sub-basement-240-days.json`, read against the same command on v32 (not committed; numbers quoted below) · Local Node, pure simulator in memory, no database. Raw report: [v33](balance-v33-sub-basement-240-days.json). The rule's alternatives were run with `--policies daily,three-day,seven-day,undergeared-three-day --descent '<json>'` at 20 heroes a cohort.

## What was built

- Content v33 = v32 plus one floor at level 36 (tier 8, `gearTier: 5`, the Vault's potion share, potion weights and dug-in numbers), four monsters with lines, plurals, to-do targets and field notes, to-do pay of 90 gold, three dug-in and three won standoff lines, and three career rungs ([v33.ts](../../packages/desk-crawler/src/content/v33.ts), [spec](../biomes.md#the-sub-basement-d254)).
- The rule, `descent` on the catalog: `{ biomeId: 'sub_basement', winsPerLevel: 10, costlyFightPct: 25, hpStepPct: 8, attackStepPct: 2, xpStepPct: 1, goldStepPct: 2 }` plus eight lines. In the simulator ([simulate.ts](../../packages/desk-crawler/src/sim/core/simulate.ts)) a monster on the floor is drawn as before and then scaled for the depth; the XP and gold shares scale the same reward draws after they are taken; after an ordinary fight (not a dug-in elite tick) a clean win counts toward the streak, a costly win or a retreat sends the hero up, and a knockout on the floor (combat or trap) sends it up. Every share is a whole percent; nothing new is drawn except the depth line's pick from the narrative stream.
- State: `descent?: { depth, best, streak }` on `HeroState` with invariants (depth at least 1, best at least depth, streak a count and, under a catalog with the rule, under `winsPerLevel`), an output check (one level a tick, best never falls, untouched under a catalog without the rule), the Convex `heroes` schema (optional, no backfill) and both directions of the adapter. Roster parking, deletion, recovery checkpoints and the dev seed needed nothing: parking shifts only tick-stamped timers and the depth has none, deletion removes the row, checkpoints hold no gameplay fields, and the seed starts heroes at level 1.
- A `depth` predicate for career rungs and achievements (the best depth), `withinReach` able to measure it, achievement catalog version 16 (four monster families, Sub-basement Cleared, Depth at B5 / B10 / B15 / B20 / B30: 81 families and 306 ids).
- Display: the device's area name and `biome_name` carry " B7" inside the name's marks in all eight languages (`deviceArea` takes a suffix); the companion's status sentence and the public page's status line take the same tag; the HUD shows the best depth beside ATK and DEF; the public page adds a "Deepest level" row. `heroes.mine` returns `descent: { biomeId, depth, best }`, `profiles.view` returns `depth` and `bestDepth`.
- The harness reports, per cohort, the arrival, the day each best depth is first reached, best and current depth at every 30-day mark, days between new bests from B5, the first week without a new best, the share of floor time spent at the best depth, and XP a day by depth beside the floor above ([run.ts](../../tools/balance/run.ts)); `--descent` overrides the rule's numbers and `--policies` runs only named cohorts. The existing output is unchanged.
- Art, seven dictionaries (9 nouns and 139 lines each), help paragraph in eight languages, changelog in eight languages.

## Choosing the rule

Five candidates, 20 heroes a cohort, 240 days, with the first monster XP (about 3% more than shipped, which moves XP and not the stairs). Knockouts are % of hero-days on the floor for daily / three-day / weekly / undergeared three-day.

| Candidate | Knockouts on the floor | Best depth at day 240 (median) | B5, days after arrival (daily) | Days between new bests from B5 (daily, median) | Verdict |
| --- | --- | --- | ---: | ---: | --- |
| A. Ten wins in a row down, a knockout (or a retreat) up: `costlyFightPct: 100`, 6% HP / 1% attack | **58.0 / 54.2 / 47.8 / 57.8** | 26 / 22 / 21 / 18 | 1 | 0.7 | Fails: the hero only learns where it belongs by being knocked out, and is, about every other day. Retreats almost never happen first: a hero that cannot kill in six rounds has usually taken six hits |
| B. As C below at a third: `costlyFightPct: 33`, 6% / 1% | 3.6 / 4.0 / 3.8 / 4.7 | 26 / 25 / 24 / 20 | 1 | 5.3 | Fails the knockout gate: at the stall the cost tail reaches past the 35% rest line the hero fights from |
| C1. Ten clean wins down; a win costing over a quarter of max HP, a retreat or a knockout up; 6% HP / 1% attack | 0.4 / 0.2 / 0.3 / 0.8 | 22 / 22 / 20 / 15 | 16 | 6.9 | Safe, but a new best every week or less and still near the floor's start on its first day |
| **C2. As C1 at 8% HP / 2% attack (shipped)** | 0.3 / 0.4 / 0.4 / 0.6 | 15 / 15 / 14 / 11 | 21 | 11.7 | Meets every pacing target |
| C3. As C1 at 10% / 2% | 0.2 / 0.5 / 0.4 / 0.6 | 13 / 13 / 12 / 10 | 23 | 13.5 | Also within the targets; slower, with fewer bests to show |
| C4. As C2 with twenty wins a level | 0.1 / 0.2 / 0.2 / 0.5 | 14 / 13 / 13 / 11 | 31 | 11.8 | Safest, but B5 takes a month and the first stall comes on day one |

Why the cost of a fight works as the brake: fight cost grows with the depth (more rounds against more HP, a little more damage a round) and falls with the hero's HP, attack and defense, so the depth where one fight in ten or so costs more than a quarter of the hero's health is set by its level, gear and reinforcement. A typical fight at that depth costs about a fifth of its health, so the hero turns round well before a fight can cost the 35% it may enter with. The rule's sentence names everything the hero does; players never need the percentages to follow it.

## Gate

| Gate | Result |
| --- | --- |
| Knockouts on the Sub-basement for managed cohorts at or under about 1% of hero-days | **Pass**: daily 0.2% (Wilson 95% 0.1–0.3, 6,344 hero-days), three-day 0.4% (0.3–0.6, 6,102), weekly 0.3% (0.2–0.4, 5,655); timezone-abuse daily 0.2% (0.1–0.3), weekly bags-first 0.2% (0.1–0.4). Retreats round to 0 a hero-day |
| The undergeared cohort worse but not stuck | Pass: 0.7% (0.5–1.0, 5,238 hero-days); B5 on day 145, B10 on day 206, B11 at day 240 |
| Nothing below level 36 changes versus v32 | Pass: a level-33 Vault hero replays v32 tick for tick until level 36, and 3,000 single ticks each on the Cafeteria, Garage, Boiler Room and Vault (levels 12 to 35) are equal, dug-in elites and knockouts among them (`tests/sim/sub-basement.test.ts`). In the harness, Vault knockouts while the hero is below level 36 are the same days under both catalogs: daily 26 of 1,383 hero-days, three-day 29 of 1,362, weekly 20 of 1,245, undergeared 54 of 1,547 |
| XP a day on the floor at B1 no more than about 1.25 times the Vault's | Pass: 10,856 / 10,823 / 10,807 against 8,839 / 8,935 / 9,144 on the Vault, 1.23 / 1.21 / 1.18 times (undergeared 1.22) |
| Depth does not undo D251 | Pass: final level at day 240 is 59 / 59 / 58 against 59 / 58 / 57 under v32; XP in the last week 80,067 / 80,222 / 79,248 against 73,646 / 73,277 / 73,277 (8 to 9% more). XP a day by depth is flat to B9 and about 1.15 times B1's by B14 |
| Reaches the floor at level 36; B5 two to three weeks later; a new best every one to two weeks; still moving at day 180 to 240 | Pass: below |
| Catalogs v1 to v32 replay unchanged | Pass: the full suite, including every earlier catalog's tests; a catalog without the rule carries a stored depth untouched (`tests/sim/sub-basement.test.ts`, `tests/convex/sub-basement.test.ts`) |

## Depth by day (best depth reached, p10 / median / p90; the current depth's median in brackets)

| Cohort | Day 90 | Day 120 | Day 150 | Day 180 | Day 210 | Day 240 |
| --- | --- | --- | --- | --- | --- | --- |
| Daily | 2 / 3 / 4 (2) | 5 / 6 / 8 (4) | 9 / 10 / 10 (7) | 10 / 11 / 12 (10) | 12 / 13 / 14 (11) | 14 / 15 / 16 (13) |
| Three-day | 2 / 3 / 3 (1) | 5 / 6 / 7 (4) | 8 / 9 / 10 (7) | 10 / 11 / 12 (10) | 12 / 13 / 14 (11) | 13 / 14 / 16 (13) |
| Seven-day | 3 / 3 / 3 (2) | 4 / 5 / 7 (3) | 7 / 8 / 10 (6) | 9 / 11 / 12 (9) | 11 / 12 / 14 (10) | 13 / 14 / 15 (12) |
| Undergeared three-day | not there yet | 2 / 2 / 2 (1) | 4 / 5 / 6 (2) | 7 / 8 / 8 (6) | 9 / 10 / 10 (8) | 11 / 11 / 12 (10) |

| Cohort | Arrives (level 36) | First best held 7 days | B5 | B10 | B15 | Days between bests from B5: p10 / median / p90 | Floor time at the best depth |
| --- | --- | --- | ---: | ---: | --- | --- | ---: |
| Daily | day 82.9 (82.1) | day 85.5, at B3, 3.1 days after arriving | 103.6 | 148.1 | 237.6 (22 of 40) | 1.6 / 12.4 / 24.9 | 7.6% |
| Three-day | 87.6 (85.2) | 91.6, B3, 4.0 days | 108.9 | 157.7 | 17 of 40 by day 240 | 1.4 / 11.8 / 25.1 | 7.6% |
| Seven-day | 98.5 (94.8) | 102.0, B3, 2.8 days | 117.1 | 164.2 | 9 of 40 | 2.0 / 11.7 / 22.6 | 7.7% |
| Undergeared three-day | 108.6 (107.8) | 112.1, B2, 2.3 days | 145.1 | 205.5 | none | 2.8 / 12.3 / 24.6 | 9.1% |

Reading it:

- **The first stall comes in the first week**, at B3: a fresh level-36 hero goes down three levels in a day or two and then waits for its next levels and workbench steps. B5 follows about three weeks after arrival (20.7 days daily, 21.3 three-day, 18.6 weekly).
- **Then a new best about every twelve days**, driven by levels (a level every five to ten days in the forties) and the +4 to +6 steps, and the depth is still moving at day 240 for every cohort: one or two levels in the last thirty days.
- **The hero spends little time at its best**: under 8% of floor time. The current depth runs one or two levels above the best, since a costly fight sends it up and ten clean wins bring it back. That is what keeps knockouts low.
- **Potions are tight down here**: 47 to 49% of floor ticks begin with an empty pouch for managed cohorts (7.2 found, 7.5 to 7.8 drunk a day), against 28% on the Vault in D252's run. The rule stops the hero before that matters for knockouts, but this is the number to watch if production reads higher than the harness.
- **Career**: a daily player reaches "Win a fight in the Sub-basement" the day it arrives (82.9), "Reach B5" 2.6 days after "Reach level 40" (103.6) and "Reach B10" 19 days after "Reach level 45" (148.1), and finishes the ladder on day 163.

## Found on the way

- **The Vault at its own levels is above the 1% line, in v32 already.** Restricted to heroes below level 36, Vault knockouts read 1.9 / 2.1 / 1.6% of hero-days for daily, three-day and weekly managers (undergeared 3.5%) under both v32 and v33. D252's evidence measured 0.9 / 1.0 / 1.0% over 120 days, where heroes of level 36 to 43 that had out-levelled the floor filled most of its hero-days; over 240 days of v32 the whole-floor figure is 0.3 / 0.4 / 0.3%. Under v33 heroes leave at 36, so the Vault's whole-floor row now reads 1.9 / 2.0 / 1.4%. Nothing about the Vault changed; the earlier number was diluted. The standoff harness (`pnpm balance:standoffs`) is the place to look at it: D252 found about half to two thirds of the Vault's knockouts end a standoff.
- The harness's `--descent` and `--policies` flags stay, for tuning the rule from production numbers.

## How the numbers got here

1. Monster numbers fitted on paper (and in a small Monte Carlo of the combat loop) to a level-36 hero in Mk V gear at about a fifth of its health a fight at B1, and XP at about 1.22 times the Vault's a fight.
2. The five candidates above, 20 heroes a cohort over 240 days. The knockout-only brake and the one-third threshold fail the knockout gate by a wide margin; a quarter passes at every step size. 8% HP and 2% attack was the step that met B5 in two to three weeks and a new best every one to two weeks.
3. The first 40-hero, 240-day run of the chosen rule read 1.26 / 1.25 / 1.22 times the Vault's XP a day at B1, at the line; monster XP came down about 3% and the run was repeated. The tables above are that rerun.
