# Release roadmap

Updated 2026-10-13 (D64, D70, D101, D109, D110, D136, D139, D141, D143, D144). Work is planned as named releases rather than calendar months. Every passing change may still ship continuously; a release groups a coherent block of work, its release note and its gate. The earlier "Month 1–6" themes map onto the versions below and keep their feature boundaries and gates; nothing from them was dropped.

Version meaning:

- **Patch (v1.0.x)**: fixes, layout polish, help/listing copy, balance passes under a new content/simulation version. No new player-facing system, no schema change beyond additive fields.
- **Minor (v1.x)**: a new optional system on the existing hero (stances, merchant, salvage, meetings). Additive schema and content, old payloads and templates keep their meaning.
- **Major (v2, v3)**: a change to progression ceilings or the hero lifecycle (bigger bags past 20, elite fights, prestige, seasons). Needs its own design amendment, migration plan and progress-preservation proof before it starts.

Release order is a commitment; the dates are not. A release ends when its gate passes. Work never pauses for a gate or a review (D70): while one release waits on an external check, the next one is designed, built and, when it preserves progress and payload meaning, deployed.

## Where we are (2026-10-13)

- **v1.0** is deployed and submitted: plugin 564 went to TRMNL review on 2026-10-07 and the review email is sent. Marketplace approval is the one open gate.
- **v1.0.x** live polish continues while review runs: device templates are at v50, and companion and layout polish ships through main.
- **v1.1 Decisions** shipped in full on 2026-10-07, with help and analytics coverage added on 2026-10-08 (D101). Production now runs content v12 (D128; the bag as the only container since v11, D123, after gold-only bag and pouch ladders, D122, and the to-do list, D112) and achievement catalog version 4. Two of the three stretch items are live: daily quests, and push alerts (D114), built and switched on on 2026-10-09, when production got its VAPID keys. Lost-and-found shipped as the desk drawer (D111) and was removed on 2026-10-12 (D123).
- **Career ladder (D128, P35, 2026-10-12):** one current goal per hero, features unlocked by level and once-per-rung guarantees for the opening, built as content v12 ([spec](objectives.md), [evidence](evidence/career.md)). It is the progression spine between the daily to-do list and the lifetime achievements; v2.0 appends rungs for salvage, upgrades and bigger bags under their own content version.
- **Next task:** watch the ladder on production (v12 live since run 804 on 2026-10-12); watch the first real alerts (D114) and the to-do list (D112) on production.
- **Next task:** watch the first salvages and workbench jobs on production (D129, switched on 2026-10-12 at 16:27 UTC; run 807 clean); then the items below.
- **Potion strengths (D131, 2026-10-12):** built as content v14 ([spec](potions.md), [evidence](evidence/potions.md)) and switched on in production at about 17:52 UTC the same day (run 813 clean). Barry's order for what follows, chosen with the review still open and no public players: content early players see first. Then the Archive and the Parking Garage (D133, 2026-10-12) as content v16 ([spec](biomes.md), [evidence](evidence/biomes.md)) with field notes for all five floors and twenty monsters, live in production since 19:10 UTC the same day (run 818 clean). Bigger bags wait until heroes sit at +3 in both slots.
- **v1.2 Other people** is complete as of 2026-10-13. Every core row is live: desk raids (D110, content v7), public hero pages (D109, public by default since D144), the hero roster and the Rogue (D136, v18), world events as an office calendar (D139, v19 and scene version 5), meetings (D141, v20) and following (D143; its rival and rival raids were removed in D205 on 2026-10-20, so raids pick from everyone by chance). Two items stay open without blocking the release: a third class waits for live data on the Rogue, and graveyard items are built as lost property (D145, content v21), live since run 902.
- **Next release:** the rest of v2.0 Depth. Salvage, the workbench (D129, v13), potion strengths (D131, v14) and the Archive and Parking Garage (D133, v16) were pulled ahead of v1.2 on 2026-10-12 and are live. Bigger bags are live as content v22 (D146, 2026-10-13, run 908 clean), ahead of the +3 wait at Barry's call. Persistent elite encounters are live as dug-in elites (D163, content v24, [spec](elites.md)) since run 984 on 2026-10-14, which completes the core batch. Still open: legendary gear, lore and hardcore as separate slices, Rooftop, Sub-Basement and dungeons as capacity permits, and the release gate's measurements (retention by account age and level, and a fresh pacing run against the best-in-slot assumption).

