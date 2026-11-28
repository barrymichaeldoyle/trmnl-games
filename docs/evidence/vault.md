# The Vault: build evidence (D252)

Date: 2026-11-27 · Simulation version 1 · Content v32 · Achievement catalog version 15 · Harness: `pnpm balance --heroes 60 --days 120 --content v32 --json docs/evidence/balance-v32-vault-120-days.json` read against the same run on v31 ([long-game.md](long-game.md)), and `pnpm balance:standoffs --heroes 60 --days 120 --content v32 --json docs/evidence/standoffs-v32-120-days.json`, which runs v32 and v31 on the same heroes and seeds with the three stances in turn and now reports each floor on its own ([tools/balance/standoffs.ts](../../tools/balance/standoffs.ts)) · Local Node, pure simulator in memory, no database. Raw reports: [v32](balance-v32-vault-120-days.json), [v31](balance-v31-long-game-120-days.json), [standoffs v32 against v31](standoffs-v32-120-days.json). Both v32 reports were rerun after the last number changed.

## What was built

- Content v32 = v31 plus one floor at level 28 (tier 7, `gearTier: 5`, the Boiler Room's 35 potion share), four monsters with lines, plurals, to-do targets and field notes, potion weights for tier 7 (0 / 15 / 85), to-do pay of 75 gold, three dug-in and three won standoff lines, gear tier 5 (attack 25, defense 20, level 28, sale value 96) with four templates, a Mk V workbench step (16 Scrap + 10 Parts + 4 Components + 6,000 gold), and one career rung right after "Reach level 28" ([v32.ts](../../packages/desk-crawler/src/content/v32.ts), [spec](../biomes.md#the-vault-d252)).
- `standoff.byTier`: a floor tier's own dig-in chance and dug-in HP and attack shares, read in the one place the simulator starts a standoff and checked by the validator. Tiers 6 and 7 set 18%, 800% and 155% against the rule's 12%, 1,000% and 180% ([elites](../elites.md#per-floor-numbers-d252)).
- No rule change for the workbench or the ladder: `nextStep` already reads the hero's level and `remapRung` already handles an insert before the +3 goal (D228).
- Art: one backdrop and four sprites on the scene paths, four bag icons, banker's-lamp green bands, device inks and companion tones, a badge picture for Vault Cleared; `tools/landing/floors.ts` rerun for the public floor picture and facts. Scene samples, the painted sheet, the bag icons and the badge strips were rendered and looked at. Redrawn: the Bearer Bond (the first sprite was a bear holding a sheet of paper; it is now a certificate with a ruled border, a title bar, a rosette seal and ribbons), the Time Lock (a round blob; now a lock case with two clock dials, a keyhole and three bolts on the hero's side), the Silent Partner's face (two marks removed, so it is blank under the hat), the framed lease on the back wall (it touched the hero's head and read as a speech bubble; moved up) and the Vault Cleared badge (a one-pixel ring; now a filled safe). The regenerated Boiler Room floor picture also differs from the committed file, which predated the current Furnace Hound sprite.
- Achievement catalog version 15: four monster families and Vault Cleared (75 families, 280 ids).
- Seven dictionaries: 13 nouns and 115 lines each. The help page's workbench paragraph was off by one tier ("Mk III to Mk IV" for the Mk II to Mk III step, so a fifth tier would have read "Mk V to Mk undefined") and printed a stray "$" before the top tier; fixed in eight languages.

## Gate

| Gate (from [biomes.md](../biomes.md)) | Result |
| --- | --- |
| Nothing below level 28 changes except dug-in elites on the Boiler Room | Pass: a level-18 hero in the Garage gives the same stories, item changes and hero state under v31 and v32 for 400 ticks, and 6,000 single ticks each on the Cafeteria, the Archive and the Garage are equal with dug-in elites among them; on the Boiler Room every tick without a dig-in is equal, and every elite that dug in under v31 digs in under v32 (`tests/sim/vault.test.ts`). In the 120-day run every reach date to level 20 and every knockout rate above the Boiler Room is identical |
| The floor drops tier-5 gear and tier-7 potions | Pass: 400 seeded Vault ticks create only tier-5 templates at required level 28; majors outnumber healing potions and no minor drops |
| Knockouts on the new floor for managed cohorts at or under about 1% of hero-days; the undergeared cohort worse but not stuck | **Pass, at the line.** 0.9 / 1.0 / 1.0% for daily, three-day and weekly managers (95% intervals 0.7–1.3, 0.7–1.3, 0.7–1.4, over 4,342, 4,058 and 3,375 hero-days), against 0.9 / 0.6 / 0.9% on the Boiler Room under v31; the three-day and weekly cohorts sit on 1.0% and their intervals reach past it. At the first dig-in chance, 24%, the same run read 1.4 / 1.0 / 1.3% (below). The undergeared cohort reads 3.1% and still ends at level 38, as under v31. In the standoff harness about half (daily) to two thirds (three-day, weekly) of the Vault's knockouts end a standoff (below), so this number is set mostly by the dug-in rule, not by the monsters |
| XP a day on the Vault no more than about 1.3 times the Boiler Room's | Pass: XP in the last week is 72,953 / 72,319 / 71,510 against 57,151 / 57,053 / 56,955 under v31 at the same age, 1.28 / 1.27 / 1.26 times; per day on the floor in the standoff harness 9,515 / 9,323 / 8,974 against the v31 Boiler Room's 7,912 / 7,835 / 7,693, 1.17 to 1.20 times |
| Mk IV gear keeps reinforcing below level 28; Mk V carries reinforcement | Pass (`tests/sim/vault.test.ts`): below level 28 `nextStep` returns what v31 returns for a Mk IV piece at +0, +2, +3 and +5; at level 28 a Mk IV +6 becomes Mk V +6 with attack 32, and a Mk IV +2 raised at 28 goes on to +3 |
| Dug-in elites on tiers 6 and 7 at least half won with real risk (D163's gate), unchanged elsewhere | Pass: on the Vault 65 / 62 / 63% won, 19 / 18 / 12% knocked out, 16 / 20 / 25% slipped, 1.7 / 1.7 / 1.6 a week; on the Boiler Room 57 / 61 / 68% won, 1.5 / 1.6 / 1.7 a week, against 1.1 / 1.2 / 1.1 under v31; the Cafeteria, Archive and Garage rows are the same to the decimal under v31 and v32 |
| The Vault goal reaches the heroes who switch | Pass for v30 to v32, production's switch; from v31 a hero already past "Finish 100 to-do tasks" is not offered it ([objectives](../objectives.md), change 17) |
| Typecheck, tests, knip | Pass: the workspace typecheck, 1,321 tests passing and one skipped (ten new in `tests/sim/vault.test.ts`, one in `tests/convex/career.test.ts`) and knip |

## Pacing and knockouts per cohort (60 heroes, 120 days, v31 → v32)

| Cohort | Level 28 goal / Vault goal (median day, v32) | Level 32 / 36 / 40 goal: v31 → v32 | Level at day 120 | Knockouts, % of hero-days: Boiler Room v31 → Boiler Room v32 (levels 20 to 27) / Vault | XP in the last week | Mk V weapon (median day, heroes of 60) | Workbench gold |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Daily | 47.6 / 48.1 | 64.9 → 64.2 / 85.2 → 82.2 / 109.3 → 101.8 | 41 → 43 | 0.9 → 1.0 / 0.9 | 57,151 → 72,953 | 50.9 (42) | 95,500 → 106,000 |
| Three-day | 50.9 / 51.6 | 68.1 → 67.6 / 88.8 → 85.6 / 112.9 → 105.2 | 41 → 42 | 0.6 → 0.5 / 1.0 | 57,053 → 72,319 | 54.0 (49) | 93,000 → 102,000 |
| Seven-day | 59.8 / 63.4 | 78.5 → 78.0 / 97.5 → 94.8 / after 120 → 114.7 (49 of 60) | 39 → 41 | 0.9 → 1.0 / 1.0 | 56,955 → 71,510 | 63.5 (55) | 87,000 → 96,000 |
| Undergeared three-day | level 28 on about day 67 (its ladder is not played) | | 38 → 38 | 2.3 → 2.8 / 3.1 | 56,770 → 64,453 | 69.8 (60) | 54,300 → 66,300 |
| Safe-farming three-day, unattended | never (level 15, in the Office) | | 15 → 15 | | 1,326 and 1,323, unchanged | | |

Reading it:

- **The floor lasts.** A daily player opens the Vault on day 48 and is at level 43 on day 120: ten weeks on the floor for fifteen levels. Level 40 arrives a week sooner than under v31 (day 102 against 109), which is what 1.27 times the XP buys; at the 1.5 times earlier floors took it would have been about three weeks sooner.
- **Knockouts sit at the 1% line, and standoffs set them.** At the first dig-in chance, 24%, the Vault read 1.4 / 1.0 / 1.3% and the Boiler Room 1.2 / 0.8 / 1.1%; at 18% they read 0.9 / 1.0 / 1.0% and 1.0 / 0.5 / 1.0%. The Boiler Room now holds only heroes of level 20 to 27 and its monsters did not change, so its row moves with the dig-in chance and with which heroes stand there: 1.0% against 0.9% under v31 for daily players, 0.5% against 0.6% for three-day players. In the standoff harness 183 of the daily cohort's 362 Vault knockouts end a standoff, 147 of 225 for three-day players and 66 of 102 for weekly players (at 24%: 242 of 418, 174 of 242 and 74 of 99). The three-day and weekly cohorts sit on 1.0%, so the dig-in chance is the first number to lower if production reads higher.
- **The undergeared cohort is worse and not stuck**: 3.1% on the Vault against 2.8% on the Boiler Room, level 38 at day 120 as before, and it raises both slots to Mk V by day 79 because it never equips finds.
- **Gold has one more place to go.** A Mk V step is 6,000 gold: a daily player holds 4,900 gold at day 60 instead of 8,100 and spends 106,000 at the workbench in 120 days instead of 95,500. +6 on the weapon inside 120 days falls from 11 heroes of 60 to 3, since the tier step now competes with it. Best-in-slot moves from day 48 to day 59 because it now means tier-5 rare-or-better stats.
- **Potions are tighter than on the outgrown Boiler Room**: daily players begin 28% of Vault ticks with an empty pouch (7.2 found, 7.5 drunk a day), against 11% on the v31 Boiler Room, which includes many days far above the floor's level, and 42% on the v32 Boiler Room's fresh-unlock days.
- **To-do gold is 149 a day**, 12.6% of income, against 128 and 11.3% under v31.

## Dug-in elites before and after (60 heroes, 120 days, three stances in turn)

| | Daily | Three-day | Seven-day |
| --- | --- | --- | --- |
| Cafeteria, Archive, Garage: v31 and v32 | identical rows | identical rows | identical rows |
| Boiler Room under v31 (levels 20 to 41): a week / won / knocked out / slipped | 1.1 / 74% / 15% / 12% | 1.2 / 71% / 17% / 12% | 1.1 / 67% / 18% / 15% |
| Boiler Room under v32 (levels 20 to 27) | 1.5 / 57% / 20% / 24% | 1.6 / 61% / 21% / 18% | 1.7 / 68% / 16% / 16% |
| Vault under v32 | 1.7 / 65% / 19% / 16% | 1.7 / 62% / 18% / 20% | 1.6 / 63% / 12% / 25% |
| All floors from level 12: a week, share won (v32) | 1.5, 59% | 1.4, 58% | 1.2, 59% |
| Knockouts per hero-day from level 12: v31 → v32 | 0.053 → 0.096 | 0.042 → 0.065 | 0.035 → 0.041 |
| Median fight ticks to a win (v32) | 4 | 4 | 4 |

This harness plays a third of its heroes Bold and never walks away, so its knockout rates are far above the balance run's; read the change, not the level. Knockouts from level 12 rise by four fifths for daily players, by half for three-day players and by a fifth for weekly players (at 24% they doubled for daily players: 0.053 → 0.106). That is the price of about one and a half standoffs a week on the deep floors instead of one, and it is the number to watch in production.

## How the numbers got here

1. Monster numbers were fitted on paper to the Boiler Room's round and damage band at level 28 in common tier-4 gear, and XP was set at 1.27 times the Boiler Room's instead of 1.5.
2. The first 120-day run doubled the dig-in chance on tiers 6 and 7, to 24%, at D163's strength (1,000% HP, 180% attack). The harness heroes won 26 to 28% of standoffs and knockouts from level 12 rose from 0.053 to 0.138 a hero-day for daily players. The rule gained per-tier HP and attack, set to 800% and 155%, and both reports were rerun.
3. At those first tuned numbers, 24 / 800 / 155, the Vault read 1.4 / 1.0 / 1.3% knockouts for daily, three-day and weekly managers, over the gate of about 1%, with 2.1 to 2.2 standoffs a week and knockouts from level 12 at 0.106 a hero-day for daily players in the standoff harness. The dig-in chance on tiers 6 and 7 was lowered to 18%, HP and attack kept, and both reports were rerun; the tables above are that rerun.
4. The ladder was read for both switches. From v30 every hero that needs the Vault goal meets it. From v31 a hero past "Finish 100 to-do tasks" does not; the insert rule was left alone and the gap is written down in the objectives.
