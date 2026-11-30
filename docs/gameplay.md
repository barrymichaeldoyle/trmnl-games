# MVP gameplay rules and content

Rule status: one Warrior/three biomes, death/revival, public pseudonyms and pause/resume are confirmed. Other numerical defaults below are **proposed for balance testing**. The simulator package must implement one consistent version rather than choose its own numbers.

## Hero and starting state

| Field | Proposed starting value / meaning |
| --- | --- |
| Class | `warrior`; no class selection or special passive |
| Level | 1 |
| XP | 0 toward the next level; lifetime XP separately accumulated |
| HP / maximum HP | 100 / 100 |
| Gold | 0; nonnegative integer |
| Biome | `office_cubicles` |
| Status | `exploring` |
| Gear | Common Letter Opener (+3 ATK), Common Cardigan (+2 DEF), equipped |
| Potions | 3 of a single healing template, stack cap 20 |
| First log | “Your shift begins in the Office Cubicles.”; no onboarding XP/gold |

The hero's first encounter occurs in the next eligible scheduled run after verified TRMNL activation. Pending setup earns no encounters/rewards/rank. Account creation and Save grant no extra simulation ticks; after activation, display refresh/connectivity never determines progression.

Public aliases are 2–20 supported display characters; hero names 2–16. Trim whitespace, normalize Unicode, reject controls, HTML/Liquid delimiters and unsupported emoji, and escape text at render time. Use an allowlist suitable for MVP device fonts; broaden localized names after font verification. Alias uniqueness is case-insensitive. No global uniqueness requirement for hero names. The rule lives in `@trmnl-games/platform`, so every name field in the companion and install pages checks it as the player types and names the refused characters, with an accent-free suggestion; the server check stays authoritative.

## Stats and progression

Derived stats at level L:

- Maximum HP = `100 + 12 * (L - 1)`.
- Base attack = `10 + 2 * (L - 1)`; add the equipped weapon's attack.
- Base defense = `4 + floor(0.75 * (L - 1))`; add the equipped armor's defense.
- XP required to leave level L = `floor(50 * L^1.6)`, the shared curve, times the catalog's share for the level (D251, content v31): 100% to level 10, rising in a straight line to 200% at level 20 and 300% at level 30, and 300% from there (`levelCurve`, `xpToLeave(level, content)`). A catalog without a curve plays the shared curve as it is. The world switch keeps every hero at the same share of its level (`rescaleXp`), so a slower curve never moves a progress bar back.

Store level, current-level XP and lifetime XP. ATK/DEF/maximum HP are derived by one shared domain function. No DEX, INT, MP, crit, dodge, hunger, status effects, stance or passive skills in MVP.

On level-up, subtract the old level's XP requirement, increment level, increase current HP by the **increase** in maximum HP, then clamp to the new maximum. Repeat if multiple levels are earned. Do not refill HP completely. Update the level-reached logical tick for leaderboard ties only if level changes. All rewards and stat values must remain finite nonnegative safe integers.

XP is never lost on death, travel, equipment changes or selling. Fixed biome rewards make overleveled safe play progressively slower relative to XP requirements. Do not scale encounter rewards to the hero's level or higher stats would reward permanent tutorial farming. No level cap is introduced in MVP; test progression over at least 30 and 90 simulated days.

Approved pacing targets (D24): a level gain in day 1, Server Room unlock around days 2–4 and Cafeteria unlock around days 8–14 for occasional-management cohorts. These concern unlocks, not automatic travel or guaranteed seed outcomes. [Build refinements](build-readiness.md) define cohort policies and measurements; tune pacing and inventory-sleep cadence together.

## Biomes

Weights are integer probabilities out of 100. They must sum to 100 in content validation.