## Idle Angler, the second game (D115)

Built 2026-10-09 in slices S0 to S6 ([spec](idle-angler.md)): a passive fishing game on the shared engine, hidden (admin-only) in production while it waits for its own listing. Its world ticks five minutes into each quarter-hour beside Desk Crawler's. Next: Barry's S7 checklist (plugin, client ID, a private install on his TRMNL), then the marketplace listing after Desk Crawler's approval. Later Idle Angler releases add waters and species under new content versions; cosmetic nods between games are allowed after the MVP.

## Paper Lives, the third game (D159)

Retired 2026-12-31 (D272), never launched.

Approved 2026-10-14 as D159 ([spec](paper-lives.md)), proposed 2026-10-13 as P43 and widened the same day for a large MVP: a text-first life simulator on the shared engine, one year of a life every few hours, one decision a year in the companion, traits, pets, family, a house and a will, finite lives that become album pages on a family tree with public life pages, two record boards and weekly photos. Built in slices L1 to L6 like Idle Angler, hidden in production until its own listing; L7 (plugin and listing) is Barry's. Its world ticks ten minutes into each quarter-hour. The content (about 360 events and 90 decisions) is the long pole; L1 (content v1, the pure core and the harness) was built on 2026-10-14 with every gate passing, and L2 (backend), L3 (device art and templates), L4 (companion pages), L5 (album, boards, achievements) and L6 (alerts, photos, analytics) followed the same day. L7 followed: the connect pages, icon, listing image and the private plugin (569) are done; the game stays hidden until Barry installs it, switches its status and submits it. The spec defines the versions after the MVP: v1.1 pen pals (followed players' characters in each other's stories), v1.2 the calendar, v1.3 eras, v1.4 challenges and a weekly shared life, v2.0 dynasty (estate, family business, a persistent town, any descendant).

## Pixel Wars, the fifth game (D214)

Retired 2026-12-31 (D272), never launched.

Proposed 2026-10-24 ([spec](pixel-wars.md)) after Barry asked for a community king-of-the-hill game with a pile-on mechanic, distinct from the other four: a shared one-bit map on which every player's desk is a cell, four factions drawn as patterns, ink by the hour spent on orders that resolve at the quarter-hour tick, ink that fades fastest for the largest faction, a desk that can fall and is cheap to take back, a night shield, weekly seasons that end as a keepsake print, and invite links that place a friend's desk beside yours. No shop, no gold, no sprites. Barry confirmed the name and moved private office maps to v1.1 on 2026-10-25. Would be built in slices W0 to W5 hidden like the others, W6 (plugin and listing) Barry's, ticking at three past each quarter. Its listing waits behind Idle Angler's and Little Plot's unless Barry pulls the social launch forward. Approved as D214 on 2026-10-25; W0 to W5 built hidden the same day ([device evidence](evidence/pixel-wars-device.md), [balance](evidence/pixel-wars-balance.json)). Next: W6 (Barry's plugin and listing), then the eight languages and the companion fixtures.

## v1.0 — Submission (submitted 2026-10-07, awaiting marketplace approval)

Goal (unchanged from Month 1): a TRMNL user installs the public plugin, prepares a Warrior in the web companion, activates it on authenticated Save, and passive adventures plus a coherent rank keep updating independently of device connectivity.

State: built, verified and deployed to production; submitted for review on 2026-10-07. See [status](status.md) and the [release checklist](evidence/release.md).

Late v1.0 scope, all deployed before submission:

| Item | Decision | Why it belongs in v1.0 |
| --- | --- | --- |
| One release catalog `v1` and the pre-launch game reset | D63 | Drops pre-launch compatibility while there are no public players (D41). Not possible after launch |
| 6 → 20 bag ladder | D61 | Changes the first-day loop and the inventory cadence promised in help; must be in the reviewed build |
| Portrait arrangement for every device view | D62 | Reviewers may install in portrait |
| Template v29 QR coverage and compact OG/X spacing | D58 | Layout polish for the reviewed build |
| Platformer HUD companion | D60 | The reviewed companion |
| Achievements | D65/O14 | Deployed 2026-10-06 at Barry's request as an additive system: optional counters with a one-off backfill, new tables, companion section and device celebration. No payload meaning changed |

