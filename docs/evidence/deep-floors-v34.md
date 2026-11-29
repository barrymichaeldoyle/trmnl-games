# The deep floors corrected: evidence (D255)

Date: 2026-11-29 · Simulation version 1 · Content v34 · Harness: `pnpm balance --heroes 40 --days 240 --content v34 --policies daily,three-day,seven-day,undergeared-three-day --json docs/evidence/balance-v34-deep-floors-240-days.json` and `pnpm balance:standoffs --heroes 60 --days 120 --content v34 --json docs/evidence/standoffs-v34-120-days.json` · Local Node, pure simulator in memory, no database. Raw reports: [balance](balance-v34-deep-floors-240-days.json), [standoffs](standoffs-v34-120-days.json).

## What changed

- Content v34 = v33 with the Vault's dug-in attack share at 140% (was 155%) and a 45 potion share on the Vault and the Sub-basement (was 35), the difference taken from gold ([v34.ts](../../packages/desk-crawler/src/content/v34.ts)).
- The harness report gained `deathCauses` (knockouts by floor and by what dealt them) and `movesPerFloorDay` on the descent block.

## Where the Vault's knockouts came from (v33, 40 heroes, 120 days)

| Cohort | Vault knockout days | Dug-in elite | Elite | Ordinary fight |
| --- | ---: | ---: | ---: | ---: |
| Daily | 26 of 1,405 (1.9%) | 17 | 8 | 1 |
| Three-day | 29 of 1,433 (2.0%) | 21 | 7 | 1 |
| Weekly | 20 of 1,398 (1.4%) | 12 | 8 | 0 |

## Candidates (120 days, Vault knockout days)

| Dug-in numbers on the Vault | Daily | Three-day | Weekly |
| --- | ---: | ---: | ---: |
| 18% / 800% / 155% (v33) | 1.9% | 2.0% | 1.4% |
| 18% / 800% / 140% (shipped) | 0.7% | 0.5% | 0.6% |
| 18% / 800% / 125% | 0.5% | 0.7% | 0.6% |
| 18% / 650% / 140% | 0.8% | 0.7% | 0.5% |

| Potion share on the Sub-basement (240 days) | Empty-pouch ticks, daily / three-day / weekly | Found a day |
| --- | ---: | ---: |
| 35 (v33) | 45 / 48 / 48% | 7.2 |
| 45 (shipped) | 28 / 30 / 31% | 9.5 |
| 55 | about 15% | 11.7 |

## The shipped run (v34, 40 heroes a cohort, 240 days)

| | Daily | Three-day | Weekly | Undergeared |
| --- | ---: | ---: | ---: | ---: |
| Vault knockout days | 7 of 1,314 (0.5%, Wilson 0.3–1.1) | 8 of 1,346 (0.6%, 0.3–1.2) | 3 of 1,331 (0.2%, 0.1–0.7) | 34 of 1,499 (2.3%) |
| Sub-basement knockout days | 0.2% | 0.2% | 0.3% | 0.5% |
| Boiler Room knockout days (unchanged) | 0.7% | 0.3% | 1.1% | 2.6% |
| Empty-pouch ticks, Vault | 30.9% | 30.7% | 25.5% | 54.5% |
| Empty-pouch ticks, Sub-basement | 29.1% | 30.8% | 31.0% | 49.5% |
| Level 36 (median day) | 79.5 | 82.9 | 91.1 | 103.6 |
| B5 / B10 / B15 (median day) | 99 / 141 / 229 | 105 / 148 / 233 | 114 / 157 / 238 | 138 / 198 / – |
| Days between bests from B5 (median) | 11.1 | 11.2 | 11.3 | 12.7 |
| Depth moves a floor day | 5.8 | 5.7 | 5.7 | 5.0 |
| Final level | 61 | 60 | 59 | 56 |

Against v33's run a daily player arrives three days sooner and reaches B10 a week sooner; the Vault's XP a day is about 6% higher (less resting). The weekly Boiler Room row is over 1% on 10 days of 922 and is the same under v30 to v33; it was left alone.

## Standoffs (v34, 60 heroes a cohort, 120 days)

| | Daily | Three-day | Weekly |
| --- | ---: | ---: | ---: |
| A week from level 12, share won | 1.5, 53% | 1.4, 57% | 1.3, 60% |
| Boiler Room: a week / won / knockout / clock | 1.5 / 57% / 20% / 24% | 1.6 / 61% / 21% / 18% | 1.7 / 68% / 16% / 16% |
| Vault | 1.7 / 62% / 18% / 20% | 1.7 / 66% / 16% / 18% | 1.5 / 69% / 12% / 19% |
| Sub-basement | 1.7 / 50% / 24% / 26% | 1.7 / 56% / 16% / 27% | 1.7 / 58% / 3% / 38% |

## Not measured

Production. The harness heroes are managed on a fixed schedule; real players' Vault and Sub-basement figures should be read from prod once enough heroes are there.
