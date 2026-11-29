# The Archive and the Parking Garage, with field notes

Status: built and live 2026-10-12 as content v16 (D133, [evidence](evidence/biomes.md)); production switched from v15 at about 19:10 UTC, run 818 clean. Two floors below the Cafeteria Depths, and a bestiary-style lore layer for all five floors and twenty monsters. The sixth floor, the Boiler Room, is [below](#the-boiler-room-d228) (D228, content v30), and the seventh, the Vault, [after it](#the-vault-d252) (D252, content v32).

## Why now

Under content v15 the Cafeteria Depths are the top floor from level 8 on. A daily manager reaches level 8 on day 8 and level 32 by day 90 ([balance](evidence/balance-v15-stances-90-days.json)), so for eighty of its first ninety days nothing new appears on the device. Barry's order after the workbench ([roadmap](roadmap.md)): potion strengths first, because they drop from level 1, then two new floors with lore for every floor, while bigger bags wait.

## The floors

| Floor | Level | Tier | Gear | Combat / Loot / Trap / Rest | Loot gold | Trap damage | Monsters |
| --- | ---: | ---: | ---: | --- | --- | --- | --- |
| Archive (`archive`) | 12 | 4 | 3 | 50 / 25 / 15 / 10 | 10–13 | 30–50 | Box File Beetle, Shelf Lurker, Microfilm Phantom, Auditor |
| Parking Garage (`parking_garage`) | 16 | 5 | 3 | 50 / 25 / 15 / 10 | 13–16 | 40–65 | Trolley Swarm, Oil Slick, Barrier Golem, Ghost Car |

The Archive is the records basement under the cafeteria: rolling shelves, forty years of paper, one working light. The Parking Garage is the concrete levels below it, reached by a ramp that keeps turning. Both are unlocked by level like the Server Room and the Cafeteria, announced by the same "New area unlocked" line, and travelled to from the world map; neither is safe.

**Difficulty tier and gear tier are separate.** A biome's `tier` keys everything that scales with the floor: its monsters, to-do targets and pay (40 and 50 gold a task, continuing 5 / 16 / 30), potion drop weights (tier 4: minor 5 / healing 45 / major 50; tier 5: 0 / 35 / 65), merchant potion prices (12 gold × tier) and a decision's gold per tier. A new optional `gearTier` names the gear tier whose templates drop there, and both new floors set it to 3. The workbench's ceiling (tiers stop at 3, reinforcement to +3) is its own slice with its own ceiling proof ([salvage](salvage.md)), so better gear does not arrive with the floors; harder fights, better potions, bigger to-do pay and more gold do. The validator requires `gearTier` to be a known gear tier at or below the floor's own.

### Monster numbers

Hero stats at the unlock level in tier-3 +0 common gear: level 8 has 184 HP, attack 36, defense 18; level 12 has 232 HP, attack 44, defense 21; level 16 has 280 HP, attack 52, defense 24. Under the combat formula a Cafeteria fight at level 8 takes three to four rounds and costs 21% to 50% of max HP before potions. The new monsters are fitted to the same ratios at their own unlock level (three to four rounds, 21% to 43%), which is what keeps a stance's rest line reached about as often as it is in the Cafeteria. The first draft was about 40% stronger than this and knocked daily managers out on 84% of their Archive days, so the fit is the published rule rather than a feel.

| Monster | HP | ATK | DEF | XP | Gold |
| --- | ---: | ---: | ---: | --- | --- |
| Box File Beetle | 105 | 27 | 10 | 55–64 | 10–12 |
| Shelf Lurker | 120 | 30 | 12 | 60–70 | 10–13 |
| Microfilm Phantom | 135 | 33 | 11 | 66–76 | 11–13 |
| Auditor | 145 | 35 | 14 | 72–82 | 11–14 |
| Trolley Swarm | 130 | 33 | 13 | 86–98 | 13–15 |
| Oil Slick | 150 | 36 | 15 | 92–106 | 13–16 |
| Barrier Golem | 165 | 39 | 14 | 100–114 | 14–16 |
| Ghost Car | 170 | 42 | 17 | 108–124 | 14–17 |

The gate is the one every floor has had since D24: for managed cohorts in the right gear, knockouts on the new floor at or under the Cafeteria's at its own unlock (about 1% of hero-days), and the undergeared cohort clearly worse but not stuck. The harness travels every managed cohort to the hardest unlocked floor at each visit, so the Archive is measured from level 12 and the Garage from level 16; the numbers published are the ones the 90-day run passed ([evidence](evidence/biomes.md)).

### Content

Each floor has the D26 floor: eight victory lines, six loot-gold lines, eighteen mishaps (one with a callback), six rests, three elite victories, three jackpots, three gear finds and two arrivals; each monster has two signature victory lines and a plural for the to-do list. Two rungs join the end of the career ladder, "Win a fight in the Archive" (120 gold) and "Win a fight in the Parking Garage" (150 gold); rungs are indexed by position, so they can only be appended, which means a hero reaches them after the +3 rung. Achievement catalog version 7 appends eight monster families on the shared 1 / 5 / 25 / 100 / 500 ladder and two set pieces (Archive Cleared, Garage Cleared). Office Census and Full Tour read the pinned catalog, so they now need twenty monsters and five floors; an earned one is never revoked ([achievements](achievements.md)).

### Art

Two backdrops (rolling shelves and a hanging light; pillars, a ramp, a strip light and a level sign) and eight sprites, each 24 to 34 pixels wide, served on the same scene paths (`/art/scene/v5/archive/...` and `/art/scene/v5/parking_garage/...` since D139, `v4` before) and painted on the companion with their own tones. The hero card and the companion's biome bands take old-paper buff and concrete grey. No template change: the device names the floor from the payload as it always has.

## Field notes

A note per floor and per monster, in the voice of a hero's notebook, authored for all five floors and twenty monsters in `lore` on the catalog (`biomes` and `monsters`, keyed by id, 20 to 240 characters, no placeholders; the validator requires one for every floor and monster the catalog has).

- **Opening.** A floor's note opens the first time the hero stands there: it is there now, it has arrived there since content v16 (counter `biomesVisited`, arrivals per biome id, written by the simulator on arrival), or it has beaten one of the floor's monsters, which covers arrivals before the counter existed. The Office is every hero's first floor, so its note is open from the first tick. A monster's note opens with the first win over it (`monsterWins`). Nothing is drawn, stored or logged for a note; a catalog without `lore` changes nothing in play.
- **Companion.** A Field notes page under More: a header with "N of 25 notes", then each floor in order with its note in the floor's map colour (or a dashed "?" slot saying "Opens at level 12", "Travel there and the note opens" or "Where every hero starts"), then its four monsters as cards with the sprite painted the way the hero page paints it, the name, the lifetime win count and the note; a closed monster is a dashed card with the silhouette in the muted tone, "?" and "Beat one and the note opens". `heroes.mine` returns `lore` with every floor and monster, the note where open and null where not. No hint, alert or device line; the help page's Floors section says how notes open.
- **Why derived.** Lore is read-only flavour; storing unlock rows would add writes and a migration for something the counters already know. The one new counter is the arrival count, because "stood there" is not otherwise recorded, and it is optional so stored heroes need no backfill.

## The Boiler Room (D228)

Status: built 2026-11-10 as content v30 ([evidence](evidence/boiler-room.md)). The sixth floor, under the lowest level of the garage, and the first to drop a new gear tier.

The 2026-11-10 audit (D227) found the top production hero at level 26 with nothing new since level 16, Garage fights costing under a fifth of its HP, and finds that stopped mattering once both slots were at +3. The Boiler Room answers all three.

| Floor | Level | Tier | Gear | Combat / Loot / Trap / Rest | Loot gold | Trap damage | Potion share | Monsters |
| --- | ---: | ---: | ---: | --- | --- | --- | ---: | --- |
| Boiler Room (`boiler_room`) | 20 | 6 | 4 | 50 / 25 / 15 / 10 | 16–20 | 50–80 | 35 (D222, as the Garage) | Pipe Python, Fuse Box Fiend, Furnace Hound, Caretaker |

Past a door marked NO ADMITTANCE below the garage, the building's heating has run unattended for forty years and the caretaker never left. To-do pay is 60 gold a task (tier 6 targets continue the tier-3 ranges, gold targets at 2.2 times); potion drops are 0 minor / 25 healing / 75 major; the floor has its own field notes, two arrivals, eight victories, six gold finds, eighteen mishaps with one callback, six rests, three elite victories, three jackpots, three gear finds, two signature lines a monster and three dug-in and three won lines for standoffs.

**Tier-4 gear.** `gearTiers[4]` is attack 18 / defense 14, required level 20, sale value 48, continuing the 3 / 7 / 12 and 2 / 5 / 9 curves; four templates drop there (Pipe Wrench −1, Furnace Poker +1, Boiler Suit −1, Fire Blanket Cloak +1). The workbench gains one step, Upgrade to Mk IV (10 Scrap + 6 Parts + 2 Components + 2,500 gold), which keeps a piece's reinforcement: Mk III +3 becomes Mk IV +3. `nextStep` now takes the hero's level, and a tier the hero cannot equip does not count, so a level-12 hero's Mk III piece still reinforces as before and the Mk IV step appears at level 20 ([salvage](salvage.md)). The "Reinforce an item to +3" goal is unchanged: the counter reads the top reinforcement whatever the tier.

### Monster numbers

Fitted to the Garage's own ratios at its unlock (above): at level 20 in common tier-3 gear (328 HP, attack 60, defense 27) a fight takes three to four rounds and costs 26% to 35% of max HP before potions, the band the Garage gives a level-16 hero. Tier-4 gear then takes about a sixth off the cost.

| Monster | HP | ATK | DEF | XP | Gold |
| --- | ---: | ---: | ---: | --- | --- |
| Pipe Python | 165 | 42 | 18 | 130–146 | 16–18 |
| Fuse Box Fiend | 185 | 45 | 20 | 138–156 | 16–19 |
| Furnace Hound | 200 | 49 | 19 | 150–170 | 17–20 |
| Caretaker | 190 | 52 | 22 | 162–186 | 17–21 |

The gate is D133's: managed cohorts' knockouts on the new floor at or under the Cafeteria's at its own unlock, the undergeared cohort worse but not stuck. The harness travels every managed cohort to the hardest unlocked floor, so the Boiler Room is measured from level 20 ([evidence](evidence/boiler-room.md)).

### Ladder, achievements, art

One rung, "Win a fight in the Boiler Room" (200 gold), is inserted right before the +3 goal at the end of the ladder, and "Reach level 20" now says what it opens ([objectives](objectives.md), change 15). A floor-win goal now counts a win on the named floor or any deeper one: the first 90-day run held fifty of a hundred and fifty weekly visitors on the Garage goal, since a weekly visitor at level 15 goes to the Archive and comes back at level 20 and goes straight to the Boiler Room. Achievement catalog version 14 appends four monster families, Boiler Room Cleared, and Long service (levels 24 to 50), so Office Census and Full Tour need twenty-four monsters and six floors ([achievements](achievements.md)). One backdrop (two riveted boilers, a furnace with a glowing grate, gauges, a fuse board, a grating floor) and four sprites on the scene paths, furnace-copper bands on the hero card and the companion, and the public floor picture from `tools/landing/floors.ts`. No template change.

## The Vault (D252)

Status: built 2026-11-27 as content v32 ([evidence](evidence/vault.md)). The seventh floor, under the Boiler Room, and the first built for the slower levels of content v31 (D251).

Content v31 made four levels past level 28 last sixteen to twenty-four days and left the Boiler Room as the last floor from level 20 on. The Vault gives that stretch a floor of its own.

| Floor | Level | Tier | Gear | Combat / Loot / Trap / Rest | Loot gold | Trap damage | Potion share | Monsters |
| --- | ---: | ---: | ---: | --- | --- | --- | ---: | --- |
| Vault (`vault`) | 28 | 7 | 5 | 50 / 25 / 15 / 10 | 20–24 | 60–95 | 35 (D222, as the Boiler Room) | Ledger Moth, Time Lock, Bearer Bond, Silent Partner |

Past the boilers, behind a door two feet thick that somebody left on the latch, is the firm's strongroom: dormant accounts, sealed tenders, the original lease, and everything else the company would rather forget. To-do pay is 75 gold a task (tier 7 targets continue the tier-3 ranges, gold targets at 2.6 times); potion drops are 0 minor / 15 healing / 85 major; the floor has its own field notes, two arrivals, eight victories, six gold finds, eighteen mishaps with one callback, six rests, three elite victories, three jackpots, three gear finds, two signature lines a monster and three dug-in and three won lines for standoffs.

**Tier-5 gear.** `gearTiers[5]` is attack 25 / defense 20, required level 28, sale value 96, continuing the 3 / 7 / 12 / 18 and 2 / 5 / 9 / 14 curves; four templates drop there (Bill Spike −1, Vault Key +1, Pinstripe Mail −1, Strongbox Plate +1). The workbench gains one step, Upgrade to Mk V (16 Scrap + 10 Parts + 4 Components + 6,000 gold), which keeps a piece's reinforcement as the Mk IV step does: Mk IV +6 becomes Mk V +6. Nothing in the rules changed for it: `nextStep` already reads the hero's level (D228), so a Mk IV piece reinforces as before until level 28 ([salvage](salvage.md)).

### Monster numbers

Fitted to the Boiler Room's ratios at its own unlock: at level 28 in common tier-4 gear (424 HP, attack 82, defense 38) a fight takes three to four rounds and costs 26% to 35% of max HP before potions. XP is not fitted the same way. Every earlier floor paid about 1.5 times the floor above it, which would cancel v31's level curve inside one floor, so the Vault pays about 1.27 times the Boiler Room (a mean of 197 XP a fight against 155).

| Monster | HP | ATK | DEF | XP | Gold |
| --- | ---: | ---: | ---: | --- | --- |
| Ledger Moth | 225 | 56 | 24 | 166–186 | 19–22 |
| Time Lock | 250 | 60 | 27 | 176–198 | 20–23 |
| Bearer Bond | 272 | 64 | 25 | 190–216 | 20–24 |
| Silent Partner | 258 | 68 | 30 | 206–236 | 21–25 |

The gate is D133's, as for the Boiler Room, with one more line: XP a day on the Vault no more than about 1.3 times the Boiler Room's ([evidence](evidence/vault.md)).

### Dug-in elites on the two deepest floors

`standoff.byTier` gives a floor tier its own dig-in chance and its own dug-in HP and attack shares; a tier not listed keeps the rule's numbers, and the draw is the one D163 already takes, so every other floor replays as it did. Tiers 6 and 7 (the Boiler Room and the Vault) set 18% dig-in, 800% HP and 155% attack against 12%, 1,000% and 180% everywhere else: 1.5 to 1.7 dug-in elites a week down there in the harness instead of 1.1 to 1.2, each a little softer. The first numbers were 24%, 800% and 155%; at those the Vault's knockouts read 1.4 / 1.0 / 1.3% of hero-days for daily, three-day and weekly managers, and at 18% they read 0.9 / 1.0 / 1.0%. D163's numbers were tuned against floors a hero out-levels within a week; since v31 a hero stays near a deep floor's own level for weeks ([elites](elites.md#per-floor-numbers-d252)). Content v34 (D255) takes the Vault's dug-in attack down to 140% and raises the Vault's and the Sub-basement's potion share from 35 to 45, out of gold: read at its own levels the Vault was at 1.4 to 2.0% knockouts, and both floors began about 45% of their ticks with an empty pouch ([evidence](evidence/deep-floors-v34.md)).

### Ladder, achievements, art

One rung, "Win a fight in the Vault" (250 gold), sits right after "Reach level 28", whose blurb now says what it opens ([objectives](objectives.md), change 17). Both are inside the run of goals v31 put before "Reinforce an item to +3", so a hero switching from v30 on that goal or past the end of its ladder meets them in turn. A hero switching from v31 meets the Vault goal only when it stands on "Reach level 28" or "Finish 100 to-do tasks"; one already further along is not sent back to it (change 17 says who that is). Achievement catalog version 15 appends four monster families and Vault Cleared, so Office Census and Full Tour need twenty-eight monsters and seven floors ([achievements](achievements.md)). One backdrop (the round strongroom door with its wheel, walls of deposit boxes, the framed lease, an alarm bell, coin stacks, a tiled floor) and four sprites on the scene paths, banker's-lamp green bands on the hero card and the companion, four bag icons, a safe for the Vault Cleared badge, and the public floor picture from `tools/landing/floors.ts`. No template change.

## The Sub-basement (D254)

Status: built 2026-11-28 as content v33 ([evidence](evidence/sub-basement.md)). The eighth and last hand-built floor, under the Vault, and the first without an end.

Hand-built floors are consumed in weeks; the best players have months in them. Below the Vault the architects kept digging, and every level they started is still there: B1, B2, B3 and on, none finished, with whatever fell down the lift shaft. The floor's difficulty has no top. The hero has a depth there, and the depth it settles at follows its own strength, so every level and every workbench step shows up, over time, as a deeper B number.

| Floor | Level | Tier | Gear | Combat / Loot / Trap / Rest | Loot gold | Trap damage | Potion share | Monsters |
| --- | ---: | ---: | ---: | --- | --- | --- | ---: | --- |
| Sub-basement (`sub_basement`) | 36 | 8 | 5 | 50 / 25 / 15 / 10 | 24–29 | 70–105 | 35 (D222, as the Vault) | Feral Swivel Chair, Fax Banshee, Fire Drill, Express Lift |

No new gear tier: the floor drops the Vault's Mk V gear (`gearTier: 5`). To-do pay is 90 gold a task (tier 8 targets continue the tier-3 ranges, gold targets at 3.0 times); potion drops are the Vault's (0 minor / 15 healing / 85 major); dug-in elites use the Vault's numbers (18%, 800%, 155%, [elites](elites.md#per-floor-numbers-d252)). The floor has its own field notes, two arrivals, eight victories, six gold finds, eighteen mishaps with one callback, six rests, three elite victories, three jackpots, three gear finds, two signature lines a monster, three dug-in and three won standoff lines, and eight depth lines (three down, two for a new best, three up).

### Depth: the rule

**Ten wins in a row take the hero a level down, and a fight that costs it more than a quarter of its health, a retreat or a knockout sends it a level back up.** That is the sentence players read (the help page, the changelog). In the catalog (`descent`, validated in `content/validate.ts`):

| Field | Value | Meaning |
| --- | ---: | --- |
| `winsPerLevel` | 10 | Clean wins in a row that take the hero one level down |
| `costlyFightPct` | 25 | A won fight whose monster damage, summed over its rounds, is more than this share of maximum HP is not clean: it resets the count and sends the hero a level up |
| `hpStepPct` | 8 | Each level below B1 adds 8% of the monster's HP |
| `attackStepPct` | 2 | and 2% of its attack |
| `xpStepPct` | 1 | and pays 1% more XP |
| `goldStepPct` | 2 | and 2% more monster gold |

- Shares are whole percents of the template, floored, and the XP and gold shares scale the same reward draws after they are taken, so every draw and every other floor are untouched. Defense, trap damage and loot gold do not scale.
- A retreat (six rounds without a kill) and a knockout on the floor also send the hero up. The depth never goes above B1, and the best never falls.
- Ticks against a dug-in elite (D163) do not move the depth; only a knockout there does. The dug-in elite is drawn at the hero's depth.
- The hero keeps its depth when it leaves the floor (travel, a knockout's revival in the Office, a pause, roster parking) and resumes there.
- State: `descent?: { depth, best, streak }` on the hero (simulator `HeroState`, Convex `heroes`), absent until the first fight there. A catalog without the rule carries it untouched.

Why the brake is the cost of a fight and not knockouts: with "N wins in a row go down, a knockout goes up" the hero only learns its limit by being knocked out, and in the harness that put managed heroes on the floor into a knockout on about half of their days. A one-third threshold still read 3.6 to 4.7%. At one quarter the hero turns round while a typical fight costs a fifth of its health, well clear of the 35% rest line that is the lowest health it fights from (balanced stance), and knockouts read 0.2 to 0.4% of hero-days ([evidence](evidence/sub-basement.md) has every variant).

### Monster numbers

Fitted at B1 to a level-36 hero in common Mk V gear (520 HP, attack 105, defense 50): three to four rounds and about a fifth of its HP a fight, softer than the Vault's band at its own unlock so a fresh arrival has room to go down a few levels. XP is about 1.18 times the Vault's a fight (233 against 197), so about 1.2 times its XP a day.

| Monster | HP | ATK | DEF | XP | Gold |
| --- | ---: | ---: | ---: | --- | --- |
| Feral Swivel Chair | 250 | 64 | 30 | 204–226 | 22–26 |
| Fax Banshee | 272 | 67 | 33 | 214–238 | 23–27 |
| Fire Drill | 296 | 71 | 31 | 226–250 | 23–28 |
| Express Lift | 284 | 75 | 35 | 238–266 | 24–29 |

The Express Lift by depth (HP and attack floored; XP and gold as a share of the roll):

| Depth | HP | ATK | XP | Gold |
| --- | ---: | ---: | ---: | ---: |
| B1 | 284 | 75 | 100% | 100% |
| B5 | 374 | 81 | 104% | 108% |
| B10 | 488 | 88 | 109% | 118% |
| B15 | 602 | 96 | 114% | 128% |
| B20 | 715 | 103 | 119% | 138% |
| B30 | 942 | 118 | 129% | 158% |

### Pacing (240-day harness, 40 heroes a cohort)

| Cohort | Arrives (day; level 36 on) | B5 | B10 | B15 | Best depth by day 90 / 120 / 150 / 180 / 210 / 240 (median) | Days between new bests from B5 (median) |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| Daily | 82.9 (82.1) | 103.6 | 148.1 | 237.6 (22 of 40) | 3 / 6 / 10 / 11 / 13 / 15 | 12.4 |
| Three-day | 87.6 (85.2) | 108.9 | 157.7 | after 240 (17) | 3 / 6 / 9 / 11 / 13 / 14 | 11.8 |
| Seven-day | 98.5 (94.8) | 117.1 | 164.2 | after 240 (9) | 3 / 5 / 8 / 11 / 12 / 14 | 11.7 |
| Undergeared three-day | 108.6 (107.8) | 145.1 | 205.5 | after 240 | – / 2 / 5 / 8 / 10 / 11 | 12.3 |

The gate is D133's with D252's XP line: knockouts on the new floor for managed cohorts at or under about 1% of hero-days (0.2 / 0.4 / 0.3%), the undergeared cohort worse but not stuck (0.7%, B11 at day 240), XP a day at B1 no more than about 1.25 times the Vault's (1.23 / 1.21 / 1.18), and nothing below level 36 changes (`tests/sim/sub-basement.test.ts`).

### What the player sees

- **Device**: the floor's name carries the depth wherever the hero's location is shown, "Exploring the Sub-basement B7", and in `biome_name`; the tag joins the name inside its bold marks after any article or declension, so it reads "den Tiefkeller B7", "le Sous-sol B7", "Podziemie B7". No new panel or line: the depth lines ride in the log.
- **Log**: "Took the stairs down to B7.", "Down to B9, the deepest yet.", "That was enough. Back up to B6." and their variants, in eight languages.
- **Companion**: the Hero page's status line as the device, and a staircase glyph with the best depth beside ATK and DEF in the HUD; the public hero page adds the depth to its status line and a "Deepest level" row.

### Ladder, achievements, art

Three rungs: "Win a fight in the Sub-basement" (300 gold) right after "Reach level 36", which now names the floor; "Reach B5" (400) right after "Reach level 40"; "Reach B10" (600) right after "Reach level 45", on the new `depth` predicate ([objectives](objectives.md), change 18). Achievement catalog version 16 appends four monster families, Sub-basement Cleared and Depth (B5, B10, B15, B20, B30), 81 families and 306 ids ([achievements](achievements.md)). One backdrop (a bare slab with rebar stubs, the open lift shaft with its cables, counterweight and hazard tape, a half-poured pillar carrying a "B" plate, a bare bulb on its flex, a second pillar, scaffolding, rubble and a puddle) and four sprites on the scene paths, raw-concrete bands on the hero card and the companion, a hard hat and a staircase for the two new badges, and the public floor picture from `tools/landing/floors.ts`. No template change.

## What does not change

Pacing below level 12 is identical: the floors, their tables and the ladder rungs sit after everything a lower hero can reach, so a level-9 hero in the Cafeteria replays v15 tick for tick under v16 (`tests/sim/biomes.test.ts`). The device template, the bounded reads, the raid rules and the stance thresholds are untouched. Bigger bags and a fourth gear tier stay separate slices.
