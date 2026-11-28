import type { BiomeNarrative, CareerRung, ContentCatalog, LootWeights, MonsterNarrative, MonsterTemplate } from '../sim/core/types'
import { contentV31 } from './v31'

/*
 * Content catalog v32 (D252): the Vault, with tier-5 gear.
 *
 * Content v31 slowed the levels so that a floor opening at level 28 lasts
 * about three weeks instead of one, and left the Boiler Room as the last
 * floor from level 20 on. The seventh floor follows: the Vault at level 28
 * (tier 7), the firm's strongroom under the boiler room, where the dormant
 * accounts, the sealed tenders and the original lease are kept, along with
 * everything else the company would rather forget. It drops tier-5 gear
 * (`gearTier: 5`), and the workbench gains a Mk V step that carries a piece's
 * reinforcement as the Mk IV step does.
 *
 * Monster numbers are fitted to the Boiler Room's fight ratios at level 28 in
 * common tier-4 gear (three to four rounds, 26% to 35% of max HP a fight
 * before potions). XP is not: every earlier floor paid about 1.5 times the
 * floor above it, which would cancel v31's level curve, so the Vault pays
 * about 1.27 times the Boiler Room (docs/evidence/vault.md).
 *
 * Dug-in elites get their own numbers per floor tier (`standoff.byTier`). On
 * the Boiler Room and the Vault 18% of elites dig in against 12% everywhere
 * else, 1.5 to 1.7 standoffs a week for a hero down there in the harness
 * against 1.1 to 1.2 on the v31 Boiler Room, and a dug-in elite there has 8
 * times the monster's HP and 155% of its attack against 10 times and 180%.
 * D163 tuned those against floors a hero out-levels in a week; since v31 a
 * hero stays near a deep floor's own level for weeks, and with twice the
 * chance (24%) at the old strength the harness heroes won barely one standoff
 * in four. At 24 / 800 / 155 the Vault's knockouts read 1.4 / 1.0 / 1.3% of
 * hero-days for daily, three-day and weekly managers, so the chance came down
 * to 18%: 0.9 / 1.0 / 1.0%, and the harness heroes win about three standoffs
 * in five and are knocked out of about one in six (docs/evidence/vault.md).
 * The draw is the one D163 already takes, so every other floor replays as it
 * did.
 *
 * The floor carries the Boiler Room's potion share (D222), its own field
 * notes and dug-in lines, and one career rung, "Win a fight in the Vault",
 * right after "Reach level 28", whose blurb now names the floor. That is
 * inside the run of goals v31 put before "Reinforce an item to +3", so a hero
 * switching from v30 on that goal, or past the end of its ladder, meets it
 * (D135's insert rule, D228). Everything else is v31.
 *
 * Authored names and story text are reserved content (LICENSE exclusions), not MIT code.
 */

const monster = (
  id: string,
  name: string,
  tier: number,
  hp: number,
  attack: number,
  defense: number,
  xp: [number, number],
  gold: [number, number],
): MonsterTemplate => ({ id, name, tier, hp, attack, defense, xp: { min: xp[0], max: xp[1] }, gold: { min: gold[0], max: gold[1] } })

const win = ' +{xp} XP, +{gold} gold.'

const vault: BiomeNarrative = {
  victory: [
    `Defeated a {monster} between the deposit boxes.${win}`,
    `A {monster} was written off.${win}`,
    `Beat a {monster} under the green lamp.${win}`,
    `Locked a {monster} in drawer 114.${win}`,
    `Left a {monster} face down on the ledgers.${win}`,
    `Beat a {monster} by the strongroom door.${win}`,
    `Sealed a {monster} in an envelope marked PRIVATE.${win}`,
    `Closed the account of a {monster}.${win}`,
  ],
  lootGold: [
    'Found {gold} gold in a deposit box left ajar.',
    'A dormant account paid out {gold} gold.',
    'Found {gold} gold in a cash bag with a broken seal.',
    'Swept {gold} gold off the counting table.',
    'Found {gold} gold tucked inside the original lease.',
    'A sealed tender had {gold} gold in it and no bid.',
  ],
  trapHit: [
    'A deposit drawer shot out at shin height. -{damage} HP.',
    'The strongroom door swung back. -{damage} HP.',
    'A stack of ledgers came down. -{damage} HP.',
    'Caught a hand in the cage gate. -{damage} HP.',
    'A cash box fell off the top shelf. -{damage} HP.',
    'The time lock went off early. -{damage} HP.',
    'Tripped over a sack of coins. -{damage} HP.',
    'Hot sealing wax dripped from somewhere. -{damage} HP.',
    'A paper spike was where the hand went. -{damage} HP.',
    'The alarm bell rang right overhead. -{damage} HP.',
    'A roll of coins burst. -{damage} HP.',
    'Backed into the corner of a safe. -{damage} HP.',
    'The air in here has not moved since 1974. -{damage} HP.',
    'A shelf of bound minutes gave way. -{damage} HP.',
    'The lamp went out between the cabinets. -{damage} HP.',
    'Cut a thumb on a share certificate. -{damage} HP.',
    'The ladder rail slid shut on some fingers. -{damage} HP.',
    'Stood on a drift of loose change. -{damage} HP.',
  ],
  trapHitCallbacks: { 'A deposit drawer shot out at shin height. -{damage} HP.': 'The same drawer shot out again. -{damage} HP.' },
  rest: [
    'Sat on a sack of old coins. +{heal} HP.',
    'Read the original lease by lamplight. +{heal} HP.',
    'Dozed against the cool steel door. +{heal} HP.',
    'Counted a tray of pennies until calm. +{heal} HP.',
    "Found the night clerk's stool and flask. +{heal} HP.",
    'It is quiet behind two feet of steel. +{heal} HP.',
  ],
  eliteVictory: [
    `An elite {monster} was struck from the books.${win}`,
    `Took down an elite {monster} in front of the deposit boxes.${win}`,
    `An elite {monster} is now a closed matter.${win}`,
  ],
  jackpot: [
    'Jackpot! A deposit box nobody has claimed since the sixties: {gold} gold.',
    "Jackpot! The founders' float, still in its wrapper: {gold} gold.",
    'Jackpot! A strongbox marked CONTINGENCY: {gold} gold.',
  ],
  lootGear: ['Found a {item} in an unlocked deposit box.', 'A {item} was being held as security on an old loan.', 'Pulled a {item} out from behind the ledgers.'],
  arrive: ['Went down past the boilers to the {destination}. The door was on the latch.', 'Made it to the {destination}. Touch nothing with a seal on it.'],
}