| ID / display name | Unlock level | Combat | Loot | Trap | Rest | Monster tier |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `office_cubicles` / Office Cubicles | 1 | 30 | 30 | 10 | 30 | Safe, tier 1 |
| `server_room` / Server Room | 4 | 40 | 25 | 15 | 20 | Tier 2 |
| `cafeteria_depths` / Cafeteria Depths | 8 | 45 | 25 | 15 | 15 | Tier 3 |
| `archive` / Archive | 12 | 50 | 25 | 15 | 10 | Tier 4, drops tier-3 gear (D133, content v16) |
| `parking_garage` / Parking Garage | 16 | 50 | 25 | 15 | 10 | Tier 5, drops tier-3 gear (D133, content v16) |
| `boiler_room` / Boiler Room | 20 | 50 | 25 | 15 | 10 | Tier 6, drops tier-4 gear (D228, content v30) |
| `vault` / Vault | 28 | 50 | 25 | 15 | 10 | Tier 7, drops tier-5 gear (D252, content v32) |
| `sub_basement` / Sub-basement | 36 | 50 | 25 | 15 | 10 | Tier 8, drops tier-5 gear, no bottom: depth B1, B2, ... (D254, content v33) |

The Sub-basement (D254, [spec](biomes.md#the-sub-basement-d254)) is difficulty tier 8 at level 36, drops the Vault's tier-5 gear and has no bottom. The hero has a depth there (`descent`), shown as B1, B2 and so on: ten wins in a row take it a level down, and a fight that costs it more than a quarter of its maximum HP, a retreat or a knockout sends it a level back up, never above B1. Each level below B1 gives the monster 8% more HP and 2% more attack and pays 1% more XP and 2% more gold, all in whole percents of the template, applied after the same draws, so a hero settles at the depth its level, gear and reinforcement can hold, without being knocked out to find it. The depth stays when the hero leaves; dug-in elite ticks leave it alone. The Vault (D252, [spec](biomes.md#the-vault-d252)) is difficulty tier 7 at level 28 and drops tier 5 (attack 25, defense 20, required level 28), with a Mk V workbench step that carries reinforcement as the Mk IV step does; its monsters pay about 1.27 times the Boiler Room's XP rather than the 1.5 times each earlier floor took, so the level curve of content v31 holds, and dug-in elites on tiers 6 and 7 have their own numbers (`standoff.byTier`). The Boiler Room (D228, [spec](biomes.md#the-boiler-room-d228)) is difficulty tier 6 at level 20 and the first floor to drop a new gear tier: tier 4 (attack 18, defense 14, required level 20), with a Mk IV workbench step that carries a piece's reinforcement with it. The Archive and the Parking Garage (D133, [spec](biomes.md)) are difficulty tiers 4 and 5 for monsters, to-do targets and pay, potion drops and merchant and decision gold, but name tier 3 as the gear tier they drop (`gearTier`), since the workbench ceiling is its own slice. Their field notes (one per floor and per monster, read on the companion once the hero has stood there or beaten it) change nothing in play.

Approved content floor (D26): 4 monsters per biome (12 total; 20 under content v16; 24 under content v30; 28 under content v32), and 4 summary variants for each of combat/loot/trap/rest per biome (48 total), plus required lifecycle summaries. Variants describe the actual outcome; cosmetic RNG never alters rewards. Examples: Rogue Roomba, Paper Imp, Cable Serpent, Dust Daemon, Coffee Slime, Crumb Golem. Tone: mildly absurd office fantasy, warm, concise, no insults tied to personal identity.

| Tier | Monster HP | ATK | DEF | XP on victory | Gold on victory | Trap damage |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 14–30 | 6–10 | 1–3 | 8–12 | 3–5 | 5–12 |
| 2 | 40–65 | 14–19 | 4–7 | 20–28 | 8–12 | 12–24 |
| 3 | 80–120 | 22–32 | 8–12 | 35–50 | 14–20 | 20–36 |

These are template-authoring ranges, not independent random stats at runtime. Give each monster explicit HP/ATK/DEF so content is explainable and balance can be compared. Each monster also authors its own XP and gold reward ranges (proposed: nominal value ±20%, inside the tier range); every reward rolls inside them (D35).

### Travel

`changeBiome` checks ownership, unlock level, healthy simulation state, and an exploring/resting status. Choosing the current biome is a no-op. Dead, paused or already travelling heroes cannot start/restart travel. A sleeping hero cannot call `changeBiome`, but `resumeAdventures` may name a destination that departs on the wake tick (D29).

Set `targetBiomeId` and `arriveAtTick = current world tick + 1`. At that deadline, evaluation changes biome, clears target/ETA, sets exploring, and logs arrival. If an already allocated tick evaluates the hero before that deadline, it observes waiting travel and grants no encounter. Arrival also gives no encounter, XP, gold or passive healing. Explain arrival as the following logical world tick, not a guarantee of exactly one skipped encounter during a batch-boundary race. No cancellation/retargeting while travelling in MVP.

## Simulation order

One accepted logical tick yields at most one gameplay encounter per eligible hero. See [simulation](simulation.md) for run membership and service failure rules.

1. Handle suspended/deleting/quarantined records outside the pure core.
2. Paused: no gameplay; keep state and no routine per-tick log. Sleeping: if a wake is scheduled in the future, no encounter/heal/XP or routine log. If the wake is due, or none was scheduled and the bag already has a free slot with nothing held (D179), validate that and clear any wake deadline. A due wake whose bag is full or still holding a find is an invariant failure. With a pending destination (D29), set travelling with `arriveAtTick = tick + 1`, log the departure and stop (no encounter, as with any travel). Otherwise set exploring and continue normal sustain/encounter rules. One adventure on that tick; no catch-up of the ones slept through.
3. Dead: if tick has reached `reviveAtTick`, revive in Office Cubicles at 50% maximum HP, clear death/travel fields, log revival, and stop. Otherwise remain dead with no routine log. The hero stays in the Office until the player sends it back; the backend keeps the floor it was knocked out on (`knockedOutFrom`, not simulator state) until it sets off or lands elsewhere, and the Hero page shows a card with a one-tap trip back and a Stay here that clears it (D256).
4. Travelling: resolve arrival and stop, or remain travelling if not due.
5. Resting: heal `ceil(20% maximum HP)`; resume exploring if HP is at least 75%; log the healing; stop even when leaving rest.
6. Exploring: if HP is below the catalog's potion threshold (v1: 35%; v2: 50%, D71) and potion quantity > 0, drink **one** potion and heal `ceil(40% maximum HP)`. Under content v14 (D131, [spec](potions.md)) potions come in three strengths (minor 25%, healing 40%, major 60%), each its own stack row under the one pouch; the drink is the weakest potion that leaves HP at or above the potion threshold (no second drink next tick), else the strongest held, and it heals that strength's percentage. A potion find draws its strength by biome tier from the `reward` stream (Office mostly minors, Cafeteria mostly healing and majors); the merchant, decisions and the starter kit give healing potions.
7. If HP is still below the rest threshold (v1: 25%; v2: 35%), enter resting, apply the first resting heal, log, and stop. Potion consumption remains committed even when the hero must rest.
8. Roll one biome-weighted encounter and resolve it.
9. Apply death/safe-biome protection before level-up. A lethal encounter cannot be undone by a level-up heal. A dead hero still receives earned XP if the resolver already earned it.
10. Apply rewards, level-ups, clamps and lifetime counters. If a new gear find exceeded bag capacity, retain it and enter sleeping after those effects. Produce one concise combined summary/detail; prioritize retained-find/sleep explanation. Adapter credits earned XP to both rolling windows once.

Stances (D76, content v3): the hero's stance replaces the three sustain thresholds in steps 5 to 7. Cautious drinks below 65%, rests below 50%, leaves rest at 90% and earns 90% of victory XP; balanced is the catalog's 50/35/75 at 100%; bold drinks below 35%, rests below 20%, leaves rest at 60% and earns 115% of victory XP (scaled after the ordinary roll, floored, never below 1). Thresholds are ordered rest < potion < resume by the catalog validator so no stance can loop, and rest never exceeds the 50% revival HP. A hero with no stance, or any hero under a catalog without stances, uses the constants. Changing stance is a policy intent, allowed in every status, and takes effect at the next evaluation. Content v12 opens stances at level 3 and v15 at level 7 (D132); below that the hero plays balanced.

Potion pouch (D77, content v4): the potion cap is a per-hero ladder, Thermos 20 → Lunchbox 30 (level 6, 120 gold) → Cooler Bag 40 (level 10, 450) → Vending Cart 60 (level 14, 1,500). Milestones land before loot like bag milestones; a dedicated 8‰ draw per loot encounter, after the bag draw, can find the next pouch; purchases and finds run at most one rung ahead. A hero or catalog without a cap uses the constant 20. Under content v10 (D122) the three bigger pouches are shop tiers: no level milestone, no draw, bought in order at the same prices whenever the hero has the gold.

Wandering merchant (D78, content v4): 6 of 100 loot draws are a merchant visit instead of gear, a potion or gold. The visit opens one to three offers (a potion bundle of one to three at 12 gold × biome tier each, the next pouch and the next bag at ladder prices when the hero may take them early; under v10, D122, at 25% off the Bag page price) for four ticks, stored on the hero and sold once each through `inventory.buyOffer`. Nothing is bought automatically; an expired visit is cleared on the hero's next evaluation in any status, with no event.

Effects (D80, content v6): a hero carries up to three temporary effects, each a catalog rule with a duration and typed modifiers. A trap hit leaves it Bruised (−15% defense, 4 ticks), an elite win makes it Fired up (+10% attack, 8 ticks), the cake choice makes it Well fed (+10% XP, 8 ticks). Expired effects drop at the start of any evaluation, a knockout clears all of them, and any rest cleanses banes and keeps boons. Affix and effect modifiers are summed once per tick: attack and defense before combat, XP and gold on the rolled reward, trap damage on the roll, a heal after each victory, gold-loss points on retreat and knockout.

Narrative choices (D79, content v5): 4 of 100 loot draws offer one of six office situations with two options, logged as the tick's story and kept on the hero for 96 ticks (one pending at a time; another draw falls through to gold). Answering in the companion applies the option's authored effect (gold, a share of maximum HP or potions, never XP) at once; letting it expire applies the default option as the whole event of the next exploring or resting tick. The same pure resolver serves both, clamped to what the hero has, so neither path can award twice and no choice ever needs intervention.

Desk raids (D110, content v7, live since 22:15 UTC on 2026-10-08, [design](raids.md), [evidence](evidence/raids.md)): one draw from a new `raid` stream on each exploring tick, between sustain and the encounter roll, can turn the tick into a raid on any other active hero; nobody can opt out. The raider's stance sets the launch chance (bold most often, cautious least); one roll at 50 plus the raider's stance edge minus the target's (cautious +10, balanced 0, bold −5) decides it, so level, gear and effects never count; the loser loses 5% of gold and 30% of maximum HP, the winner gains that gold and loses 10% of maximum HP, and lethal damage resolves like any lethal encounter. The target applies the raid once, as the whole event of its next exploring or resting evaluation. Catalogs without raid rules take no draw.

Meetings (D141, content v20, [design](meetings.md), [evidence](evidence/meetings.md)): on an exploring tick that no raid took, one draw from a new `meeting` stream (5‰) can turn the tick into a meeting with another hero on the same floor, from level 2 and the same for every stance and class. A fourth draw picks one of six kinds; both heroes get its boon (+10% attack, XP, defense or gold, or traps hurting 30% less) for 8 adventures from their own application, and nothing else changes. The partner applies it once, as the whole event of its next exploring or resting evaluation after any incoming raid. Catalogs without meeting rules take no draw.

Lost property (D145, content v21, [design](lost-property.md), [evidence](evidence/lost-property.md)): a new `graveyard` stream draws three numbers on every evaluation (which equipped item drops, whether to look, where to look). A knockout outside the Office reports a spare of one equipped item (template, kind, rarity, affix; never stats or workbench state) on that floor; the adapter keeps at most one row per hero, replacing a lying one, and drops nothing while a found notice waits. On an exploring tick whose look hit (100‰), the adapter offers the first lying spare on the hero's floor that another account dropped; the core uses it only if the tick's loot draw is an ordinary gear find (never a combat drop, a Christmas gift or a career guarantee), after every fresh-item draw has been taken, rebuilding the item from the template's tier and the spare's rarity, with the affix when the catalog knows it for that rarity. The finder's `lostPropertyFound` counter grows and the item carries the owner's name. The owner hears who found it as the whole event of its next exploring or resting evaluation, after any incoming raid or meeting, and the row is deleted.

Desk drawer (D111, content v8 to v10, live from 2026-10-09 to 2026-10-12, [spec](desk-drawer.md), [evidence](evidence/desk-drawer.md)): a six-slot overflow that caught gear finds once the bag was full, so the hero only slept when both were full. Removed in D123 (content v11, live since 10:37 UTC on 2026-10-12, [evidence](evidence/no-drawer.md)): in apply step 10 a gear find that would overflow the bag is held and the hero sleeps, the rule from before v8. The drawer drew no randomness, so its removal changes no other outcome.

To-do list (D112, content v9, live since 2026-10-09, [spec](quests.md), [evidence](evidence/quests.md)): after the tick's own story, every hero's three tasks move by what the tick did (named monster wins, any wins, exploring ticks in a named biome, gear finds, encounter gold, dodged traps, elite wins). A task that reaches its target pays its gold (5, 16 or 30 by biome tier, never XP) and counts in `tasksCompleted`, logged as a `todo` line after the story. At the first evaluation at or after the hero's local 07:00, at least 20 hours after the last stand-up, finished slots and any task unfinished for two waking refills get new tasks from the `quest` stream, logged as a stand-up line. Two of three tasks are finishable where the hero stands. The `quest` stream is drawn only under v9, so v8 replays unchanged.

Career ladder and unlocks (D128, content v12, [spec](objectives.md), [evidence](evidence/career.md)): after the to-do lines, the ladder writes an `Unlocked:` line for each feature whose level the tick crossed (to-do list 2, stances 3, decisions 5, merchant 6, raids 7; stances 7 from content v15, D132) and checks the hero's current rung, one of nineteen predicates over counters, level, bag and pouch; a rung that holds sets its gold aside (10 to 100, never XP) for the companion's Claim button (D130), logs `Goal reached: … Next: …` and moves the pointer one rung on, so one rung pays per tick and every rung is reached in order. A hero without a place joins at the first rung it had not satisfied when the tick began, silently. A rung a later catalog marks `retired` (content v15: "Pick a stance") is walked past without pay or a line, wherever the pointer meets it. Below an unlock the hero takes no `quest` draw, plays balanced, turns a merchant or decision draw into gold and takes no raid draw, and the pool never picks it. Five rungs carry a guarantee: once the hero has explored the bound since the rung was armed (first fight 4, first gear find 12, first decision 48 and repeating, merchant 48, elite 96 outside the Office) the rolled encounter kind is replaced after every draw is taken, once per rung, and not at all when the event has already come by itself.

Manual potions are allowed when exploring, resting or travelling (D118) and below full HP. A potion can help a resting hero resume when its HP reaches 75%; a travelling hero stays travelling and arrives with the healed HP. Manual use cannot revive or heal while paused/sleeping. Repeated calls consume finite items and never advance encounters.

## Encounters

### Combat

Select one monster uniformly from the biome's versioned monster list. Resolve at most 6 abstract rounds within one tick:

1. Hero strikes first. Damage = `max(1, floor((attack - defense/2) * variance))`, variance uniformly selected from integer percentages 80–120 inclusive.
2. If the monster is defeated, stop and grant rolled XP/gold from the monster's ranges (multiplied for an elite, below) plus a proposed 3% gear-drop roll.
3. Otherwise the monster strikes using the same damage rule. If hero HP is 0, stop and resolve death/protection.
4. After round 6, if both remain alive, the hero retreats. Lose `floor(5% current gold)`, grant no victory XP/loot, retain HP damage, and log retreat. Monster HP does not persist.

There is no persistent fighting status in MVP. Retry inputs and random draws must reproduce the same rounds. Add event-specific RNG streams so adding a cosmetic log variant cannot alter combat rolls.

### Loot

Proposed loot weights: 15% one gear, 20% one potion, 65% gold (template-authored range, initially the biome tier's combat-gold range). Combat drops generate gear directly. If the potion stack is full after sustain, the potion branch yields its documented gold outcome before generating an item. No excess potion is created or auto-sold. These weights replace the old 20%-potion/otherwise-gear sketch and target about five gear/day; measure before final tuning.

Gear rarity: common 70%, uncommon 25%, rare 4%, epic 1% (D66, D81; epic +7 stat and ×8 sale value). Choose weapon/armor evenly, then a template belonging to the biome's tier. Rare and epic gear roll one affix (D81, content v6): Vampiric, Lucky, Sturdy or Thrifty, a typed modifier applied at one place in the rules. No level-scaled random stat bonuses.

| Tier | Weapon base ATK | Armor base DEF | Required level | Base sale value |
| --- | ---: | ---: | ---: | ---: |
| 1 | 3 | 2 | 1 | 5 |
| 2 | 7 | 5 | 4 | 12 |
| 3 | 12 | 9 | 8 | 24 |

Uncommon adds +2 to the slot's stat and doubles sale value. Rare adds +4 and quadruples sale value. Each template also carries a small stat offset so same-tier items differ: the starter Letter Opener and Cardigan keep the tier stat and their tier-1 partners (Ruler Blade, Lanyard Mail) add 1; tier-2 and tier-3 pairs sit one point either side of the tier stat (for example Cable Cutter 6 ATK, Keyboard Mace 8 ATK), keeping the tier average. Equipped starter gear counts toward inventory capacity.

Initial bag capacity: 30 gear including equipment, plus one bounded potion stack and at most one held gear outside the bag. A new gear find at capacity is retained with its original stats in the held slot; finish earned effects, then sleep. No automatic sale/disposal, hidden queue or expiry. At 24/30 show a quiet warning. Inventory sleep stops encounters/XP until the bag has a free slot and nothing is held; that resumes on its own (D179). See [inventory](inventory.md).

No automatic equipping. New items remain in the bag until the user chooses. Equipping swaps the old item back to the bag without increasing document count.

### Trap

25% chance to avoid the trap; otherwise apply uniformly selected integer damage in the biome's range. No ongoing effect and no gold loss. Check lethal damage normally.

### Rest encounter

Heal `ceil(25% maximum HP)`, clamp to maximum, remain exploring. At full HP log a quiet rest with zero delta. No MP or lore reward in MVP.

### Luck and lucky moments

Confirmed D35; rates and multipliers are tuning proposals. Each tick already has chance (encounter kind, monster, damage variance, win/retreat), but across 96 ticks a day it averages out: indicatively ±15% daily XP and about ±6% over seven days. Two additions give luck a visible role without changing the calm, passive loop:

- **Reward rolls.** Every combat XP/gold reward and loot gold outcome draws a uniform integer inside its template range from the `reward` stream. No fixed-value rewards.
- **Elite foe.** After monster selection, 3% of combats meet an elite version (`encounter` stream): monster HP ×1.5 (floored), same ATK/DEF. On victory, the rolled XP ×4 and gold ×3; gear-drop chance unchanged. Retreat, death and Office rescue rules apply normally, so elites carry some extra risk.
- **Jackpot.** 1% of gold loot outcomes, including the full-potion gold fallback, multiply that gold ×10 (`reward` stream).

Luck never creates gear or potions (bag cadence and potion supply stay as tuned), never comes with streaks, notifications or attention text, and is never purchasable. Lucky outcomes get their own summary variants, e.g. "An elite Crumb Golem fell! +164 XP". The harness reports how luck changes 24-hour/seven-day score spread and retained gold, and tunes base gold (D30) so jackpots fit.

## Death and safe-biome protection

Outside Office Cubicles, lethal damage sets HP to 0 and status dead, loses `floor(10% current gold)`, increments deaths, and sets `reviveAtTick = deathTick + 8`. Equipment, potions and XP remain. No item drop; under content v21 (D145) the knockout also leaves a named spare copy of one equipped item on that floor, which costs the hero nothing (see Lost property below). Revival at tick T+8 occurs without an encounter and sets biome to Office Cubicles and HP to `ceil(50% maximum HP)`.

Eight ticks are normally two hours. An outage or paused world delays this in wall time; display the countdown in game ticks and describe the wall-time estimate as approximate.

Office Cubicles cannot kill the hero: when damage would be lethal, set HP to 1, enter resting, grant no death penalty, increment a rescue counter, and log the narrow escape. The next tick heals under the normal resting rule. Do not immediately grant another combat reward following rescue.

Pause/resume (confirmed MVP controls): only exploring/resting can pause. Save the prior status and restore it on resume. There is no catch-up. Dead/travelling/sleeping cannot be paused, so a user cannot distort revival/travel timers by pausing them.

Quiet owners (D229): once a day the backend pauses, with the same mechanics and a `pausedReason` of `dormant`, every exploring or resting hero whose owner has shown no sign of life for 14 days: no installation of the owner's has served a screen (`lastScreenServedAt`, written at most hourly) and the companion has not been opened (`companionVisitBaseline.at`) in that time. When every installation is uninstalled, or none remains, the wait is 7 days from the last screen served. The device's status line reads "Had a lie-down. Adventures resume soon" instead of "Paused by you", the log says why, and the pause ends by itself on the next screen request or companion visit (or on Resume), with no catch-up. A hero the player paused carries no reason and is never woken by a screen. Dead, travelling and sleeping heroes resolve first, as they do for the player's own pause; a quarantined hero is a service matter. Idle Angler's anglers follow the same rule on the same telemetry, their own last command standing in for the companion visit. This amends the earlier rule that device or website inactivity never initiates a pause.

## Inventory return and gold

`sleeping` is a sixth gameplay state, not HP rest or service pause. Allow bag equip/unequip/sell during sleep, reject held-item equip/sell until claimed, and reject potion, `changeBiome` and voluntary pause in sleep. Bag gear may also be sold in bulk (`inventory.sellMany`, D29). `claimHeld` requires one free bag slot and preserves the same item. Once nothing is held and at least one slot is free, the bag action that got there sets `wakeAtTick = world.currentTick + 1` in the current area (D179). `resumeAdventures` still does that, and may name an unlocked destination in `targetBiomeId`. No catch-up. A later action that fills the bag or holds a find clears a wake that is not due yet. A hero already ready, with no wake written, wakes on the next tick. A full bag without a new find keeps exploring. Hardware/website inactivity never initiates sleep; a quiet owner's hero is paused, not put to sleep (D229, above).

Gold is secondary. Its first use is buying the next bag (D61, [inventory](inventory.md)): fixed prices, and since content v10 (D122) the only way to a bigger bag or pouch above the Tote Bag, bought in order at any level. Other gold sinks wait for later merchant design; do not promise a date/buying power or reset accumulated gold for inflation. Manual authorized bag sales remain available.

## Content contracts

Versioned content catalogs define biomes, monsters, items, constants and summary variants. Stable string IDs never change meaning. Item documents copy generated stats/sale value/required level so balance edits do not silently change an owned item. Retirement of a template must not make existing gear unreadable or unequippable.

Tick summaries have a 90-code-point backend limit, with render-time clamping for actual pixel width. User names have separate stricter limits. Structured detail uses a validated versioned union, not arbitrary unbounded blobs. Net deltas reflect all effects in that tick, including potion healing, gold loss and level-up HP gains.

## Balance questions to measure

- First level-up target: within the first day of activation (D24).
- Unlock Server Room target: around days 2–4; Cafeteria target: around days 8–14 (D24). Report three-day and seven-day management cohorts separately; see [build refinements](build-readiness.md).
- Office death rate must be exactly zero; harder-zone deaths should be occasional and explainable.
- Initial Server Room death target hypothesis: 2–5% of hero-days with eligible gear and passive policy. Separately report undergeared and newly unlocked cohorts.
- Rest/travel/death downtime must not dominate the story. Report fraction of ticks in each state.
- Luck (D35): report p10/p90 24-hour and seven-day score spread with and without lucky moments, elite deaths and jackpot share of gold.
- Late game (D30): best-in-slot gear around days 35–45 for the three-day cohort; report the day each cohort stops finding upgrades and retained gold at days 30/90.
- Compare unattended/occasional/immediate-upgrade policies, safe farming versus appropriate exploration, potion full-stack fallback, useful upgrades, three-to-seven-day bag/sleep percentiles, both recent views, 30/90-day level curves and retained gold growth.

These targets may conflict with the starting numbers. The balance harness decides; record tuned values and observed confidence intervals before calling the game balanced.

The tables above are the planning baseline. The release catalog v1 (`packages/desk-crawler/src/content/v1.ts`, D63) carries the harness-tuned numbers: lower monster XP/gold and loot gold, rare gear 4% and uncommon 26% (D66, after the per-item stat split; previously 2%/28%), plus the D61 bag ladder. Results and remaining tuning are in [balance evidence](evidence/balance.md) and [bag ladder evidence](evidence/bag-ladder.md).

## Device narrative acceptance

Each summary is self-contained; players may miss hours. Put consequences before expendable flavor when clamping. Clearly state retained-find sleep, recovery, arrival and level gains; secondary effects remain in detail. No random text selection during render.

Finalize the name allowlist from selected-font glyph evidence, including UI/catalog punctuation. Normalize NFC and enforce the stated code-point budgets server-side. Metadata labels use fallback for unsupported characters. See [experience](trmnl-experience.md).
