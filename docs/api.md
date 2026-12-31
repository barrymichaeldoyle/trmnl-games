# Companion and backend API contracts

These are planned Convex function contracts. Public companion functions use Clerk authentication unless explicitly stated. HTTP contracts are in [TRMNL integration](trmnl.md).

## Desk keepsakes (D46, implemented locally)

`keepsakes.mine({})` returns only the authenticated activated owner’s `{ totalCollected, lastClaimWeek, nextAvailableAt, connected, easterEgg }` or null. It contains no claim code; next availability derives from the last server-selected claim week, not a wall-clock read in the query.

`keepsakes.claim({ operationId, code })` returns `{ operationId, changed, outcome: claimed | already_claimed | invalid_code | easter_egg, totalCollected }`. The sample screen's code (482 917) is first checked as the player's real code; otherwise it finds the hidden Easter Egg (D140), `changed` only the first time, without using the week's claim, counting a wrong guess or meeting the wrong-code limit. Current owner/week/connection are resolved server-side; current or prior-week codes award at most once in the current UTC week. Codes are six digits (D73); letter codes from earlier screens are accepted until 2026-10-19. Invalid codes return a definite outcome and commit the limiter/receipt; ten wrong codes in a UTC day return `RATE_LIMITED` for the rest of that day, and `RATE_LIMITED` otherwise retains the normal intent contract. No gameplay or ranking changes. Both account and game deletion deny the operation. [Full contract](playlist-retention.md).

## Common intent contract

State-changing companion functions receive `operationId` (client-generated UUID, retained across retries) alongside the listed arguments. For gameplay intents, server resolves the user's active hero; clients do not send a user ID or authoritative stats. Item IDs identify an intent but never prove ownership.

Every mutation performs identity/revoked-auth-hash/owner-state checks, receipt lookup, validation, rate limit, state change and successful receipt. Append an appropriate hero/audit event when state changes and a hero exists; onboarding/settings do not require an invented hero log. Gameplay intents first require `activationState: active`, otherwise reject with `TRMNL_REQUIRED`; quarantined heroes reject with `SERVICE_PAUSED`; settings/disconnect/deletion remain available; own read/support views remain available. The same operation ID + arguments returns the original result, including if a network failure hid the first result. A different operation/argument hash for that ID returns `OPERATION_CONFLICT`.

Companion visit acknowledgement is presentation bookkeeping: no hero log/reward/rank changes, and it remains available during pause/sleep/quarantine under active-owner authorization. It uses the same operation-ID/receipt rules.

Error contract: `{ code, message, retryable, retryAfterMs? }` through a structured Convex error. User-visible messages are short; include no stack, token, private identity or internal document details. Successful state-changing results return `{ operationId, changed, ...resultFields }`.

Failures are not receipts for successful operations. Transport retries are bounded; do not retry a rejected state/ownership validation blindly.

## Public queries