const signature = (...lines: string[]): MonsterNarrative => ({ victory: lines.map((line) => `${line}${win}`) })

const monsters: Record<string, MonsterNarrative> = {
  ledger_moth: signature('Shut a {monster} in the ledger it was eating.', 'Lured a {monster} away with the green lamp.'),
  time_lock: signature("Wound a {monster} back to nine o'clock.", 'Found the combination to a {monster}.'),
  bearer_bond: signature('Redeemed a {monster} at face value.', 'Cashed in a {monster} before it matured.'),
  silent_partner: signature('Bought out the {monster}.', 'The {monster} had nothing to say about it.'),
}

/* Field notes (D133): one per floor and per monster, in the voice of a hero's notebook, 20 to 240 characters. */
const lore = {
  biomes: {
    vault:
      "Under the boiler room, behind a door two feet thick that somebody left on the latch: the firm's strongroom. Dormant accounts, sealed tenders, the original lease. Whatever the company would rather forget is kept here, and kept well.",
  },
  monsters: {
    ledger_moth:
      'It eats figures, not paper: a ledger it has been at keeps every page and none of the totals. The moths come to the green lamp on the counting table. Shut the book on one and it stays shut in, for a while.',
    time_lock:
      'The lock off the old strongroom door, set in 1974 to open in a week and counting ever since. It walks the aisles on its bolts and goes off when it likes. Wind it back to nine and it settles.',
    bearer_bond:
      'A bond that pays whoever holds it, so it made sure nobody could. Forty years of interest have made it very large. It can be redeemed at face value, which it hates, and it grows back from the coupon.',
    silent_partner:
      'Put up the money when the firm was founded and has not said a word since. The Silent Partner is on no chart, owns a third of everything and sits down here with the lease. It can be bought out, briefly.',
  },
}

/* The Boiler Room's potion share (D222): the extra potion draws come out of gold. */
const base = contentV31.constants.lootWeights
const POTION_SHARE = 35
const lootWeights: LootWeights = { ...base, potion: POTION_SHARE, gold: base.gold - (POTION_SHARE - base.potion) }

/* One rung right after "Reach level 28", which now names the floor. Both sit in the run v31 put before the +3 goal,
 * so a hero switching from v30 on +3 or past the end meets them in turn (D135's insert rule, D228). */
const LEVEL = 'level_28'
const LEVEL_BLURB = 'The Vault opens at level 28.'
const vaultWin: CareerRung = {
  id: 'vault_win',
  title: 'Win a fight in the Vault',
  blurb: 'Level 28 opens the Vault under the boiler room. Go down past the boilers and win once.',
  predicate: { kind: 'biomeWin', biomeId: 'vault' },
  gold: 250,
  companion: true,
}
const rungs = contentV31.career!.rungs.flatMap((rung) => (rung.id === LEVEL ? [{ ...rung, blurb: LEVEL_BLURB }, vaultWin] : [rung]))
if (rungs.length !== contentV31.career!.rungs.length + 1) throw new Error(`career rung ${LEVEL} is missing`)

/* The two deepest floors: 18% against 12% (about 1.6 standoffs a week against 1.1), and a dug-in elite the harness heroes beat about three times in five. */
const DEEP_STANDOFF = { digInPct: 18, hpMultiplierPct: 800, attackPct: 155 }