Done: the reset-first deployment ([runbook](release/pre-launch-reset.md)), the install recording, the review package, Submit for Review and the review email, sent by Barry (2026-10-07). Also done on 2026-10-07 under v1.0.x: template v33 (D74: XP ticks, attack and defense, shorter header, marked leaderboard row) and the stand-up and retro recap periods (D75). Barry sent the review email himself. Each further external action needs its own authorization.

**After submission (D70).** There is no scope freeze. The D63 reset is the last moment stored meaning changes without a migration; from that deployment on, every change ships under the post-launch preservation rule (progress preserved, old payload fields and templates keep their meaning, balance under a new content version). Review may take a while, so v1.1 work starts immediately and additive systems deploy as they pass their checks. The one courtesy to reviewers: keep the submitted listing, recording and help accurate, and refresh the review package when a deployed change alters what they see.

Content floor (unchanged): 3 biomes, 12 authored monsters, gear across 3 tiers / 2 slots / 3 rarities, 48 encounter variants plus lifecycle and lucky-moment summaries, two Warrior sprite states, D24 pacing, bounded return recap, D54 device recap, D46 keepsakes.

Gate: [product acceptance](product.md), [quality checks](quality.md), recorded deployment/cost evidence and TRMNL marketplace approval. Persistent play stays gated to verified installations until approval.

## v1.0.x — Live polish (in progress)

Runs from submission through the first weeks of public play. Patch releases only. Templates v33 to v47 (D74 to D108) and the companion polish shipped under it. Rendered previews are the layout check (2026-10-08), so device renders are not a gate.

- Live monitoring and protected capture: the [hourly capture workflow](../.github/workflows/protected-checkpoint.yml) and its watchdog are checked in and scheduled (2026-10-07); live since 2026-10-07 14:23 UTC after Barry added the environment secrets ([runbook](release/recovery-runbook.md)). The real-provider deletion/expiry/reinstall rehearsal was done by Barry on 2026-10-07 and worked. O11 is closed: Creator Fund payouts exceed operating costs (Barry, 2026-10-07).
- Measured balance passes under a new content version. First one prepared 2026-10-07: content v2 (D71) raises the auto-potion threshold to 50% and the rest threshold to 35% so a level-8 hero stops walking into the Cafeteria one hit from a knockout; late upgrade saturation is accepted until v1.1 affixes and v2.0 upgrades. D61 numbers are measurement starting points: watch three-day/seven-day sleep share and the level-8 date for weekly managers (harness: day 17).
- Physical check that was waived: the keepsake claim path.
- Listing, help and companion copy from reviewer and first-player feedback. Done 2026-10-07: potion heal amount on the help and Bag pages. Also done: the tick detail records `potionHealing` and the change row shows `+N HP from potion`, so an automatic drink is no longer hidden inside net HP (additive optional field, same simulation version; older logs simply omit it).
- Colour (BWRY) device templates are a candidate here only if they are a pure template change; previews already exist (D62). Anything that changes payload meaning waits.
- Watch retention by hero level. **Reorder trigger:** if heroes that reached best-in-slot or level 12 drop off faster than younger heroes, pull v2.0 Depth ahead of v1.2 Other people. Decide this once from live data, not from the harness.

Gate: no production reset, every player's progress preserved across each deploy, old templates keep valid payload meanings.

## v1.1 — Decisions (was Month 2; shipped 2026-10-07)

Goal: optional meaningful choices without a daily obligation.

State: every core item is live (content v3 to v6, achievement catalog version 2, template v34 notice line), the help page explains each system and the companion reports the choice events (D101). The gate holds: expiry and defaults resolve without a hand, choose and default cannot both award (D79 tests), and the notice yields to any attention line. What stays open is measurement: whether the choices raise companion engagement is read from live analytics, not assumed. The stretch rows below are built (D111, D112, D114).

Core batch: stances, configurable rest/potion thresholds, a small set of event choices with an automatic default, a wandering merchant, prioritized device attention text. Continue gear/balance improvements.

