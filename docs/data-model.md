# Planned Convex data model

This specifies the eventual `schema.ts`; no application schema is implemented during planning. IDs below are typed Convex table IDs. Timestamps are UTC epoch milliseconds, ticks/counters/stat values are safe integers, and optional fields must be omitted rather than written as `undefined`.

Each table gets explicit argument/return validators. Status, item slot, rarity and event detail are extendable string unions with schema versions. Avoid `v.any()` for gameplay data.

## Identity and hero ownership

### `deskKeepsakes` (D46)

One fixed-size row per player: `userId`, `totalCollected`, `lastClaimWeek`, `lastClaimedAt`, optional `easterEggFoundAt` (D140, the hidden Easter Egg keepsake); index `by_userId`. A row made only for the Easter Egg has `totalCollected: 0`, `lastClaimWeek: -1` and `lastClaimedAt: 0`, which `keepsakes.mine` reports as no weekly claim yet. The ordered twelve-design shelf and repeated-copy counts derive from the safe-integer total. No unbounded array or claim-history table. Both account and game deletion deny reads/claims immediately and purge this row in their bounded jobs. `operationReceipts.result.keepsakeOutcome?` records claimed/already-claimed/invalid-code outcomes; invalid guesses commit their rate-limit charge. `trmnlInstances.by_userId_and_state` finds the active code grant without scanning historical tombstones. See the [authority contract](playlist-retention.md#authority-and-storage).

### `heroAchievements` (D65)

One row per earned achievement: `userId`, `heroId`, `achievementId`, `unlockedAt`, `tick`, `catalogVersion`; indexes `by_userId_and_achievementId` (logical unique key, enforced transactionally: a duplicate evaluation finds the row and writes nothing) and `by_userId_and_unlockedAt`. Keyed by owner so unlocks outlive a hero's lifecycle; bounded by the catalog (131 ids at launch, read with a 1,024-row cap). Game and account deletion purge the rows in both bounded jobs. See [achievements](achievements.md#storage).

### `achievementStats` (D65)

One document per publication: `publicationId`, `runId`, `counts` (achievement id → holders), `totalPlayers`, `scoreAt`, `talliedAt?` (D273: when the tally was counted); index `by_publicationId`. Written at promotion from the run's batch tally, or copied from the previous publication's row on a run with `carriesRarity` (a tally is counted every six hours), and deleted with the obsolete publication.

### `users`

Fields: `tokenIdentifier` (Clerk issuer + subject identity), `publicAlias`, `normalizedAlias`, `timezone` (legacy compatibility field, validated IANA, UTC for new installs; no current UI preference, D39), `state: active | suspended | deleting`, `createdAt`, `activeHeroId?`, `deletionRequestedAt?`, `publicNameVersion` (initial 1), `nameRepairRequired?` (bounded alias/hero-name field set), `publicNameChangedAt?` and `heldAlias?` (`normalized`, `until`; D142: one owner change per 7 days, and the name given up stays off-limits to others as long), `trmnlUtcOffset?` (D112: the last UTC offset in seconds a TRMNL screen request sent, written only when it changes and never cleared by a missing value; the tick passes it to the simulator for the 07:00 stand-up), `trmnlLocale?` (D168: the last `trmnl[user][locale]` a TRMNL screen request sent, normalized like `fr-FR`, written only when it changes and never cleared by a missing value; only `admin:engagement` reads it, to size translation demand), `language?` (D169: `en`, `fr` or `de`, the owner's picked language for the companion, device and alerts; absent follows the browser and `trmnlLocale`), `whatsNewSeen?` (D154: key YYYY-MM-DD.NN of the newest What's new change the owner hid, NN counting that day's changes from its first; absent means none since `createdAt`).

Indexes: `by_identity[tokenIdentifier]`, `by_alias[normalizedAlias]`, `by_heldAlias_and_until[heldAlias.normalized, heldAlias.until]`, `by_state[state]`.

Check a minimal revoked-auth-identity hash before upsert/authorization, including after user-row purge. Do not store email, TRMNL real name or extra Clerk profile fields merely because they are available. User is upserted through an authenticated onboarding mutation. Admin permissions use a server-controlled allowlist/verified claim rather than a client-editable `isAdmin` field.

### `heroes`

Fields:

- Ownership: `userId`, `name`, `class: warrior | rogue` (P37: at most one per class per account, `by_userId_and_class`), `gender?: male | female` (D149: purely cosmetic, absent means male; chosen at setup or recruitment, changed with a 200-gold makeover), `createdAt`, `isActive`, `schemaVersion`. Since D136 an account may hold a roster: the current hero is the only one with `isActive: true` and the profile's `activeHeroId`; a parked hero has `isActive: false` and `parkedAtTick`, is never simulated, ranked or raided, and on return its `wakeAtTick`, choice ticks and effect `untilTick`s move on by the parked gap. `deskCrawlerProfiles.lastSwitch` (`at`, `fromHeroId?`) enforces one switch a day with a ten-minute undo. `deskCrawlerProfiles.lastNameTagAt?` (D142) keeps the name tag to one a day per account. `deskCrawlerProfiles.activeHeroCard?` (`name`, `public`, D273) copies what other players' screens show of the current hero, so boards, floor lists and raid rows never read a rival's hero document: every change to the hero's name, visibility or the pointer writes it in the same transaction (`syncHeroCard`, `setCurrentHero`), the tick corrects it, and a row without one falls back to the hero. Deletion removes every hero of the account.
- Activation: `activationState: pending_trmnl | active`, `activatedAt?`. Proposed separate entry gate; `isActive` still means the current/non-retired hero, and gameplay `status` remains the six-state union including inventory sleep.
- Progress: `level`, `xp`, `lifetimeXp`, `hp`, `gold`, `lastLevelUpTick`.
- State: `status: exploring | resting | travelling | dead | paused | sleeping`, `biomeId`, `targetBiomeId?`, `arriveAtTick?`, `reviveAtTick?`, `pausedFromStatus?`, `wakeAtTick?` (sleep-only resume deadline, set when the bag is sorted or by `resumeAdventures`; a ready sleeper with none still wakes on the next tick, D179). While sleeping with a pending wake, `targetBiomeId` may hold the D29 Resume destination without `arriveAtTick`; the wake evaluation converts it to ordinary travel.
- Equipment: `weaponId?`, `armorId?`, `heldItemId?`; equipment/held references alone determine those roles. Held gear is owned but excluded from bag capacity and cannot be equipped until claimed.
- Legacy desk drawer (D111, removed in D123): `drawer?: Id<'items'>[]` and the counter `drawerFinds` stay optional in the schema so old documents validate, but nothing writes or reads them; a stored list's items count as bag gear. No production hero held one at removal. Drop both fields in a later release.
- Salvage and the workbench (D129, content v13): `items.kind` gains `material` (stack rows keyed by material template id with a `quantity`, outside the bag like potions, at most one row per kind, never sold); gear gains optional `tier` (the tier the workbench raised it to; absent means its template's) and `reinforced` (0 to 3; absent means 0), with `attack`/`defense`, `requiredLevel`, `saleValue` and `contentVersion` rewritten in place by `inventory.upgrade`. Counters `itemsSalvaged`, `gearUpgraded` and `topReinforcement` (the highest reinforcement any item reached; grow-only), written by the intents. Command logs `salvage_many`, `upgrade`, `reinforce` and `choose_affix` carry `materials` (yielded or spent). The bounded read stays 32 rows: 20 bag + 2 equipped + 1 held + 1 potion + 3 materials = 27, derived by `inventoryRowsNeeded` and checked by the catalog validator.
- Potion strengths (D131, content v14): up to three `kind: potion` rows per hero, keyed by template id (`minor_potion`, `healing_potion`, `major_potion`), all counted against the one pouch cap; no new field, no migration (the existing row is the healing potion). Counter `potionsCombined` (major potions made by `inventory.combinePotions`). Command log `combine_potions` carries `materials` (spent) and `potionsBought` (majors made); loot outcomes carry the found potion's `templateId`. The read bound becomes 20 + 2 + 1 + 3 + 3 = 29.
- Career ladder (D128, content v12): `career?: { rung, startedTick, armedAt?, armedCount?, fired?, reached: [{ id, tick, at? }], unclaimed?: [{ id, gold, tick, at? }] }` (D130: rewards waiting for `heroes.claimGoal`), written by the simulator at the hero's first v12 evaluation and whenever a rung is reached or a guarantee is armed or fired. Counters `itemsEquipped` (the equip intent) and `careerRungs`. Log kind `career` with a `career` outcome (`phase: reached | unlocked`, the rung or feature `id`, `title`, the next rung's title and `gold`).
- Office calendar (D139, content v19): `occasion?: { key, gifted? }` on the hero, where `key` is `<occasion id>@<start date>` of the last occurrence announced and `gifted` marks Christmas's gift as found in it; written by the simulator, never cleared. Counters `occasionsSeen` (announcements) and `raidMishaps` (Friday the 13th raids from either side, kept apart from `raidsLaunched`, `raidsWon` and `raidsLost`). Log kind `occasion` with an `occasion` outcome (`occasionId`, `key`); raid outcomes gain `mishap: true`. Occasion rules are catalog content and nothing about the calendar is stored.
- To-do list (D112, content v9): `todo?: { tasks: [3 × { templateId, biomeId?, monsterId?, target, progress, reward, addedTick, refillsSeen, doneTick? }], lastRefillTick, lastStandupAt, swapUsedTick? }`, written by the simulator at the hero's first v9 evaluation and on each stand-up; `heroes.swapTask` replaces one task. Counter `tasksCompleted`. Log kind `todo` with a `todo` outcome (`phase: done | standup`, each task's template, label and reward).
- Stance (D76): `stance?: cautious | balanced | bold`, absent means balanced; written only by `heroes.setStance`, read by the simulator adapter.
- Pouch (D77): `potionCap?`, a cap from the content pouch ladder; absent means the catalog constant. Raised by simulator milestones/finds, `inventory.buyPouch` and merchant purchases; never lowered.
- Merchant (D78): `merchant?: { offers[≤3], expiresAtTick, biomeId }`, written by the simulator on a visit, trimmed by `inventory.buyOffer` and cleared by the simulator at expiry or by the last sale.
- Effects (D80): `effects?: [{ id, untilTick }]` (at most three), written by the simulator and the choose intent, dropped on expiry, cleared by a knockout, banes removed by rest.
- Choice (D79): `choice?: { eventId, offeredAtTick, expiresAtTick, biomeTier }`, written by the simulator on an event draw, cleared by `heroes.choose` or by the simulator's default at expiry. The resolution is the log entry (`choose` command or a `choice` tick with `phase: defaulted`); there is no separate pending-choice table.
- Depth on the Sub-basement (D254, content v33): `descent?: { depth, best, streak }` (B1 is `depth: 1`; `best` never falls; `streak` is the wins in a row toward the next level down, under the catalog's `winsPerLevel`). Written only by the simulator, on an ordinary fight or a knockout on the endless floor, and absent until the hero's first fight there. It stays when the hero leaves, so it resumes at its depth; roster parking leaves it as it is, since it carries no tick. A catalog without the rule carries it untouched. Optional and additive, no backfill. `heroes.mine` returns `descent: { biomeId, depth, best }` (null under a catalog without the floor) and `profiles.view` the depth while on the floor and the best; the payload adds it to the floor's name.
- Bag (D61): `bagCapacity`, a capacity from the content ladder, set at creation from the world's pinned catalog and raised only by simulator milestones/finds or `inventory.buyBag`. Simulation logs record `detail.bagUpgrade { from, to, tierId, source }`, loot outcomes may be `found: 'bag'`, and purchase command logs record `detail.bagSlots`.
- Score accumulator (D31): `scoreHour?` (UTC hour start) and `scoreHourXp` (granted XP credited in that hour, not yet folded into `heroScoreWindows`).
- Inventory count (P23 candidate): `bagGearCount`, maintained transactionally with every gear insert/delete/claim, if V05 shows the narrow tick read is worthwhile.
- Tick markers: `eligibleFromTick`, `lastTick` (last evaluated tick; dormant heroes skipped between publications do not advance it), `lastProgressTick` (last successful gameplay evaluation), `lastAdvancedAt?`, `logSequence` (transactionally incremented for each new log).
- Safety: `simulationState: healthy | quarantined`, `quarantineReasonCode?`.
- Pause (D13, D229): `pausedFromStatus?` (the status Resume restores) and `pausedReason?: dormant` when the daily quiet-owner sweep paused the hero rather than the player; absent for the player's own pause. Anglers carry the same `pausedReason?` and a `lastCommandAt?` their command log stamps.
- Lifetime counters (grow-only safe integers): `combatWins`, `retreats`, `deaths`, `rescues`, `goldEarned`, `itemsFound`, `ticksExplored`, and from D65/O14 `monsterWins` (object keyed by catalog monster id), `eliteWins`, `jackpots`, `rareFinds`, `stanceChanges` (D76, the stance intent), `purchases` and `merchantVisits` (D78), `choicesMade` (the choose intent) and `choicesDefaulted` (D79), `epicFinds` (D81), `potionsUsed` (simulator and the drink intent), `trapsAvoided`, `restTicks`, `trips`, `itemsSold` (sell intents), and from D133 the optional `biomesVisited` (object keyed by biome id: arrivals, written by the simulator on arrival from content v16's deploy on; absent on heroes that have not travelled since, and never backfilled, since a floor's field note also opens on presence or a win there). The nine D65 counters are optional in storage until the one-off `achievements.backfillCounters` has visited every hero; every read path fills a missing counter with zero (`withCounterDefaults`), and every write stores the full set. Achievement predicates read only these plus level, bag capacity and the keepsake total.
- Achievements (D65): `achievementsVersion?`, the last catalog version evaluated; absent means a full pass is due on the next tick.
- Badges (P48, D233; P49 for heroes): anglers and heroes carry `achievementsSeenAt?`, the newest unlock the owner was shown; unlocks after it are new (the Dock's card, the More dot, the New tags). Absent reads as the badges' release (`BADGES_RELEASED_AT`, 2026-11-14 20:00 UTC), so earlier unlocks are never celebrated. Only `idleAngler.badges.markSeen` (or `badges.markSeen` for heroes, whose release is 2026-11-14 18:00 UTC) moves it, forward only and never past now. The payload and the Dock read new unlocks on `iaAchievements.by_userId_and_unlockedAt`, eight at most.
- Companion: `companionVisitBaseline?` containing server-captured `{ at, level, lifetimeXp, logSequence, counters }`, with only the four counters the return recap compares (D274). One checkpoint, no visit history; never changed by TRMNL polling. See [return-summary contract](build-readiness.md#a-compact-return-summary).

Indexes: `by_user_active[userId,isActive]`, `by_created[createdAt]`, `by_simulation_state[simulationState]`.

Maximum HP/ATK/DEF/XP threshold are derived, not competing authoritative columns. Hero documents are bounded and do not embed ever-growing logs or inventory.

An authenticated creation transaction validates the owned TRMNL install attempt and active grant, then reads the user's active-hero pointer and active-hero index before insertion. The pointer and `isActive` uniqueness include pending heroes. Concurrent create requests conflict/retry and result in exactly one current hero/starter kit. Convex indexes are not declared unique: enforce uniqueness transactionally for every logical unique key.

`createdAt` is assigned by the server. A run uses the stable creation index and cutoff; it does not iterate an index whose sort key it changes while simulating.

### `worldPins` (D278)

Fields: `game`, `activeContentVersion`, `worldSeed` (server-only), `publishedPublicationId?`. Index: `by_game[game]`. One row per game, copied from its world row in the transactions that switch the catalog or publish, and checked when each tick starts, which also fills a missing row. Live queries that do not show the tick itself read it through `readPins` or `readWorldPins` (falling back to the world row), because the world row is written twice a tick. Anything that needs the tick, the pause switches or the active run reads the world.

### `raidPool` (D110)

Fields: `heroId`, `shard` (a random uint32), `raidedAtTick?`. Indexes: `by_shard[shard]`, `by_heroId[heroId]`. One row per hero, created at the hero's first evaluation under a catalog with raid rules (the hero stores `raidPoolId?`), so switching content needs no backfill. A raider takes the first row at or after its plan's shard, wrapping once, and checks that one hero live (active, activated, healthy, exploring or resting, owner active and still pointing at it, not picked in the cooldown). A raid moves the picked row to the plan's second shard and sets `raidedAtTick`. A row whose hero is gone or retired is removed when picked. Deletion removes the row.

D141 (content v20) adds `biomeId?` (the hero's floor, patched by its own tick under a catalog with meetings, so it can lag a travel by one tick) and `metAtTick?` (the last tick the hero started a meeting or was met), with the index `by_biomeId_and_shard[biomeId, shard]`. A meeting starter reads its own row for its cooldown, takes at most two rows on its floor at or after its plan's shard (wrapping once), skips its own row and checks the first other hero live (active, activated, healthy, exploring or resting, on the same floor, at or above the meeting unlock, owner active and still pointing at it, not met in the cooldown). A meeting stamps the partner's row and moves it to the plan's second shard; the starter's own row is stamped after its first evaluation has joined it to the pool.

### `meetings` (D141)

Fields: `starterHeroId`, `starterUserId`, `starterName`, `starterNameVersion`, `starterClass`, `partnerHeroId`, `partnerUserId`, `partnerName`, `partnerNameVersion`, `partnerClass`, `tick`, `kindId`, `biomeId`, `state: pending | applied`, `appliedTick?`. Indexes: `by_starterHeroId_and_tick`, `by_partnerHeroId_and_state_and_tick`, `by_partnerHeroId_and_tick`, `by_state_and_tick`. The raid ledger's shape: the starter inserts its row in its own tick (starter and tick identify it), the partner's next exploring or resting evaluation reads its oldest pending row after any pending raid, and the same transaction marks it applied. Meeting logs store the other hero's owner and name version, masked like raid logs. Deletion removes every row the hero is party to; applied rows are kept for 30 days of ticks.

### `lostProperty` (D145)

Fields: `ownerHeroId`, `ownerUserId`, `biomeId`, `shard`, `templateId`, `kind: weapon | armor`, `rarity`, `affixId?`, `name` (the template name as dropped), `contentVersion`, `droppedTick`, `state: lying | found`, then once found `finderHeroId?`, `finderUserId?`, `finderName?`, `finderNameVersion?`, `finderClass?`, `foundTick?`. Indexes: `by_ownerHeroId`, `by_biomeId_and_state_and_shard`, `by_finderHeroId`. At most one row per hero, so the table never outgrows the hero count and needs no retention job: a knockout inserts the row or replaces a lying one (its shard is the graveyard stream's third draw that tick), a finder's tick marks it found in the same transaction that creates the labelled item (re-reading it first, so a second finder in the batch sees `found`), and the owner's next exploring or resting evaluation tells it and deletes the row. Every hero under a catalog with lost property reads its own row once per evaluation; a hero whose look hits takes at most two lying rows on its floor plus the owner's user doc.

`items` gains `relicUserId?`, `relicName?` and `relicNameVersion?` on a found spare (the first owner's account, public name and name version), with the sparse index `by_relicUserId` for deletion. Reads mask the name as "Hidden player" once the owner renamed, was suspended or is under name repair. `heroCounters` gains `lostPropertyFound?`. Log outcomes: `loot` gains `spare?` (`rivalHeroId`, `rivalName`, and the adapter's `rivalUserId?`, `rivalNameVersion?` for masking), and a new `lost_property` variant (`rivalHeroId`, `rivalName`, `rivalClass`, `templateId`, `biomeId`, `foundTick`, `rivalUserId?`, `rivalNameVersion?`) with log kind `lost_property`. Deletion removes the hero's own row and any row it found whose owner has not been told, and clears the three relic fields on other players' items, a batch at a time.

### `follows` (D143)

Fields: `userId` (the follower), `followedUserId`, `followedNameVersion` (the followed player's public-name version when followed; a mismatch reads as gone, so a rename ends the follow), `createdAt`, and the retired `rival?`, `raidsWon?` and `raidsLost?` (D143's rival, removed in D205 on 2026-10-20: never written since, kept for the rows that have them). Indexes: `by_userId_and_followedUserId` (the owner's list, at most 20 rows) and `by_followedUserId` (deletion; no query lists followers). The `raids` ledger keeps a retired `rival?: true` on rows the rival roll aimed before D205. Desk Crawler progress deletion and account deletion remove both directions in batches. See [friends](friends.md).

### `raids` (D110)

Fields: `raiderHeroId`, `raiderUserId`, `raiderName`, `raiderNameVersion`, `targetHeroId`, `targetUserId`, `targetName`, `targetNameVersion`, `tick`, `raiderWon`, `gold`, `raiderHpLost`, `targetHpPct`, `mishap?` (D139: a Friday the 13th mishap; `raiderWon` is false and `gold` is the raider's own loss), `state: pending | applied`, `appliedTick?`, `targetGold?`, `targetHpLost?`. Indexes: `by_raiderHeroId_and_tick`, `by_targetHeroId_and_state_and_tick`, `by_targetHeroId_and_tick`, `by_state_and_tick`. The raider inserts its row in its own tick (raider and tick identify it, so a replayed evaluation cannot insert twice); the target's evaluation reads its oldest pending row, and the same transaction marks it applied with what landed. Raid logs store the rival's owner and name version in their detail, and `raids.recent` masks a name whose owner is gone, suspended, under repair or renamed. Deletion removes every row the hero is party to; the other hero keeps its own log line. Applied rows are kept for 30 days of ticks.

### `items`

Fields: `heroId`, `templateId`, `contentVersion`, `kind: weapon | armor | potion`, `name`, `rarity: common | uncommon | rare | epic`, `requiredLevel`, `attack`, `defense`, `saleValue`, `quantity`, `createdAt`, `affixId?` (D81: rolled at generation on rare and epic gear; the adjective and modifiers come from the active catalog, so an unknown id is harmless).

Indexes: `by_hero[heroId]`, `by_hero_kind[heroId,kind]`.

Gear quantity is exactly 1; potion quantity is 1 to the pouch cap across every potion row (D131: one row per strength, `minor_potion`, `healing_potion`, `major_potion`), and zero quantity removes the document. At most 48 rows (`MAX_INVENTORY_ROWS`, D146; 41 under v22: 32 bag + 2 equipped + 1 held + 3 potion + 3 material); gear count minus the authoritative held reference is bag usage. No independent location flag. `attack` and `defense` are zero when not applicable. Stats are copied from content on acquisition. There is no independent `equipped` boolean to drift from hero references.

Item ownership must match equipment references. Sell/equip/consume always recheck ownership in the same transaction. Never accept a client-supplied sale value or derived stat.

## Game orchestration

### `worldState`

Singleton fields: `key: world`, `currentTick`, `lastStartedWallSlot?`, `activeRunId?`, `publishedPublicationId?`, `lastPublishedAt?`, `activeContentVersion`, `activeSimulationVersion`, `activeTemplateVersion`, `worldSeed`, `ticksPaused`, `maintenanceMode`, `schemaVersion`.

Index: `by_key[key]`.

Create the singleton with an idempotent internal initialization operation. Seeds are generated server-side and never included in public queries. No account creation mutation may replace the singleton.

### `simulationRuns`

Additive D65 fields on publication runs: `achievementCounts?` (unlock count per achievement id, merged once per batch) and `achievementPopulation?` (heroes tallied, i.e. every hero given a rank input).

Fields: `tick`, `wallSlot`, `scoreAt`, `publishes` (boolean fixed at start, D31), `startedAt`, `cohortCutoff`, `contentVersion`, `simulationVersion`, `seedVersion`, `state: simulating | ranking | completed | blocked`, `cursor?`, `batchSequence`, `nextScheduledFunctionId?`, `lastProgressAt`, `simulatedAt?`, `finishedAt?`, `processed`, `eligible`, `skippedDormant`, `paused`, `sleeping`, `heldFinds`, `deadWaiting`, `quarantined`, `batches`, `encounterCounts` (fixed object), `deaths`, `levelUps`, `failureCode?`, `recoveryAttempts`.

Indexes: `by_tick[tick]`, `by_state_started[state,startedAt]`, `by_started[startedAt]`.

The run carries the continuation and progress counters so a duplicate worker or watchdog can resume safely. The active-run guard spans simulation **and ranking**, until publication or an explicit blocked state.

`paginationVersion: 1`: runs use portable index-key cursors from `convex-helpers` pagination, which can resume on a restored deployment. Cursor fields remain internal.

### `simulationFailures`

Fields: `runId`, `heroId`, `reasonCode`, `simulationVersion`, `contentVersion`, `seedReference`, `inputSnapshot` (bounded validated domain state + inventory, no identity/token fields), `createdAt`, `resolvedAt?`.

Indexes: `by_run[runId]`, `by_created[createdAt]`, `by_hero[heroId]`.

Only pure-input/core validation failures are isolated per hero. Database/orchestration failures roll back the batch. The snapshot enables replay; a seed alone is insufficient if manual intents changed the starting state.

### `tickLogs`

Fields: `heroId`, `source: tick | command | lifecycle`, `tick?`, `runId?`, `commandId?`, `sequence`, `at`, `kind: combat | loot | trap | rest | travel | death | revive | levelup | achievement | system`, `summary`, `detail` (versioned discriminated union), `deltas: { xpEarned, gold, hp }`.

Indexes: `by_hero_at[heroId,at,sequence]`, `by_run_hero[runId,heroId]`, `by_at[at]`.

Tick logs are one combined event per processed gameplay tick; secondary level-up/death information is inside detail and summary. Commands append their own system logs. A server-assigned sequence/tie-break keeps simultaneous log order stable; use document creation ordering as a final tie-break. Device history returns the newest six across both sources with ISO UTC timestamps and date-aware local labels.

An `achievement` log (D65, source `lifecycle`) carries `detail { v: 1, achievementId, name, family, tier }` and zero deltas; it is written after the gameplay log that earned it, so it is the newest entry and drives the device celebration while the scene keeps following the newest gameplay event. Detail variants contain bounded combat rounds, template IDs, applied item changes, outcome and version. Bound summaries to 90 code points; detail target <= 1.5 KiB. Retain 72 hours, with paginated cleanup.

## Leaderboard snapshots and score history

### `heroScoreWindows`

Fields: `heroId`, `buckets` (this week's positive buckets, one per UTC day since D276, ascending; `hourStart` is the day's 00:00 UTC, or an hour folded after a missed publication), `cutoffHour`, `xp24h`, `xp7d`, `lastFoldedRunId?`, `scoreVersion`. Index: `by_hero[heroId]`.

Per tick, credit granted XP to the hero's `scoreHour`/`scoreHourXp` accumulator (folding an older-hour accumulator first). On publication runs only, fold the accumulator into its day's bucket, expire buckets from before Monday, and compute both totals (today from 00:00 UTC, this week from Monday 00:00 UTC, D202) in the same hero transaction. A week is at most seven buckets; empty days imply zero. Sleep/pause/quarantine still expire history at publication. Pure projection receives pinned time. Read one bounded document per publication; measure row bytes/CPU. Pending heroes have no earned score history.

### `rankInputs`

Fields: `runId`, `heroId`, `userId`, `eligible`, `ranked24h`, `ranked7d` (false when dormant for that board, D32), `cohortKey`, `negativeScore24h`, `negativeScore7d`, `activatedAt`, lifetime `negativeLevel`, `negativeXp`, `lastLevelUpTick`, `heroCreatedAt`, `heroKey`, `heroName`, `ownerAlias`, `publicNameVersion`, `class`, `level`, `xp`.

Indexes: `by_run_hero[runId,heroId]`, `by_hero[heroId]`, `by_run_order[runId,eligible,negativeLevel,negativeXp,lastLevelUpTick,heroCreatedAt,heroKey]`, `by_run_recent24[runId,ranked24h,cohortKey,negativeScore24h,activatedAt,heroKey]`, `by_run_recent7[runId,ranked7d,cohortKey,negativeScore7d,activatedAt,heroKey]`.

Written only by publication runs (D31): one immutable projection per eligible hero covers all views. Pending/ineligible owners excluded; waiting/sleeping/quarantined included in lifetime and, unless dormant, recent boards. Uniqueness is transactionally enforced.

### `leaderboardPublications`

Fields: `runId`, `state: building | ready | published | obsolete`, `previousPublicationId?`, `asOfTick`, `scoreAt`, `totalPlayers`, `currentBoard: overall | recent_24h | recent_7d`, `currentCohort?`, `cursor?`, `batchSequence`, `nextScheduledFunctionId?`, `rankRowsBuilt`, `generationsBuilt`, `lastProgressAt`, `builtAt?`, `publishedAt?`.

Indexes: `by_run[runId]`, `by_state[state]`, `by_published[publishedAt]`. No unbounded group map. Guarded builder validates one lifetime rank row per eligible hero, one recent row per board for each included hero, and complete board/cohort coverage, then promotes this pointer atomically with run completion.

`paginationVersion: 1`: each publication pins portable pagination independently of its simulation run. Generations persist rank counters and Top 100 entries once per page/cohort, rather than rereading and patching them for every hero.

### `leaderboardGenerations`

Fields: `publicationId`, `runId`, `board: overall | recent_24h | recent_7d`, `cohortKey` (`all` for lifetime), `cohortMinLevel?`, `cohortMaxLevel?`, `state: building | ready`, `nextRank`, `totalPlayers`, `entries` (max 100), `asOfTick`, `scoreAt`, `windowStartAt?`, `windowEndAt?`, `builtAt?`.

Indexes: `by_publication_board_cohort[publicationId,board,cohortKey]`, `by_publication[publicationId]`. Entries contain internal hero/user IDs for privacy checks, aliases/hero name/public-name version, class/level/current XP, rank and recent score where applicable. Public projection omits IDs.

### `heroRanks`

Fields: `publicationId`, `generationId`, `board`, `cohortKey`, `heroId`, `rank`, `previousRank?`, `rankDelta?`, `level`, `xp`, `score?`.

Indexes: `by_publication_board_hero[publicationId,board,heroId]`, `by_generation_rank[generationId,rank]`, `by_publication[publicationId]`, `by_hero[heroId]`.

The own scoped row identifies the captured cohort; do not derive it from newer live level. First appearance/group change has null delta. Retain current/previous publication sets plus active build. Bounded cleanup deletes whole obsolete sets and related inputs; no protected pointer may be removed.

### `heroWeekResults` (D249)

Fields: `heroId`, `week` (`keepsakeWeek`), `rank`, `cohortKey`, `totalPlayers`, `xp`. Index: `by_heroId_and_week`.

A hero's final This week rank, copied from the week's last publication when the next week's first one is promoted, only for heroes with XP that week. Two weeks are kept per hero; account deletion removes them with the hero.

## TRMNL connection model

### `trmnlGrants`

Fields: `userId`, `tokenHash` (SHA-256 of high-entropy TRMNL token), `state: active | revoked`, `createdAt`, `lastVerifiedAt?`, `unconfirmedScreenAt?` (D257: when a screen last polled with this token but could not be confirmed; rewritten at most hourly, cleared on confirmation or an uninstall for the grant).

Indexes: `by_token_hash[tokenHash]`, `by_user[userId]`.

The grant binds a token to a companion account. Do not infer one grant equals one physical device or one installation. Repeated code exchange can return an existing token; ordinary installs cannot reassign that token to another Clerk account. A deleted-account fresh-start exception requires V09-proven current authorization and explicit new-instance proof; old code/token alone is denied.

### `trmnlInstallAttempts`

Proposed recovery state: `userId`, `grantId`, `flowHash` (hashed browser secret), `targetUuid?` for owned repair, `state: pending | completed | expired`, `createdAt`, `expiresAt`, `completedUuid?`. Indexes: `by_grant_state[grantId,state]`, `by_user_state[userId,state]`, `by_flow_hash[flowHash]`, `by_expires[expiresAt]`.

Create after authenticated exchange and owner-preserving linking; one pending attempt per grant, expiring/superseding older pending attempts transactionally. Propose 20-minute validity and purge within 24 hours. D257: the owner's Finish setup (`trmnl.finishScreenSetup`) reopens one for each of their grants marked `unconfirmedScreenAt`, valid 24 hours and flagged `reopened: true` so install funnels leave it out. No raw code, JWT or installation token here; the encrypted pending cookie holds the approved callback/code for its browser lifetime.

Confirmation atomically checks grant/owner, pending intent and UUID. New attempts accept only previously unknown UUIDs; repairs accept only their explicit target. Tombstones/revoked grants remain authoritative without current repair authorization. Completion is idempotent for that UUID. Delayed callbacks cannot create fresh intent. Remaining correlation ambiguity is a V06 gate, not proof of a new installation.

### `trmnlInstances`

Fields: `grantId`, `userId`, `uuid`, `pluginSettingId?`, `label?`, `state: active | uninstalled | disconnected`, `confirmedBy: success_callback | screen_request`, `createdAt`, `lastScreenServedAt?`.

Indexes: `by_uuid[uuid]`, `by_grant[grantId]`, `by_user[userId]`.

The authenticated success callback normally creates/upserts the instance. An authenticated first screen request may confirm it if the one-shot callback was lost. Uninstalled/disconnected UUID tombstones are not automatically reactivated by an old screen request. Tombstone reinstallation requires a current owner-authorized attempt targeting that UUID; success events alone are insufficient. Verify token/UUID behavior before implementation.

Optional `lastScreenServedAt` records successful response assembly, not renderer/display acknowledgement. Do not count screens as hero ticks. Since D229 it is also the owner's sign of life for the daily quiet-owner sweep, for Idle Angler installations too (the Idle Angler screen route stamps it since D229), and the stamping mutation wakes a hero or angler the sweep paused. Poll telemetry is throttled to at most one write per hour per instance (`SCREEN_SERVED_THROTTLE_MS`, D150) and is outside the critical response path; the companion uses it only to stop the first-days playlist tip once a screen has been fetched at least `INSTALL_RENDER_MS` (30 minutes) after the installation, because TRMNL renders the screen once on Save whether or not the device shows it. A missed telemetry write must not fail a valid screen response.

### `trmnlManagementHandoffs`

Fields: `tokenHash` (hash of generated handoff secret), `uuid`, `expiresAt`, `createdAt`, `claimedBy?`, `claimedAt?`.

Indexes: `by_token_hash[tokenHash]`, `by_expires[expiresAt]`.

Only a validated management JWT creates a handoff. Return the raw short-lived secret once to an HttpOnly browser flow; no installation bearer or TRMNL JWT in client local storage. Claim requires Clerk identity matching the already linked instance's owner. Claimed retries by that same owner may return the same management destination; never permit cross-account relinking.

## Intents and abuse limits

### `operationReceipts`

Fields: `userId`, `operationId`, `operation`, `argumentHash`, `result` (small validated union), `createdAt`, `expiresAt`.

Indexes: `by_user_operation[userId,operationId]`, `by_expires[expiresAt]`.

State-changing companion requests carry a generated operation ID. Successful result + receipt commit with state change. Same ID and arguments returns the original result; changed arguments return a conflict. Retention 24 hours; duplicate safety beyond that window is not promised. Failed transactions create no successful receipt.

### `rateLimitBuckets`

Proposed simple MVP table: `key`, `windowStart`, `count`, `expiresAt`; indexes `by_key_window[key,windowStart]`, `by_expires[expiresAt]`. Use bounded per-user/per-operation windows; see [API](api.md). A current Convex rate-limiter component may replace this table after inspection; record the decision before adding either implementation.

### `waitlist` (D105, removed)

The launch list's table held each address until the launch email was accepted. The email went to all 16 addresses on 2026-10-13, the table emptied itself, and the table, its functions and the account-deletion step for attached entries were removed the same day (D151).

### `launchList` (D201)

Fields: `gameSlug`, `email?` (a visitor's, normalised), `tokenIdentifier?` (a signed-in player's; no address is stored, it comes from Clerk at send time), `locale`, `state: waiting | sending | failed`, `attempts`, `createdAt`. Indexes `by_gameSlug_and_email`, `by_gameSlug_and_tokenIdentifier`, `by_gameSlug_and_state`, `by_tokenIdentifier`. A row is deleted once its launch email is accepted, when its owner leaves (`leaveMine`, or the unsubscribe link with its HMAC token), or with the account.

### `feedback` (D107)

Fields: `tokenIdentifier`, `clerkUserId`, `publicAlias?` (when the account has a game), `message`, `page?`, `state: pending | sent | failed`, `attempts`, `createdAt`. Indexes `by_tokenIdentifier`, `by_createdAt`. Rows stay after the email is sent and are deleted with the account; `failed` means Resend refused three times, and `feedback:recent` still shows the message.

## Alerts (D114)

### `users.alerts`

Optional object on the user: `asleep`, `merchant`, `quietStart`, `quietEnd` and optional `offReason: 'no_devices'`. Absent means both kinds are off. `users.timezone` is rewritten from the browser whenever preferences are saved and is used for quiet hours and the local day of the caps.

### `pushSubscriptions`

`userId`, `endpoint`, `p256dh`, `auth`, `label`, `createdAt`. Indexed by `userId` and `endpoint`. At most five per account.

### `alertOutbox`

`userId`, `heroId`, `kind` (`asleep` or `merchant`), `key` (`heroId:kind:tick`, the row's identity), `eventTick`, optional `offerId`/`offerName`, `state` (`pending`, `sending`, `sent`, `skipped`, `failed`), optional `reason`, `notBefore`, `attempts`, optional `localDay` (set while sending or sent, for the caps), `createdAt`, `updatedAt`. Indexed by key, by state and `notBefore`, by user and local day, and by creation time.

### `alertSender`

Singleton row (`key: 'sender'`) holding the scheduled sender job and its run time, so a tick never queues a second run.

## Deletion checkpoints, revocation and administrative audit

### `accountDeletionJobs`

Fields: `userId?`, `clerkSubject?` (only until provider deletion verified), `state: pending | running | blocked | completed`, `phase`, `cursor?`, `sequence`, `nextScheduledFunctionId?`, `providerDeletionState`, `createdAt`, `lastProgressAt`, `completedAt?`, `reasonCode?`, `recoveryAttempts`.

Indexes: `by_user[userId]`, `by_state_progress[state,lastProgressAt]`. One active job per owner, guarded durable phases: deny/mask, capture minimal credential revocation, batched purge/scrub, dedicated-Clerk deletion, verify/remove local identity, complete. Keep bounded checkpoints through failure/deploy/retry; remove subject/user references from retained completed diagnostics. If a blocked build holds inputs, scrub display identity without altering order/eligibility and defer structural removal until safe.

### `revokedTrmnlCredentials`

Fields: `tokenHash`, `revokedAt`, `reasonCode`, `policyVersion`; index `by_token_hash[tokenHash]`. No old owner/profile/raw credential. Retain while an old external credential can authenticate; no short arbitrary TTL. Remove only after proven external revocation or retirement of the accepting integration. Reused-token fresh linking is denied until V09 proves a separately authenticated new-instance path; ordinary screen/code replay never clears this record.

### `revokedAuthIdentities`

Fields: hash of Clerk issuer/subject identity, `revokedAt`, `reasonCode`; index `by_identity_hash[identityHash]`. No profile/raw subject. Deny replay of still-valid Clerk JWTs after local/provider purge before users.ensure can recreate that identity. Retain while this identity could authenticate to the integration; returning players require a genuinely new auth identity. V09 verifies this boundary with real tokens.

### `adminAuditEvents`

Fields: verified admin actor reference, bounded action/target references, `reasonCode`, `at`, bounded public-safe outcome. Indexes: `by_at[at]`, `by_target[targetRef]`. Proposed 30-day diagnostic retention; scrub deleted-player references and avoid offending-name/profile/token copies. Used for recovery, release selection, suspension/restoration and name repair.

### `operationalIncidents`

Fields: `incidentKey` (run + stall kind), `runId`, `state: open | recovered`, `openedAt`, `recoveredAt?`, and fixed alert/recovery delivery objects: `state: pending | sent | failed` (recovery omitted until resolved), bounded `attempts`, `lastAttemptAt?`, `providerReference?`, `nextScheduledFunctionId?`. No player identity, token or unbounded delivery history. Indexes: `by_key[incidentKey]`, `by_state_opened[state,openedAt]`, `by_opened[openedAt]`. Transactionally create one incident per run/stall; guard one notice worker per type. Provider idempotency and unknown-outcome recovery are A11 verification work. Email failure does not block simulation recovery. Retain unresolved incidents; clean recovered delivery-complete records after a proposed 30 days. See [incident policy](build-readiness.md#operational-alerts).

## Referential integrity and lifecycle

- Foreign keys are enforced by application transactions, not SQL constraints.
- Deletion first sets `users.state=deleting`, immediately denying intents, display reads and future simulation/rank eligibility through owner checks. Disconnect/revoke large connection sets in bounded continuations; do not scan every installation in the initial transaction.
- Mask that user's copied names in all public board reads immediately. A bounded Top 5 read may look up the five associated user states; do not return stale personal names.
- Delete items (including held), recent-XP history, logs, receipts, connection/install-attempt/management records and historical rank rows in batches. Purge copied identity fields in retained generations/failure snapshots before the account is considered deleted. The durable deletion job also deletes the dedicated Clerk user; network steps have explicit retry/completion evidence and never regain game authority.
- Do not delete or change ordering/eligibility fields in a building run's rank inputs/rows during account purge. Mask names immediately using the deleting owner state, let the coherent generation finish, then scrub/delete that owner's retained rows and copies. Keep the minimal deleting user tombstone until the purge is verified complete.
- Leaderboard ranks may retain gaps for a suppressed user until the next published snapshot; do not silently renumber some entries while returning an old per-hero rank.
- Suspended users cannot simulate or submit intents; old public names are masked until the next generation. Pause and inventory sleep are different and remain ranked, while recent scores expire. Public-name version mismatch/missing owner masks copied names even after restricted repair finishes; identity edits never change frozen ordering.

## Retention plan

| Data | Retention/default | Cleanup rule |
| --- | --- | --- |
| Hero / owned items | Persistent until account deletion | No TTL |
| Companion visit checkpoint | One per current hero | Replace only from guarded rendered-view acknowledgement; purge with hero |
| Tick/command logs | 72 hours | Indexed batches, oldest first |
| Raid ledger (D110) | Pending until the target applies it; applied rows 30 days of ticks | Indexed batches by state and tick; pool and ledger rows purge with the hero |
| Runs | 30 days | Completed/old only; never delete active/blocked run |
| Failure replay inputs | 7 days | Redacted input domain only |
| Publication/generation/rank rows | Current + previous + building sets | Protect publication pointer and all associated rows |
| Recent-XP history | This week, <=7 daily buckets/hero plus one accumulator (D276) | Expire at publication; purge on deletion |
| Deletion jobs | Until verified complete; 30-day scrubbed diagnostics | Never drop active/blocked checkpoint |
| Admin audits | Proposed 30 days | Scrub deleted-player references; indexed batches |
| Operational incidents | Proposed 30 days after recovery/delivery resolution | Protect open incidents and pending/failed delivery requiring triage |
| Revoked credential/auth-identity hashes | While external credential/identity can authenticate | Purpose-disclosed, no arbitrary TTL; V09 governs fresh authorization |
| Rank inputs | Until generation obsolete | Delete with generation cleanup |
| Operation receipts | 24 hours | Indexed expiry pages |
| Alert outbox (D114) | 7 days whatever the state | Daily bounded cleanup by creation time; purged with the game or the account |
| Push subscriptions (D114) | Until removed, replaced by a sixth device, answered 404/410 by the push service, or the game or account is deleted | No TTL |
| Install attempts | 20-minute validity; purge within 24 hours | Deny expired confirmation immediately; preserve active connections |
| Handoffs | 10-minute validity; purge within 24 hours | Deny expired immediately regardless of cleanup |
| Rate buckets | Until expired | Daily bounded cleanup |
| Uninstall tombstones | Until explicit relink/account deletion | Prevent stale request resurrection |

Each cleanup job has a per-invocation row/byte budget and a continuation. Monitor oldest retained row and backlog. Retention is a product proposal and must be disclosed where relevant.

## Deletion boundary verification

D22 confirms deletion of game data and the dedicated Desk Crawler Clerk identity. Authority/display are denied immediately; completion is only after provider deletion and batched purge are verified. Returning players may start fresh only through genuinely new authorization; never restore deleted progress or treat old code/token replay as proof.

V09 must demonstrate replay denial after purge and a safe returning-player path under real token reuse. Minimal hash revocation records are retained while credentials remain usable; UI/privacy discloses purpose/lifetime. If fresh reuse cannot be proven safe, deny reuse. Do not imply local row deletion revokes TRMNL or erases backups/cached images.

## TRMNL-exclusive activation invariant

Creation prepares `pending_trmnl` only after verified code exchange and a current owned install attempt. The bounded starter kit/welcome are initialization, not earned rewards. Pending heroes have no simulation, gameplay intents or rank inputs.

Within saved-instance confirmation, an internal activation helper validates active owner/grant/instance and the authorized attempt, then atomically changes the existing current hero to `active` and stamps `activatedAt`. It never creates a hero or starter kit. A confirmed instance linked through an already completed, unexpired attempt can satisfy the same gate during Clerk-authenticated creation if confirmation raced ahead; match its UUID/owner/grant and require it still active.

At first activation initialize `eligibleFromTick = world.currentTick + 1`, `lastTick = world.currentTick`, `lastProgressTick = world.currentTick` and `lastLevelUpTick = world.currentTick`; leave `lastAdvancedAt` absent until real gameplay. These are the pre-play baseline, not earned progress. Pending creation may provision those markers, but activation replaces that baseline exactly once. Replays, second installations and repairs never reset it.

Grant linking, claimed client connection flags and a screen query alone cannot activate a hero. Only authenticated success confirmation or the V06-verified first-screen lifecycle recovery can consume the authorized install attempt. Expiry/restart keeps the existing pending hero/kit. Activation is permanent until the existing retirement/deletion lifecycle; disconnect/uninstall does not revert it.

## D54 stored recap source

Since D274 the installation keeps the last finished period's digest: `trmnlInstances.recap?` (`v`, `heroId`, `to`, `digest`), written with `lastScreenServedAt` by the first fetch at least ten minutes after the period ends, and used while the version, hero and period end match. No recap table, new index or backfill is needed. Device assembly uses `tickLogs.by_heroId_and_at_and_sequence` for the authorized hero over `(now − 12 hours, now]`, taking 201 rows and aggregating the newest 200, when no stored digest matches. Commands can consume the cap; an extra row means a partial digest, never a claimed full total. Additive optional combat-outcome `gearRarity` is recorded from the transaction’s awarded item. Existing combat logs omit it and remain valid; loot already records rarity. History retention/deletion, rewards and hero state are unchanged.

## Idle Angler (D115)

Idle Angler's tables sit beside Desk Crawler's in the same deployment ([spec](idle-angler.md#data)).

- **Engine tables** `iaWorldState`, `iaSimulationRuns`, `iaSimulationFailures`, `iaLeaderboardPublications`, `iaAchievementStats` come from the same factory as Desk Crawler's (`lib/engine/tables.ts`), so their fields and indexes match. Their `heroId` holds an angler id. Runs count `landed`, `released` and `gotAway`. Idle Angler has no XP boards (D116), so it has none of the ranking tables (score windows, rank inputs, generations, ranks); its hourly publication carries achievement rarity only, and its boards are `iaCatchRecords`.
- **`idleAnglerProfiles`**: `userId`, `state: active | deleting`, `anglerId?`, `anglerPublic?` (D273: the angler's page visibility, kept as `activeHeroCard` is), `createdAt`; index `by_userId`. One per user.
- **`anglers`**: the owner, activation and engine markers as on `heroes`, and the fishing state: `level`, `xp`, `lifetimeXp`, `gold`, `status: fishing | paused`, `waterId`, `travelTo?`, `rodTier`, `coolerTier`, `baitOnHook?`, `bait` (units per bait class), `access`, `logbook` (species id to count, best grams, first tick), `counters`, `quietTicks`, `publicProfile?`. No name: the owner's public alias is shown. Indexes `by_userId_and_isActive`, `by_createdAt`, `by_simulationState`.
- **`catches`**: `anglerId`, `speciesId`, `grams`, `value`, `caughtTick`, `contentVersion`, `createdAt`; index `by_anglerId`. At most the cooler's capacity (24 at the top tier), so an angler read stays bounded.
- **`iaTickLogs`**: as `tickLogs`, keyed by `anglerId`, with Idle Angler's event kinds and a flat detail.
- **`platformGames`**: `slug`, `status: hidden | preview | live`, `updatedAt`; index `by_slug`. One row per game once an admin sets its status.
- Shared tables: `trmnlGrants`, `trmnlInstances`, `trmnlInstallAttempts` and `gameDeletionJobs` accept either `gameSlug`; `operationReceipts.scope` adds `idle-angler`; `operationalIncidents.runId` takes either game's run.
- Retention: Idle Angler logs, failures and runs follow Desk Crawler's windows in the daily cleanup. Deleting Idle Angler progress revokes only Idle Angler connections and purges the angler, its catches, logs and score windows; account deletion purges both games.