| Function | Arguments | Result | Bounded reads |
| --- | --- | --- | --- |
| `users.me` | none | public alias, legacy timezone (D39), owner/game state, sanitized hero name/status/activation state, analytics consent, `hasActiveInstallation` | Identity index + user/current game profile/hero + first owned active installation + revoked-identity hash lookup when no user row exists |
| `heroes.mine` | none | sanitized hero state including activation state, derived stats, XP threshold, biome unlocks and which biome is safe (D132), stance and every stance's thresholds and victory XP share (D76), `merchantTicksLeft` (D78), the pending `choice` with each option's concrete change and the adventures left (D79), `effects` with names, blurbs, kind and adventures left plus `baseAttack`/`baseDefense` beside the modified `attack`/`defense` (D80), `todo` once the world runs content v9 and the hero has a list (D112: each task's slot, label with bold marks, progress, target, reward, done flag, named biome and whether it is local; whether the swap is available; `nextStandupAt` in UTC milliseconds from the owner's stored TRMNL offset; the refill hour), `career` once the world runs content v12 and the hero has a place on the ladder (D128: the pointer, the ladder length, both counting only the rungs shown since D132 hides a retired rung the hero never reached, the current rung with title, blurb, gold, whether it is done in the companion and its value and target, and every rung with its state `done | current | ahead` and the wall time it was reached, plus `unclaimed` rewards waiting for the Claim button, D130), `class` and `className` and `roster` (D136: the roster level under the world's catalog, whether the account's Warrior has opened it, the hero count and the Warrior's level; null before content v18), `unlocks` under a catalog with unlocks (each feature's label, level and whether this hero has it), `lore` under a catalog with field notes (D133: every floor in order with its name, level, safety, whether its note is open and the note when it is, and its monsters with name, lifetime wins, open flag and note; plus `open` and `total` counts; null before content v16), `descent` under a catalog with the endless floor (D254: `{ biomeId, depth, best }`, depth 1 before the first fight there and `best` null until then; null before content v33), server tick/health | User + active hero + bounded equipped items/world/run |
| `heroes.returnSummary` | none | Nullable visit baseline, observed level/lifetime XP/log sequence, nullable gains, current bag/unequipped counts, held name and status/wake/simulation state | Own user + current hero + <=32 inventory rows; no history scan |
| `raids.recent` | none | D110: the owner's last five raids, both directions, newest first (tick, role, rival name masked like rank rows, `profile` when that player's page is public, `rival` for a D143 rival raid, won, gold, HP lost, pending, and `mishap` for a D139 Friday the 13th raid) and the lifetime record from the four raid counters plus `mishaps`; null without a hero | Two bounded ledger takes plus one owner read per row |
| `meetings.recent` | none | D141: the owner's last five meetings, both directions, newest first (tick, time, role, the other hero's name masked like rank rows, `profile` when that player's page is public, and class, kind id and name, boon name, floor, pending) and the lifetime `total` from the `meetings` counter; null without a hero | Two bounded ledger takes plus one owner read per row |
| `lostProperty.mine` | none | D145: whether the active catalog has lost property, the hero's own spare (name, floor, and once found the finder's masked name and whether it links to a public page), the other players' spares the hero holds (name, rarity, kind, masked owner name, link) and the lifetime `total` from `lostPropertyFound`; null without a hero | One own-row get, one bounded item read (40), one owner read per distinct owner |
| `follows.list` | none | D143: the owner's follows (≤20), newest first: follow id, `state` (`public`, `private` when the page is hidden, `gone` when renamed, suspended or without an active hero, masked as "Hidden player"), and for `public` the hero's name, class, level, status, floor and all-time rank; plus `limit` (D205 removed the rival flag, the raid record, `rivalOf` and the owner's own rank) | Own user + current hero + world + publication + ≤20 follow rows, each with its owner, game profile, current hero and one rank row |
| `follows.status` | `alias` | D143: what a public hero page offers the viewer: null (signed out, no hero, own page, or not followable), else `followId` (null when not following), `full` | Own user + current hero + the alias's user, game profile and hero + one follow row (+≤21 when not following) |
| `heroes.recentLog` | `paginationOpts` | Own log page with id/time/tick/kind/summary/source and display deltas; continuation. Additive `deltas.potionsFound` is 0 or 1, derived from the stored loot outcome, including same-tick use. No raw simulation detail | Hero-index page |
| `inventory.badges` | none | The companion shell's tab marks from any tab: bag `used` and `capacity`, `held` (a find waits for a slot) and `rewardWaiting` (a goal reward awaits its Claim); null without a hero. The shell reads this alone, not `heroes.mine` and `inventory.mine` | Hero inventory index |
| `inventory.mine` | none | Bag gear (≤20 unequipped) + equipped + ≤1 held gear + ≤1 potion stack, equipment/held IDs, capacity/used, D61 `ladder` (current bag name; next bag with capacity, price, milestone and whether it can be bought now; D122 adds `findable` and `merchantDiscountPct`, the same on `pouch`) and wake readiness. D129: `materials` (the three stack rows with counts, empty under a catalog without a workbench), `workbench` (the affix price and the affix list, or null), and per gear item `salvage` (its yield), `suffix` ("Mk III +2"), `reinforced`, `nextStep` (kind, label, gold, materials, the stat before and after, required level, shortfall, affordable) and `affixable` | Hero inventory index |
| `achievements.near` | none | D274: `withinReach` alone, for the Hero page: up to three badges, or null without an active hero | Own active hero |
| `achievements.mine` | none | Catalog/evaluated versions, own unlock rows (`id`, `unlockedAt`), one progress row per family (tier, earned id/name/blurb/date, next tier, value/target), `withinReach` (up to three next tiers nearest their target, each `id`, `family`, `tier`, `goal`, `value`, `target`; D253) and the current publication's rarity tally (`counts`, `totalPlayers`, `scoreAt`) or null before the first publication (D65) | User + active hero + ≤1,024 unlock rows + keepsake row + publication + stats document |
| `leaderboard.view` | board overall/recent_24h/recent_7d (default recent_7d), optional validated cohort | Scoped Top 100, own rank/score/delta if in selected group, period/cohort/group/global counts and as-of | Published set + own scoped row + selected generation + bounded privacy masking |
| `trmnl.myConnections` | limit 1–20, cursor? | Instance page/continuation plus <=5 recent pending attempts; UUID/label/state and validated return link | Own instance page + bounded own pending-attempt index; never token/hash |
| `census.office` | none | Unauthenticated. The landing tally (D174): heroes who have started (parked roster heroes included, pending installs excluded), monsters they have defeated (every combat win) and gear they have found, plus gear sold, gear salvaged, potions drunk, gear upgraded, raids won and tasks done. Null before the first tick writes it. One row, replaced each tick; not a hero list. The page shows the three headlines and one of the extras, chosen in the browser, when that extra is above zero | The `officeCensus` row |
| `presence.here` | none | Signed-in owner (D216). Everyone else the last tick found on the current hero's floor: `others` (all of them) and `named` (up to 50 by level: public name, hero name, level, whether the public page is open; hidden owners are only counted). Null without a hero or while travelling. `heroes.mine` biomes carry the per-floor `others` count |
| `profiles.view` | `alias` (2–20 after normalizing) | Unauthenticated. Hero page (D109), public unless the owner hid it (D144): public name, hero name/class/level/status/floor, scene path, start date, all-time rank, five lifetime counts, highest earned tier per achievement family with rarity counts for those ids, and the raid record as counts (D110). Null for private, missing, suspended, name-repair or inactive heroes alike. The art route draws the same hero's social card at `/art/card/hero/<alias>.png` (1200x630 PNG from the internal `profiles.card`, 404 while private, an hour's cache). `leaderboard.view` rows carry `profile: true` for a visible hero whose page is public; the device ranking never does | Alias index, current hero, ≤5 logs, own rank row, publication tally, own unlock rows |
| `alerts.mine` | none | D114: the VAPID public key (null until configured), the stored timezone, both switches, quiet hours, `offReason` and each device's id, label, creation time and endpoint fingerprint (never the endpoint); null without a hero | User + current hero + ≤6 subscription rows |
| `admin.health` | none | operational run/cost/cleanup summary | Admin authority + bounded recent rows |