| Feature | Dependencies and boundaries |
| --- | --- |
| Stances/policies | Shipped 2026-10-07 (D76): content v3 stances replace the sustain thresholds; the companion offers three presets. Versioned resolver modifiers; validate thresholds and avoid infinite rest/potion loops |
| Narrative choices | Shipped 2026-10-07 (D79): six authored events, one pending on the hero (no separate table), 96-tick expiry resolved by the simulator's default, receipted `heroes.choose`. Pending-choice table, expiry/default resolution, transactionally idempotent selection; passive players continue |
| Merchant | Shipped 2026-10-07 (D78): six of a hundred loot draws, up to three offers, four-tick expiry, receipted purchases, a device notice line and no push. Bounded offers/price validation, four-tick expiry, purchase receipts; no push spam. Prices sit beside the D61 bag prices (40/150/600/2,000), the first gold sink |
| Potion pouch (P29) | Shipped 2026-10-07 (D77): Thermos 20 → Lunchbox 30 → Cooler Bag 40 → Vending Cart 60 by milestone, find, purchase or the merchant. The potion stack cap becomes a content ladder (one additive tier field on the hero, cap from content like `bagCapacity`); milestones, a rare find and a `buyBag`-shaped purchase advance it. Potions stay outside the bag and the 32-row read. Second gold sink; tune with the merchant and the configurable potion threshold |
| Effects | Shipped 2026-10-07 (D80): three catalog effects with typed modifiers and durations, at most three per hero, knockout clears all, rest cleanses banes. Typed duration/modifier rules; death ordering and rest cleansing explicitly designed |
| Affixes/Epic | Shipped 2026-10-07 (D81): epic at 1%, four affixes rolled on rare and epic gear under v6 only, older gear untouched, Bag page explains them. Versioned generation and owned-item compatibility; extend inventory UI |
| Achievements (D65) | Shipped early, in v1.0 (2026-10-06). v1.1 families shipped 2026-10-07 as catalog version 2 (D82): purchases, merchants met, stance changes, decisions made, epic finds. See [achievements](achievements.md) |
| Daily quests | Live 2026-10-09 as the office to-do list (D112, content v9, [quests](quests.md), [evidence](evidence/quests.md)): three place-aware tasks paying gold only, built in five slices with device template v50 and achievement catalog version 4 |
| Lost-and-found | Shipped 2026-10-09 as the six-slot desk drawer (D111, [desk drawer](desk-drawer.md), content v8) and removed 2026-10-12 (D123, content v11): Barry judged it an unnecessary complication, and the bag is the only container again. The held-find/inventory-sleep system stays single; never reintroduce silent disposal |
| Web push/email alerts | Built 2026-10-09 (D114, [alerts](alerts.md)): two opt-in web push kinds, hero asleep and an affordable merchant bag or pouch, with quiet hours, a 2-a-day cap and no email (Barry, 2026-10-09). Live since production got its VAPID keys on 2026-10-09 |

Achievements are additive and independent of the choice systems, so they can ship first within v1.1. Prefer choices/merchant/stances as one coherent release and schedule quest/push scope separately. Salvage is not in this release: materials without a sink would be a hollow feature, so it ships with gear upgrades in v2.0.

Gate: no manual intervention required to resolve expiry; choose/default cannot both award; attention remains one unobtrusive message; more app engagement is a hypothesis, not a login target. The help page covers every v1.1 system (2026-10-08), and the companion reports `stance changed`, `decision made`, `merchant purchase`, `pouch bought` and `bag bought` to consenting analytics so the hypothesis can be measured ([analytics](analytics.md)).

## v1.2 — Other people exist (was Month 3; complete 2026-10-13)

Goal: charming asynchronous social evidence.

Core batch: player meetings, friends/rivals, world-event banner, shareable public hero profile. Enhance all four existing layouts. New classes are a separately sized feature within this theme, not presumed trivial.

