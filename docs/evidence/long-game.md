# The long game: build evidence (D251)

Date: 2026-11-27 · Simulation version 1 · Content v31 · Harness: `pnpm balance --heroes 60 --days 120 --content v31 --json docs/evidence/balance-v31-long-game-120-days.json`, read against the v30 run in [boiler-room.md](boiler-room.md) (150 heroes, 90 days) and against production exports of the same day.

## Production on 2026-11-27 (read-only exports, 45 days after launch)

- 118 heroes, 87 owners. 28 heroes at level 24 to 38, each with a different owner; all 28 owners acted in the companion within seven days and none is device-only. Nobody above level 13 has left: the 29 owners who stopped did so in their first week (median day 5) and their heroes drifted to level 8 to 13 unattended.
- The level 24+ group gains about four levels a week on the Boiler Room (about 8,100 XP a day). Eight have finished the 36-goal ladder and ten stand on its last goal. Nearly all wear tier-4 gear at +1 to +3; several hold 8,000 to 13,000 gold.
- New achievements and goals per owner by week of age: 64, 35, 26, 27, 20, 15. A forward estimate from each hero's rates gives the median owner five reachable achievements in the next week and about one every four days after a month.

## What was built

- `levelCurve` on the catalog and `xpToLeave(level, content)`: the shared curve times a share in whole percent, 100% to level 10, a straight line to 200% at level 20 and to 300% at level 30, then 300% ([stats.ts](../../packages/desk-crawler/src/sim/core/stats.ts)). The simulator, the invariants, the device payload and the companion read it; a catalog without the field plays the shared curve, so v1 to v30 replay unchanged.
- `rescaleXp` in the world switch: every hero keeps the same share of its level under the new curve ([world.ts](../../apps/backend/convex/world.ts)); the switch reports `heroesRescaled`.
- Reinforce steps +4, +5 and +6 at 12,000, 18,000 and 26,000 gold with 24/10/4, 32/14/6 and 40/20/8 Scrap, Parts and Components.
- Fifteen career goals ([objectives](../objectives.md), change 16).

## Gate

| Gate | Result |
| --- | --- |
| Levels 1 to 10 are unchanged | Pass: `xpToLeave` is equal for levels 1 to 10 (`tests/sim/long-game.test.ts`); the daily cohort reaches level 8 on day 7.9 under both catalogs |
| No hero loses a level or sees its bar step back at the switch | Pass: the new need is never below the old, and the rescale keeps the share within one XP and under the level's need, both ways (`tests/sim/long-game.test.ts`, `tests/convex/career.test.ts`) |
| Knockouts no worse than v30 | Pass: Boiler Room 0.9 / 0.6 / 0.9% of hero-days for daily, three-day and weekly managers (v30: 0.6 / 0.5 / 0.5% over fewer, lower-level days); the Cafeteria 9.6% and the Archive 2.9% for the daily cohort, as before |
| The ladder is not finished inside three months | Pass: the daily cohort stands on "Reach level 45" at day 120 with 44 of 51 goals reached |
| +6 is not reached inside three months | Pass: weapon +4 on day 63, +5 on day 98, +6 by 11 of 60 at day 120 |

## Pacing (median days; v30 from the 90-day run)

| Cohort | Level 12 | Level 16 | Level 20: v30 → v31 | Level 28 | Level 32 | Level 36 | Level 40 | Level at the end: v30 day 90 → v31 day 120 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Daily | 12.6 | 18.6 | 21.7 → 26.1 | 48.9 | 64.9 | 85.2 | 109.3 | 53 → 41 |
| Three-day | 13.9 | 20.5 | 23.8 → 29.0 | 51.6 | 68.1 | 88.8 | 112.9 | 52 → 41 |
| Seven-day | 17.6 | 25.1 | 29.1 → 34.4 | 62.5 | 78.5 | 97.5 | after 120 | 50 → 39 |
| Undergeared three-day | 23.8 | 31.7 | 34.9 → 41.8 | | | | | 48 → 38 |

Level 28 and later are the days the ladder reached the goal, which trail the level by the goals ahead of it.

Reading it:

- **A floor lasts five to eight days between levels 8 and 20** (4.7, 6.0 and 7.5 days for the Cafeteria, the Archive and the Garage for a daily player) against about four and a half before, and the Boiler Room opens on day 26 instead of day 22. Production runs slower than the harness (the Boiler Room's median first win is day 31), so there it moves to about day 38.
- **Four levels take 16 to 24 days from level 28 on**, so a floor that opens there lasts about three weeks instead of one.
- **XP earned is unchanged**: 57,000 in the last week for every managed cohort, as under v30, so the rankings read the same.
- **Gold has somewhere to go**: the managed cohorts spend 87,000 to 95,500 gold at the workbench in 120 days against 34,000 in 90 under v30, and hold 11,000 to 15,000 at day 120.
- **Unattended heroes are slower too**: level 12 on day 58 and level 15 at day 120, in the Office. They were not the players the change is for, and the Office pays under 200 XP a day either way.