No unbounded public hero lists, arbitrary hero-ID reads, or public token lookup function. Public hero pages (D109) are looked up by public name and only for heroes whose owner opted in.

## Public mutations

`users.setAnalyticsConsent({ allowed: boolean })` is a D67 presentation/support preference, outside the operation-ID receipt contract. It resolves the caller from authentication, updates only an active owner's optional `analyticsConsent`, and returns null. No hero log, reward or advancement. See [analytics](analytics.md) for browser consent and server event semantics.

| Function | Arguments (plus operation ID) | Behavior / result | Preconditions |
| --- | --- | --- | --- |
| `users.ensure` | `publicAlias`, `timezone` for first onboarding | Upsert server-derived identity; return user ID | Signed in; normalized alias unique |
| `users.setLanguage` | `language` (`en`, `fr`, `de` or null) | D169: the owner's language for the companion, TRMNL screens and alerts; null clears it so the companion follows the browser and the device the TRMNL account. Same value no-op; presentation only | Active signed-in owner; no game advancement |
| `users.setTimezone` | `timezone` | Legacy compatibility endpoint; validate IANA timezone, same value no-op; absent from current UI (D39) | Active signed-in owner; no game advancement |
| `heroes.create` | `name`, `installAttemptId` | Prepare pending Warrior + starter kit/welcome; return hero ID and activation state | Active user; no current hero; owned unexpired server-verified TRMNL attempt and active grant |
| `heroes.recordCompanionVisit` | `expectedLogSequence` | Capture current server level/lifetime XP/sequence/time; receipt replay idempotent | Active signed-in owner and activated hero; guarded sequence; no game advancement |
| `heroes.changeBiome` | `biomeId`, `leaveStandoff?` | Set one-tick travel; return arrival tick. Leaves a dug-in elite behind (D163) | Exploring/resting; destination unlocked; `STANDOFF_RUNNING` while a standoff runs unless `leaveStandoff` is true |
| `heroes.walkAway` | none | D163: clear a dug-in elite at once | No standoff is a no-op; any playable hero |
| `inventory.usePotion` | optional `templateId` (D131) | Consume one potion and return healed HP. With `templateId`, that strength (`NO_POTION` names it when empty); without, the smallest potion that heals to full, else the strongest held. Logs `use_potion` ("Drank a major potion.") | Exploring/resting/travelling (D118), below full HP, potion available |
| `inventory.combinePotions` | optional `batches` (1–10, default 1) | D131: per batch, turn the catalog recipe's potions (three minors) and materials (one Scrap) into one major potion; count `potionsCombined`; log `combine_potions` with `materials` and `potionsBought` | Exploring/resting/travelling/sleeping; under a catalog with potion strengths (`POTIONS_UNAVAILABLE`); enough of the source potion (`NOT_ENOUGH_POTIONS`) and materials (`NOT_ENOUGH_MATERIALS`), each naming the shortfall |
| `inventory.equip` | `itemId` | Equip bag gear and return derived stats | Owned non-held gear, required level; exploring/resting/sleeping |
| `inventory.unequip` | `slot: weapon | armor` | Clear slot; empty slot is no-op | Exploring/resting/sleeping; a free bag slot (`BAG_FULL`, D61) |
| `inventory.buyBag` | `tierId` | D61: spend the tier's gold price, set the hero's bag capacity, log the purchase with `bagSlots`. The client names the bag it saw; a changed offer is refused | Exploring/resting/sleeping; `tierId` is the next tier and, for a milestone tier, at most one ahead of the guaranteed tier (`BAG_UNAVAILABLE`; D122 shop tiers are always next in order); enough gold (`NOT_ENOUGH_GOLD`) |
| `inventory.sell` | `itemId` | Sell one bag gear item; return awarded gold | Owned unequipped non-held gear; exploring/resting/sleeping |
| `inventory.sellMany` | `itemIds` (1–32 distinct; 1–30 before D146) | Sell every listed bag item atomically; return total gold and count. Any invalid item rejects the whole request with no sale | Each item owned, unequipped, non-held gear; exploring/resting/sleeping. Counts as one committed intent for rate limiting |
| `inventory.salvageMany` | `itemIds` (1–32 distinct; 1–30 before D146) | D129: strip every listed bag item for materials atomically (the found tier in units of the rarity band's material, epic ×3), added to the hero's material rows; return the count. Logs `salvage_many` with `materials` | As `sellMany`, under a catalog with a workbench (`WORKBENCH_UNAVAILABLE`) |
| `inventory.upgrade` | `itemId` | D129: apply the item's next workbench step (the next gear tier within its slot, then +1 to +3 reinforcement), rewriting `attack`/`defense`, `requiredLevel`, `saleValue`, `tier`, `reinforced` and `contentVersion` in place; spend the step's materials and gold; return the gold spent. Logs `upgrade` or `reinforce` | Owned, non-held gear (equipped is fine); exploring/resting/travelling/sleeping; a workbench; a next step (`INVALID_STATE` when fully reinforced); the result equippable at the hero's level (`LEVEL_TOO_LOW`); materials (`NOT_ENOUGH_MATERIALS`, naming the shortfall) and gold (`NOT_ENOUGH_GOLD`) |
| `inventory.chooseAffix` | `itemId`, `affixId` | D129: fit the chosen affix to rare or epic gear for the catalog's affix price, replacing the one it had. Logs `choose_affix` | As `upgrade`; rare or epic (`ITEM_NOT_AVAILABLE`); a known affix the item does not already carry (`INVALID_INPUT`) |
| `inventory.buyPouch` | `tierId` | D77: spend the pouch tier's gold price and set `potionCap`; log the purchase | Exploring/resting/sleeping; the tier must be the next early one |
| `inventory.buyMakeover` | `gender` | D149: spend 200 gold from the current hero and set its gender (`female` stored, `male` clears the field); log the purchase | Active, unquarantined hero in any status; not the current gender; no daily limit |
| `inventory.buyNameTag` | `name` | D142: spend 200 gold from the current hero and rename it; stamp `deskCrawlerProfiles.lastNameTagAt`; log the purchase | Active, unquarantined hero in any status; one a rolling day per account (`NAME_TAG_SOLD_OUT`); hero-name rule; not the current name |
| `inventory.buyOffer` | `offerId: potions \| pouch \| bag` | D78: buy one merchant offer once; potions join the stack, a pouch or bag sets its cap; the visit closes after its last offer | Exploring/resting/sleeping; open unexpired visit; gold; a potion bundle must fit the pouch |
| `inventory.claimHeld` | none | Clear held reference, preserve same item/stats | Sleeping, held find exists, a free bag slot (`BAG_FULL`) |
| `inventory.resumeAdventures` | `biomeId?` | Set next-tick wake deadline and optional pending destination (D29); return wake tick and arrival tick if travelling. Repeating with the same arguments while wake is pending is a no-op; a different destination replaces the pending one before wake | Sleeping, no held item, a free bag slot; destination unlocked and not the current biome |
| `users.replacePublicNames` | required alias/hero replacement fields | Validate restricted repair, increment public-name version, clear completed repair flags; preserve progress | Active owner with admin-set repair requirement; not ordinary rename |
| `users.changePublicName` | `publicAlias` | D142: change the public name, increment public-name version, hold the old name from others for 7 days | Active owner without a pending repair; once per 7 days (`NAME_CHANGE_LIMIT`, `PLAYER_NOT_FOUND`, `FOLLOW_LIMIT`); alias rule; free, held and in-use names refused (`ALIAS_TAKEN`) |
| `follows.follow` | `alias` | D143: follow the player behind a public hero page; following again after their rename refreshes the stored name version | Active owner with a hero; the target must pass `profiles.view`'s checks and not be the owner (`PLAYER_NOT_FOUND` for every failure); at most 20 follows (`FOLLOW_LIMIT`) |
| `follows.unfollow` | `followId` | D143: stop following; unchanged when the row is gone or not the owner's | Own follow row only |
| `heroes.pause` | none | Save exploring/resting status and pause | Already paused is no-op; dead/travelling/sleeping rejected |
| `heroes.choose` | `optionId` | D79: answer the pending choice; the server applies the option's authored effect once and clears the choice; returns gold and HP after | Open unexpired choice; option must belong to its event; quarantined rejected |
| `heroes.setStance` | `stance: cautious \| balanced \| bold` | Set the sustain stance (D76); counts `stanceChanges` and logs a command story. Switches with nothing logged between them share one line ("Stance set to [[Bold]] from balanced."), switching back to where it started removes the line and the count, and the first switch awards stance achievements (D103) | Any gameplay status; quarantined rejected; current stance is a no-op; unknown stance rejected; D128: refused with `LOCKED` below the world catalog's stance unlock (level 3 under v12 to v14, level 7 from v15, D132) |
| `heroes.claimGoal` | `rungId?: string` | D130: pay one goal reward waiting in `career.unclaimed` (oldest first, or the named rung), count it as earned and log a command line ("Claimed 30 gold for a goal: Travel to the Server Room."); returns `gold` | A reward waiting (`NOTHING_TO_CLAIM`); a ladder under the world's catalog (`INVALID_STATE`); quarantined rejected |
| `heroes.swapTask` | `slot: 0 \| 1 \| 2` | D112: replace one unfinished to-do task with a new one of another kind, dropping its progress, and log a command line ("Swapped a task: Win 12 fights."). The new task comes from the hero's `quest` stream at the world's current tick, so a retry writes the same task; swapping the away-biome task always writes a local one | A list under the world's catalog (`TODO_UNAVAILABLE`); slot 0 to 2 (`INVALID_INPUT`); task not ticked off (`TASK_DONE`); one swap per refill period (`SWAP_USED`); quarantined rejected |
| `heroes.setPublicProfile` | `visible: boolean` | Show or hide the hero's public page (D109). Off until turned on | Activated hero required; same value is a no-op |
| `roster.mine` | `now` (client minute) | D136: the roster page: whether the world's catalog has classes, whether the account's Warrior has opened the roster and at what level, every hero with class, level, status, HP, gold, floor, current flag and adventures parked, each class's rule and whether it is recruited, whether the current hero can be parked, and the switch clock (`nextAt`, `undoHeroId`, `undoUntil`) | User + bounded roster (at most one hero per class) + world |
| `roster.recruit` | `heroClass: warrior \| rogue`, `name`, optional `gender` (D149) | D136: create a level-1 hero of a class not on the roster, parked current hero and all, and make it current; counts as the day's switch | `LOCKED` below the Warrior's roster level; `INVALID_STATE` for a class already held or a current hero that is dead or travelling; `RATE_LIMITED` within a day of the last switch |
| `roster.switchHero` | `heroId` | D136: park the current hero and bring a parked one back, its timers moved on by the gap; once a day, or back to the hero just left within ten minutes | `HERO_NOT_FOUND` for another account's hero; `INVALID_STATE` for a dead or travelling current hero; `RATE_LIMITED` |
| `heroes.resume` | none | Restore prior status; no catch-up | Exploring/resting already unpaused is no-op; sleeping uses resumeAdventures |
| `trmnl.disconnect` | `instanceId` | Tombstone that instance, preserve hero | Own instance; repeated disconnect no-op |
| `deletion.requestDeletionEmail` | None; authenticated action | Reserve a confirmation and email the verified primary Clerk address; no deletion | Own account; one request per 30 minutes |
| `feedback.send` | `message` (1–2000 chars after trimming), `page?` (a site path) | D107: store the message and email it to Barry with the verified primary Clerk email as Reply-To; retries the email three times | Signed in (no game needed); revoked or deleting accounts refused; 5 per player and 200 overall per hour |
| `deletion.requestDeletion` | `operationId`, `confirm: DELETE`, email `token` | Disable authority/mask public names; start durable whole-account deletion | Same signed-in identity, delivered/unexpired email proof and explicit POST |

No manual revival, policy editing, ordinary rename, buy merchant item, spell, prestige or guild mutation in MVP. Unused controls must not appear disabled in the web UI as if they are implemented.

Return-summary first visit/pending setup has no invented delta. Earned XP is the lifetime-XP difference; current gear counts do not claim every item is new/unreviewed. `recordCompanionVisit` answers a stale observed sequence with `{ changed: false, recapChanged: true }` before writes (a result, not an error, since Convex reports every thrown error to Sentry). The client renders refreshed data before a bounded retry; it never submits authoritative checkpoint stats. No SSR/prefetch/hidden-page/device acknowledgement. Keep the displayed recap stable for the current visit. Full [recap semantics](build-readiness.md#a-compact-return-summary) apply.

Potion sale and bag management while dead are deferred. Bag equip/unequip/sell and bag, pouch and merchant purchases work in exploring/resting/travelling/sleeping so storage can be managed (D117). Held gear must be claimed before equip/sale. Potion use also works while travelling (D118); `changeBiome` and voluntary pause remain exploring/resting-only. Wake schedules next-tick eligibility, not an immediate encounter. A sleeping hero chooses its next biome through `resumeAdventures(biomeId)`: on the wake tick it begins travelling instead of rolling an encounter and arrives on the following tick, matching ordinary travel.

D114 alert intents (operation-ID receipts, scope `desk-crawler`):

| Function | Arguments (plus operation ID) | Behavior / result | Preconditions |
| --- | --- | --- | --- |
| `alerts.subscribe` | `endpoint` (https, ≤1,024), `p256dh`, `auth` (base64url), `label` | Stores this browser's push subscription. The same endpoint on the same account updates its keys. An endpoint saved by another account moves to this one, and that account's alerts turn off if it was their last device. A sixth device replaces the oldest. Clears `offReason` | Active user with a hero |
| `alerts.setPreferences` | `asleep`, `merchant`, `quietStart`, `quietEnd` (0–23, different), `timezone` (IANA, `UTC` if invalid) | Saves both switches and the quiet hours, and rewrites `users.timezone` | Turning a kind on needs a device (`INVALID_STATE`); equal hours are `INVALID_INPUT` |
| `alerts.removeDevice` | `deviceId` | Deletes one of the caller's devices; removing the last turns both kinds off | Own device; another account's id changes nothing |

## Public actions for TRMNL UI

| Function | Authority | Input / output |
| --- | --- | --- |
| `trmnl.completeInstall` | Clerk identity + valid TRMNL install code | `code`, `gameSlug`, legacy `timezone`, optional `publicAlias`/`heroName`, D149 `heroGender` and D67 `analyticsConsent`; exchange remotely, link hash/attempt internally, return `activationState` and `heroCreated`. The web server holds the validated callback URL in its encrypted cookie and returns the approved redirect |
| `trmnl.prepareManagement` | Valid TRMNL signed management JWT | UUID/JWT; validate against TRMNL JWKS, create short-lived handoff, return opaque handoff token + expiry |
| `trmnl.claimManagement` | Clerk identity + opaque handoff | Atomically claim only if linked owner matches; return own connection management destination |

Actions are not single transactions. Token exchange is retried only because TRMNL documents repeated code exchange returns the same token; linking still checks hash uniqueness and owner identity. `completeInstall` never returns the raw installation token to the browser.

Management verification alone does not grant gameplay-mutation authority. The user signs in with Clerk to manage the previously linked account. A TRMNL UUID cannot be used to take over a different companion user.

## Internal functions

| Function | Purpose |
| --- | --- |
| `sim.startTick` | Guard and create one logical run per accepted wall slot |
| `sim.simulateBatch` | Process page under run/sequence guard |
| `sim.watchdog` | Inspect active run/scheduled job and recover or block |
| `leaderboard.beginBuild`, `buildBatch`, `publish` | Build all scoped recent/lifetime generations and atomically promote their complete publication |
| `trmnl.linkGrant` | Owner-preserving grant upsert after code validation |
| `trmnl.confirmInstance` | Idempotent authenticated success/first-render lifecycle; atomically activate an existing prepared hero under authorized install intent |
| `heroes.activateForConfirmedInstallation` | Internal transaction helper shared by confirmation and the completed-attempt creation race; proof checks and first-activation baseline only |
| `trmnl.recordTrmnlUser` | D112: store the TRMNL `utc_offset` the screen route received on the owner (`users.trmnlUtcOffset`), and D168: the TRMNL `locale` (`users.trmnlLocale`, normalized like `pt-BR`). The route calls it only when the payload query saw a different value; it rechecks, bounds the offset to ±14 hours, keeps only canonical locales, and a missing or invalid value never clears the stored one |
| `alerts.claimDue`, `alerts.recordResults`, `alertsPush.deliver` | D114 sender: claim up to 50 due outbox rows and decide each (recheck, quiet hours, caps), push to each device with VAPID from a Node action, then record sent/retry/failed and delete devices the push service answered 404 or 410; each transaction schedules the next run for the earliest pending row |
| `trmnl.uninstallInstance` | Tombstone UUID without deleting hero |
| `trmnl.payloadForInstance` | Fixed-cost canonical payload query under trusted grant/instance authority |
| `maintenance.cleanupBatch`, `purgeAccountBatch` | Bounded retention and durable game/provider deletion continuations |
| `admin.resumeRun`, `releaseHero` | Guarded recovery, reason required, audit event |
| `admin.repairPublicNames`, `suspendUser`, `restoreUser` | Verified admin, bounded reason/target, atomic name version/mask or state change, audit; never reset progress |

Never call internal functions directly from browser/Workers clients. A public authenticated action/server-facing contract mediates the authority and calls internals inside Convex.

## Rate limits and validation

Proposed defaults:

- Committed hero intents: 60 per 10 minutes per user; stricter creation/install limit of 5 per 10 minutes. A rejected mutation rolls back its in-transaction limiter write; do not claim this counts every invalid attempt.
- Alias/name length, biome IDs, gear quantity/stat invariants and operation IDs checked server-side.
- Invalid/expired install codes and management JWTs rejected without creating grant/hero state.
- Render credentials grant read-only screen/payload authority. The documented one-time lifecycle activation consumes prior Clerk-authorized install intent and prepares next-tick eligibility; it grants no simulation rewards. No companion gameplay intent is authorized by a TRMNL bearer.
- Screen endpoints remain tolerant of ordinary polling and manual refresh; a static user-agent or IP range is not authentication.

Rate limits must cover direct public Convex function calls as well as web routes. An edge-only rate limit cannot protect a mutation callable through the Convex SDK. Select one atomic limiter implementation in the foundation package; document window semantics and retry behavior. External-call actions use a separate committed preflight limiter before token/JWKS network work, with cheap input validation first. Do not persist “failed attempts” by throwing after a limiter write in the same mutation transaction.

## Stable error codes

`UNAUTHENTICATED`, `ACCOUNT_UNAVAILABLE`, `HERO_EXISTS`, `HERO_NOT_FOUND`, `INVALID_INPUT`, `ALIAS_TAKEN`, `INVALID_STATE`, `BIOME_LOCKED`, `ITEM_NOT_AVAILABLE`, `ITEM_EQUIPPED`, `ITEM_HELD`, `TODO_UNAVAILABLE`, `TASK_DONE`, `SWAP_USED`, `LOCKED`, `NOTHING_TO_CLAIM`, `BAG_FULL`, `BAG_UNAVAILABLE`, `POUCH_UNAVAILABLE`, `POUCH_FULL`, `MERCHANT_GONE`, `OFFER_UNAVAILABLE`, `NO_CHOICE`, `NOT_ENOUGH_GOLD`, `HELD_ITEM_PENDING`, `NAME_REPAIR_REQUIRED`, `LEVEL_REQUIREMENT`, `NO_POTION`, `FULL_HP`, `LEVEL_TOO_LOW`, `NOT_ENOUGH_MATERIALS`, `WORKBENCH_UNAVAILABLE`, `NAME_CHANGE_LIMIT`, `NAME_TAG_SOLD_OUT`, `RATE_LIMITED`, `OPERATION_CONFLICT`, `INSTALL_INVALID`, `TRMNL_REQUIRED`, `CONNECTION_CONFLICT`, `CONNECTION_UNAVAILABLE`, `MANAGEMENT_EXPIRED`, `SERVICE_PAUSED`, `RECAP_CHANGED`, `STANDOFF_RUNNING`.

Unknown transient backend errors map to a retryable generic service message. Do not classify a programmer invariant failure as an endlessly retryable user operation.

## Compatibility

Add optional fields/functions without changing existing meaning. Mutations should avoid returning complete database documents; return stable result fields and let reactive queries refresh views. Version any breaking external HTTP contract at the URL and payload level. Old TRMNL templates must continue to work during backend/web deploy ordering.

## Retry lifetime and settings consistency

Receipt idempotency lasts 24 hours. Retain original operation ID/arguments and first-submitted time for a bounded retry. Beyond that horizon stop automatic replay, refresh authoritative state and require a deliberate new intent if desired. An expired receipt cannot prove a potion was not already consumed.

`users.ensure` creates onboarding data; retries never reset an existing alias, timezone or owner state. `users.setTimezone` retains receipt/authority/validation rules for older clients only (D39). Current onboarding supplies UTC to the legacy backend argument without collecting a browser timezone; companion times use the browser's local timezone. Settings are not gameplay intents and remain available during quarantine; suspended/deleting accounts still fail authority. Disconnect/deletion likewise remain accessible during quarantine.

The installation action enforces callback allowlists at its own boundary, not only UI logic, and records the bounded attempt. Management verification uses only configured HTTPS JWKS: bounded fetch/cache, one unknown-key refresh, no JWT-supplied key URLs. It never extends an expired TRMNL token; verified landing creates our handoff.

## Activation gate and retry behavior

`installAttemptId` is a server record reference, never proof by itself. `heroes.create` validates Clerk owner, grant, expiry and attempt state inside the transaction. Pending attempts prepare a draft; completed attempts additionally verify the matching active confirmed instance and may activate immediately through the same helper. No-install, foreign-owner, stale, revoked or fabricated attempts fail without hero/item writes.

If a pending hero already exists, restart installation against it using `trmnl.completeInstall`; do not recreate it or award a second kit. A duplicate create receipt returns its original result. Saved-instance confirmation atomically activates that current pending hero at most once; an account without a prepared hero stays unlinked. Additional connections never alter activation/tick markers.

Own reads/settings/connections/deletion work during pending setup. Every gameplay mutation checks persisted activation, including direct Convex SDK calls. The canonical payload query only reads state; activation belongs to the preceding trusted lifecycle transaction. See [activation invariants](data-model.md#trmnl-exclusive-activation-invariant).

## Approved moderation and deletion boundary

Barry initially owns support/admin; private support email handles account/name reports, public GitHub issues handle non-private bugs, two-business-day response target. Admin repair assigns safe temporary names and repair flags/version; owner replacement is restricted to those flags. Ordinary rename stays deferred. Public reads mask stale name versions until refreshed, even after owner repair completes; all admin decisions are audited.

`deletion.requestDeletionEmail({})` reads the verified primary address from Clerk; no client can supply a recipient. A transactional indexed reservation deduplicates requests across tabs and concurrent actions. The email and its confirmation expire after 30 minutes. Retries use an immutable message and Resend idempotency key, with at most three attempts. Failed delivery does not start deletion or bypass the cooldown. `deletion.deletionEmailStatus({})` returns only the requesting identity's delivery state, recipient and expiry, never the secret or hash.

The `/account/delete` loader seals the email token into an encrypted HttpOnly/Secure/SameSite cookie and redirects to a clean URL. GET and email scanners never delete or consume the proof. The page and server functions use no-store responses; the page is noindex/no-referrer, and its contents are blocked from replay. The final explicit POST requires sign-in to the requesting account and typing DELETE. `deletion.requestDeletion` rejects former immediate calls without email proof. Confirmation consumes the proof and commits authority denial plus the durable job atomically; a consumed-proof retry acknowledges the already-started deletion without another job. The email reservation alone leaves the account active. Clerk direct self-deletion must be disabled during rollout; signed provider/admin `user.deleted` webhooks still reconcile genuine provider deletions.

Shared Clerk deletion is a retryable external step after denial, not a client action; completion does not depend on a logged-in browser. Finalization deletes the account's intent rate buckets and email records and scrubs exact user/hero/Clerk/identity references from administrative audit actors and targets in indexed batches. Minimal revoked hashes persist while external tokens remain usable; old code/token alone never authorizes a fresh start. V09 is still required for any returning-player relink exception. `internal.deletion.scrubDeletedAccountReferences` repairs old completed deletions only when the account is absent and its auth revocation exists.

Clerk user.deleted events use a verified signed webhook to enqueue the same idempotent deletion workflow when provider-side deletion occurs first. Register POST /auth/clerk/webhook in Convex through the integration lead; verify configured signing secret and bounded body before trusted mutation. No unsigned/client claim starts another owner's purge. Revoked-auth hash checks prevent stale JWTs from recreating purged identities. This mechanism is part of V09 proof, not a live integration.

Provider events are asynchronous and can arrive more than once or out of order; deletion/revocation is terminal for that Clerk subject, so late create/update events cannot restore authority. V09 must exercise duplicates, delayed delivery and failed-delivery recovery before promising provider-side deletion completion. See [Clerk's delivery contract](https://clerk.com/docs/guides/development/webhooks/overview) and [signature verification](https://clerk.com/docs/reference/backend/verify-webhook).

## D54 device activity recap

`trmnlPayload.mine` and the authenticated installation screen share the same nullable additive `recap` projection. It summarizes a separately bounded twelve-hour history read, independent of the ten recent stories and of `heroes.returnSummary`/`recordCompanionVisit`. The device projection never changes the companion checkpoint. No new registered public function or client-supplied authority is added; missing/cross-owner/deleting/pending identities retain their existing denial/null behavior. See [device contract](trmnl.md#d54-device-recap-template-v25-candidate).

## D69 returning-player reconnection

`trmnl.completeInstall` now optionally returns `reconnectionRequired: true` after a revoked-token exchange; it reserves a draft instead of creating a profile. The web page preserves its validated callback/cookie and shows Save → Configure instructions. Normal installation results are unchanged.

| Public function | Inputs | Authority / result |
| --- | --- | --- |
| `trmnl.reconnectionStatus` (query) | none | Clerk-owned draft only: ID, names, draft/proof expiry and verified UUID; never hashes or raw JWTs. Reactive query returns expiry fields; mutations enforce deadlines. |
| `trmnl.verifyReconnection` (action) | `attemptId`, `uuid`, `jwt` | Authenticated Clerk identity plus freshly verified TRMNL RS256 JWT, correct audience/subject/kid/iat/exp; internal mutation rechecks owner, identity revocation, draft deadline and UUID ownership. Opening does not create or activate game data. |
| `trmnl.completeReconnection` (mutation) | `operationId`, `attemptId`, `confirm: CONNECT` | Same owner and live proof; one atomic UUID-scoped connection and fresh profile/hero if absent, existing progress preserved, activation and receipt deduplicated. Foreign/live-owned UUIDs denied. |

`trmnl.recordReconnectionProof` is internal and accepts identity/timestamp only from the verifying action. Callback/first-screen recovery still cannot authorize revoked tokens for unknown UUIDs. A pending reconnect permits a Save callback acknowledgement without creating state; polling remains 404 until the explicit confirmed scope exists. See [returning flow](trmnl.md#returning-after-deletion-d68).

## Idle Angler (D115)

Functions live under `idleAngler.*` ([spec](idle-angler.md)). Intents use the common contract with receipt scope `idle-angler`:

| Function | Effect |
| --- | --- |
| `idleAngler.anglers.sellCatches({ catchIds })` | Sells 1 to 24 chosen fish from the owner's cooler |
| `idleAngler.anglers.buyNextRod`, `buyNextCooler` | Buys the next tier at its fixed price |
| `idleAngler.anglers.buyAccessItem({ access })` | Waders or the Pier Permit |
| `idleAngler.anglers.buyBaitTubs({ bait, tubs })` | Whole tubs up to 72 units of that bait |
| `idleAngler.anglers.chooseBait({ bait })` | The bait on the hook from the next cast |
| `idleAngler.anglers.travelTo({ waterId })` | Moves at the next tick, which casts nothing |
| `idleAngler.anglers.pause`, `resume`, `setPublicProfile` | As Desk Crawler's |
| `deletion.requestGameDeletion({ gameSlug: 'idle-angler' })` | Deletes Idle Angler progress only |

Queries: `idleAngler.anglers.dock` (angler, cooler, bait, shop, forecast, stories), `idleAngler.anglers.logbook`, `idleAngler.payload.preview`, `idleAngler.presence.here` (D220: everyone else the last tick found fishing the angler's water, `others` and up to 50 `named` by species logged there with their standing; null while paused or heading elsewhere; the dock's waters carry the per-water `others` count), and `platform.list` (games this viewer can see). Admin: `platform.setGameStatus`.