| Feature | Dependencies and limits |
| --- | --- |
| Desk raids | Live 2026-10-08 (D110, [design](raids.md)): passive chance-driven raids between any two active heroes, no opt-out, launch odds and win odds set by stance alone (level and gear never count), gold moved from loser to winner, both sides lose HP (loser more) and a raid can kill. Raider applies in its tick, target applies a ledger row once at its next evaluation. Slices R1 rules and harness → R2 backend → R3 companion and R4 device → R5 achievements and profile; All five slices shipped on 2026-10-08 ([evidence](evidence/raids.md)) and production switched to content v7 at 22:15 UTC that day. The first meeting kind |
| Meetings | Approved 2026-10-13 as D141 ([design](meetings.md), [evidence](evidence/meetings.md)): a friendly meeting with another hero on the same floor, the same small boon for both, and the other hero drawn in the scene. All five slices built the same day as content v20 and achievement catalog version 10, live since run 891 (13:30 UTC). Complete. Original row: friendly meetings select from a completed immutable biome cohort and reuse the raid ledger shape (canonical pair/tick key prevents duplicate rewards/logs); no trading initially |
| Friends/rivals | Built 2026-10-13 as D143 ([design](friends.md)): one-way, silent follows of public hero pages (up to 20), a Follow button on hero pages and a Following card on Rankings. Companion only; no follower lists, so nothing new to moderate. The rival (one followed player raided more and told who named them) was removed in D205 on 2026-10-20: the one-way mechanic confused players, and raids are random again. Original row: public-profile privacy and moderation; no friend requirement to progress |
| World events | Approved 2026-10-13 as an office calendar (D139, [design](world-events.md)): eighteen fixed holiday occasions on the player's local dates instead of admin-run events, drawn into the scene, each with a story line and at most one small effect, and Friday the 13th raids as mishaps for both sides. Halloween ships first, before 31 October. W1 (rules, effects, lines, gift, mishaps) built 2026-10-13 as content v19 and live since run 880; the scene dressing for all eighteen occasions (W2, W4) built the same day as scene version 5, and the companion calendar, help section and achievement catalog version 9 (W3, W5) the same day. Complete. Occasion rules are versioned catalog rows resolved per evaluation from the stored offset; rollback is a content switch |
| Profiles | Done 2026-10-09 (D109): a page per hero, opt-in until D144 made it public by default with a Hide switch (2026-10-13), at `/desk-crawler/heroes/<public name>` (live 2026-10-08) with a public-safe projection and the same not-found for private and missing names; page loads limited to 60 a minute per IP (Workers rate-limiting binding); the raid record as counts (D110); a social card per hero, Share and Copy link in Settings and leaderboard links to public pages (2026-10-09). Public-safe projection, alias controls, rate limits; no equipment/private-log leakage |
| Additional classes | Started 2026-10-13 (D136, [design](classes.md)): a roster of one hero per class, one current at a time, and the Rogue as the second class from Warrior level 6 (content v18). Done for v1.2 with the Rogue, live since run 867. Further classes follow live data on the Rogue; MP/spells only if their economy/state design is ready |
| Graveyard items | Built 2026-10-13 as lost property (D145, [spec](lost-property.md), [evidence](evidence/lost-property.md)) as content v21, live since run 902 (2026-10-13); not part of the v1.2 gate: a knockout drops a named spare copy of one equipped item, another player's hero finds it in place of a gear find and the owner is told. A copy, not a transfer, so neither the ownership nor the death rules change. Public hero pages show the spares a hero holds |

Gate: meeting side effects commit at most once for both parties; social data does not add unbounded per-hero simulation reads; public-profile exposure is intentional. Measure follow adoption without imposing it as a launch blocker.

## v2.0 — Depth (was Month 4; core batch live 2026-10-14)

Goal: sustained progression for older heroes. Major because it raises ceilings.

Core batch: Archive and Parking Garage (built 2026-10-12 as content v16, D133), persistent elite encounters with explicit intervention/retreat rules, salvage (P26) with owned-gear upgrades (P27), and bigger bags. Rooftop/Sub-Basement/dungeons follow as capacity permits.

Persistent fight design must define saved monster state, damage/reward idempotency, abandonment, pause/travel restrictions, policy ordering, max fight duration, defeat/revival and inventory concurrency. Dungeons require keys/reward tables and bounded run histories.