export const contentV32: ContentCatalog = {
  ...contentV31,
  contentVersion: 'v32',
  biomes: [
    ...contentV31.biomes,
    {
      id: 'vault',
      name: 'Vault',
      unlockLevel: 28,
      safe: false,
      tier: 7,
      gearTier: 5,
      weights: { combat: 50, loot: 25, trap: 15, rest: 10 },
      monsterIds: ['ledger_moth', 'time_lock', 'bearer_bond', 'silent_partner'],
      lootGold: { min: 20, max: 24 },
      trapDamage: { min: 60, max: 95 },
      lootWeights,
    },
  ],
  // Fitted to the Boiler Room's ratios at its own unlock (D228): at level 28 in common tier-4 gear (424 HP, attack
  // 82, defense 38) a fight here takes 3 to 4 rounds and costs 26% to 35% of max HP before potions. XP is 1.27 times
  // the Boiler Room's mean (197 against 155), not the 1.5 times each earlier floor took, so v31's curve holds.
  monsters: [
    ...contentV31.monsters,
    monster('ledger_moth', 'Ledger Moth', 7, 225, 56, 24, [166, 186], [19, 22]),
    monster('time_lock', 'Time Lock', 7, 250, 60, 27, [176, 198], [20, 23]),
    monster('bearer_bond', 'Bearer Bond', 7, 272, 64, 25, [190, 216], [20, 24]),
    monster('silent_partner', 'Silent Partner', 7, 258, 68, 30, [206, 236], [21, 25]),
  ],
  gearTemplates: [
    ...contentV31.gearTemplates,
    { id: 'bill_spike', kind: 'weapon', tier: 5, name: 'Bill Spike', statOffset: -1 },
    { id: 'vault_key', kind: 'weapon', tier: 5, name: 'Vault Key', statOffset: 1 },
    { id: 'pinstripe_mail', kind: 'armor', tier: 5, name: 'Pinstripe Mail', statOffset: -1 },
    { id: 'strongbox_plate', kind: 'armor', tier: 5, name: 'Strongbox Plate', statOffset: 1 },
  ],
  // Tier 5 continues the 3 / 7 / 12 / 18 and 2 / 5 / 9 / 14 curves and needs the floor's own level.
  gearTiers: {
    ...contentV31.gearTiers,
    5: { weaponAttack: 25, armorDefense: 20, requiredLevel: 28, saleValue: 96 },
  },
  workbench: {
    ...contentV31.workbench!,
    steps: [
      ...contentV31.workbench!.steps.filter((step) => step.kind === 'tier'),
      { kind: 'tier', toTier: 5, gold: 6000, materials: { scrap: 16, parts: 10, components: 4 } },
      ...contentV31.workbench!.steps.filter((step) => step.kind === 'reinforce'),
    ],
  },
  potions: {
    ...contentV31.potions!,
    dropWeightsByTier: {
      ...contentV31.potions!.dropWeightsByTier,
      7: { minor: 0, healing: 15, major: 85 },
    },
  },
  todo: {
    ...contentV31.todo!,
    templates: contentV31.todo!.templates.map((template) => {
      const three = template.target[3]
      if (three === undefined) return template
      // Tier-7 targets continue the tier-3 ranges; gold targets scale with the floor's pay (1.4 / 1.8 / 2.2 before it).
      const scale = template.kind === 'earn_gold' ? 2.6 : 1
      return { ...template, target: { ...template.target, 7: { min: Math.round(three.min * scale), max: Math.round(three.max * scale) } } }
    }),
    rewardByTier: { ...contentV31.todo!.rewardByTier, 7: 75 },
    monsterPlurals: {
      ...contentV31.todo!.monsterPlurals,
      ledger_moth: 'Ledger Moths',
      time_lock: 'Time Locks',
      bearer_bond: 'Bearer Bonds',
      silent_partner: 'Silent Partners',
    },
  },
  standoff: {
    ...contentV31.standoff!,
    byTier: { 6: DEEP_STANDOFF, 7: DEEP_STANDOFF },
    narrative: {
      ...contentV31.standoff!.narrative,
      dugIn: {
        ...contentV31.standoff!.narrative.dugIn,
        vault: ['An elite {monster} has dug in behind the deposit boxes.', 'An elite {monster} has dug in inside the cash cage.', 'An elite {monster} has dug in under the counting table.'],
      },
      won: {
        ...contentV31.standoff!.narrative.won,
        vault: ['The elite {monster} is locked away for good.', 'Wrote off the elite {monster} at last.', 'The elite {monster} is paid off for good.'],
      },
    },
  },
  career: { rungs },
  lore: {
    biomes: { ...contentV31.lore!.biomes, ...lore.biomes },
    monsters: { ...contentV31.lore!.monsters, ...lore.monsters },
  },
  narrative: {
    ...contentV31.narrative,
    biomes: { ...contentV31.narrative.biomes, vault },
    monsters: { ...contentV31.narrative.monsters, ...monsters },
  },
}