| Slice | Shape |
| --- | --- |
| Salvage (P26) | Built and switched on in production 2026-10-12 as content v13 (D129, [spec](salvage.md), [evidence](evidence/workbench.md)). Third choice beside Sell: materials as stack rows outside the bag (new `itemKind`, like potions), explicit, never automatic, same bounds and receipt shape as `sellMany`. Settle O13 (one material per rarity) first. Ships in the same release as upgrades so materials have a use from day one |
| Gear upgrades (P27) | Built 2026-10-12 as content v13 (D129, [spec](salvage.md)), with +1 to +3 reinforcement as the sink for best-in-slot heroes. Spend salvage materials plus gold to raise an owned item one tier within its slot (later, reroll an affix). Replaces the item's copied stats in place under a new catalog version and a receipt; retained logs and ranks untouched. No recipe tree. Keeps finds useful after best-in-slot |
| Potion strengths (P30) | Built and switched on in production 2026-10-12 as content v14 (D131, [spec](potions.md), [evidence](evidence/potions.md)), pulled ahead of new biomes and bigger bags because potions drop from level 1 and materials needed a second sink. Minor (25%) / healing (40%) / major (60%) as separate `kind: potion` rows under one pouch, biome-tier drop weights, weakest-that-clears-the-rest-line automatic use and explicit manual choice. Combine turns three minors plus one Scrap into a major |
| The Archive and the Parking Garage | Built 2026-10-12 as content v16 (D133, [spec](biomes.md), [evidence](evidence/biomes.md)); live in production since 19:10 UTC the same day (run 818 clean). Two floors at levels 12 and 16, difficulty tiers 4 and 5 (monsters, to-do pay, potion drops, merchant and decision gold) that drop tier-3 gear through a new `gearTier` on the biome, so the workbench ceiling stays a separate slice. Eight monsters with sprites and two backdrops; two ladder rungs appended; achievement catalog version 7 |
| Field notes | Built with the floors (D133): one note per floor and per monster in `lore` on the catalog, derived at read time (a floor opens on presence, the new `biomesVisited` arrival counter or a win there; a monster on its first win), shown on a Field notes page under More with the painted sprite. Nothing stored, logged or drawn |
| Bigger bags | Built and switched on in production 2026-10-13 as content v22 (run 908 clean) (D146, [evidence](evidence/bigger-bags.md)): Gym Duffel 24 (4,000 gold), Steamer Trunk 28 (10,000) and Stationery Cupboard 32 (20,000), shop tiers above the Rolling Suitcase bought in order at any level. The read bound and `sellMany` bound grew with the new top tier. One career rung appended and achievement catalog version 12. Built before heroes sat at +3, at Barry's call |
| Dug-in elites (P42) | Built 2026-10-14 as D163, content v24 ([spec](elites.md)); proposed 2026-10-13: the persistent elite encounter. From level 12 on tier-3+ floors, about one elite in eight digs in with saved HP on the hero document; six rounds a tick, no retreat, sustain decides rests; leaves after 24 ticks, on a knockout, travel or Walk away; the win pays XP, gold and a rare-or-better find. Settles the persistent-fight list below |
| Legendary gear, lore, hardcore | Separate slices. Hardcore needs a new hero lifecycle, separate eligibility/ranking, permanent-death confirmation, retirement/Hall of Heroes model and recovery behaviour. It is not a boolean toggle on a live normal hero |

Re-measure pacing before this release: D61 moves the level-8 date for weekly managers from day 11 to day 17, so the "best-in-slot at days 35–45" assumption behind P27 needs a fresh harness run.

Gold is the strongest reason to pull this release forward. Under content v10 (D122) the bag and pouch ladders cost about 4,000 gold in all, which a daily manager has spent by its second week; it then holds a median 16,000 gold at day 30 and 57,000 at day 90 with nothing to buy but merchant potions ([gold-only ladders](evidence/gold-only-ladders.md), [balance](evidence/balance.md)). Salvage, upgrades and bigger bags are the designed sinks; until they ship, gold is a week-one currency. Do not add a stopgap sink that touches power (a paid revive, bought stats) or that would make finds matter less (bought gear).

Gate: no repeatable boss rewards, no blocked fights after deployments, progression remains viable for existing high-level heroes, content compatible with retained items/logs. Compare retention by account age/level as a diagnostic rather than assert a predetermined percentage.

## v2.1 — Guilds (was Month 5)

Goal: optional shared progress without mandatory chat or synchronization.

Core batch: create/join/leave guilds (up to 20), tags, owner/kick permissions, hall contribution economy, weekly shared raid, guild leaderboard and device raid progress. Link an external Discord rather than build chat.

Design raid contribution ledger separately from the shared HP summary. Avoid every hero tick contending on one guild/world boss row. Stable contribution IDs, membership snapshots, reward claiming and guild dissolution/ownership transfer need their own RFC before implementation.

Gold tithes are player-consented and clamped. Changing tithes mid-tick cannot double-deduct. Revival blessings and Discord commands are stretch features with explicit user/bot auth; backend queries may be reused, authority may not.

Gate: repeat contributions cannot duplicate damage/rewards, quitting/rejoining cannot farm membership rewards, shared writes meet measured scale, guilds remain optional for individual progression.

## v3.0 — Seasons and prestige (was Month 6)

Goal: a long-term progression loop that preserves attachment to the hero. Major because it touches the hero lifecycle.

Core batch: prestige at a designed level threshold, permanent trait choices, an explicit prestige leaderboard, eight-week seasons with archived immutable results and cosmetic titles. Monthly world boss and bounties are stretch projects; they add transfer/shared-write complexity.

Clarify before designing: does prestige reset the same active hero or retire it/create another? What survives (shards, cosmetics, gear, traits, lifetime totals)? How does the overall comparator change? Are seasons fresh heroes, separate seasonal XP, or cosmetic competition on existing heroes? No reset may be inferred from the rough brief.

Season start/end is one audited transition with immutable scoring boundaries, reward receipts, archives and deploy-safe recovery. Avoid a single unbounded contribution array on a boss document. Bounties escrow funds transactionally and refund/expire idempotently.

Gate: resets/currency transfers cannot duplicate assets, pre-season progress survives as promised, season results cannot change after archival, old templates retain valid payload meanings.

## Guardrails: what v1.0 must not foreclose

Checked against the local v1.0 candidate on 2026-10-06. Keep these true in any v1.0 change.

| Later need | What v1.0 does today | Rule |
| --- | --- | --- |
| Bags above 20 (v2.0) | `bagCapacity` is a number on the hero; the invariant requires it to equal a tier in the content ladder | Bigger bags are appended ladder tiers in a new content version, never ad-hoc numbers. Do not hard-code 20 anywhere except the ladder |
| Bounded inventory reads | Done by D146: `MAX_INVENTORY_ROWS` (48) and `BATCH_ITEMS` (32) are constants, and the validator refuses a catalog whose top bag plus stack rows passes the first or whose top bag passes the second | Raise the constants, never bypass them, when a bag or stack kind outgrows them |
| Salvage materials (v2.0) | Potions are item rows (`itemKind: 'potion'`) counted outside gear capacity | Materials follow the same stack-row pattern with a new `itemKind` literal. Do not add material counters to the hero document |
| Gear upgrades (v2.0) | Items copy catalog stats at creation under a `contentVersion` | Keep copied stats and version on items; upgrades rewrite them under a receipt. Do not move item stats to catalog lookups |
| Potion pouch and strengths (v1.1 / v2.0) | One potion stack row with a hidden cap of 20 (`potionStackCap`) and one shared heal constant | Keep the cap a content constant read through one place so it can become a per-hero ladder lookup; keep heal percentage reachable from the template rather than hard-coding the constant in new code; keep potion rows keyed by template id so more strengths are more rows, not a quantity split |
| Gold economy (v1.1 merchant) | Bag prices 40/100/300/1,500 (D122, content v10; 40/150/600/2,000 before) and pouch prices 120/450/1,500 are the gold sinks, and gold is the only way up both ladders above the Tote Bag | Merchant prices are tuned against bag prices and D30 income; never remove the bag purchase path. A later catalog may add a milestone floor again, but only below its shop tiers |
| Five gear slots (later) | Capacity counts unequipped gear only | Keep that rule, so new slots never shrink a bag |
| Balance after launch | D63 keeps the content-version mechanism; the pre-launch reset is the last reset | Every post-launch balance change is a new content version; the D41 exception ends at launch |
| Colour devices | Device templates and scene art are 1-bit/greyscale; BWRY previews exist | Colour variants are template work, not payload changes |
| Achievements (D65) | The nine counters are optional storage fields, normalized on read and backfilled once; predicates read only bounded hero state | Every future counter an achievement will need must exist before the deeds happen; logs expire after 72 hours. Keep predicates off logs and history; append ids, never renumber |
| Hardcore, prestige, seasons (v3.0) | One hero per owner, no lifecycle beyond death/revival | Do not add hero-mode flags to v1.0; these need their own lifecycle tables |

## Every release

- One measured balance pass with a content/simulation version and release notes.
- Small content additions only after the versioned catalog is stable.
- Append achievement families for each new system under a new catalog version (D65); never reuse or renumber ids.
- Review cron/recovery, leaderboard/read cost, retention, subscription headroom, current Creator Fund rules and realized payouts versus operating costs.
- Regression checks on all four layouts, landscape and portrait, for visible changes.
- Preserve existing players' progress and old API compatibility.
- Record actual outcomes; cut speculative scope rather than carry hidden unfinished work into the next release.

Releases are a prioritization tool. Bugs, reliability/security repairs and small quality improvements ship as soon as their checks pass.

The later releases retain the TRMNL audience and companion role. Wider platform support requires a separate scope/financial decision, rather than appearing implicitly through a web feature. Use the [evidence checklist](evidence/README.md) for each release gate.
