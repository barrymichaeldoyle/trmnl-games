import type { BiomeNarrative, CareerRung, ContentCatalog, DescentRule, MonsterNarrative, MonsterTemplate } from '../sim/core/types'
import { contentV32 } from './v32'

/*
 * Content catalog v33 (D254): the Sub-basement, the floor without an end.
 *
 * Hand-built floors last weeks; the best players have months left in them. Below the Vault the architects kept
 * digging, and every level they started is still down there: B1, B2, B3 and on, none of them finished, with
 * whatever fell down the lift shaft. The floor opens at level 36 (tier 8) and drops the Vault's Mk V gear
 * (`gearTier: 5`); there is no new gear tier.
 *
 * The rule (`descent`): ten clean wins in a row take the hero a level down, and a fight that costs it more than a
 * quarter of its health, a retreat or a knockout sends it a level back up. Each level below B1 gives the monsters 8%
 * more HP and 2% more attack, and pays 1% more XP and 2% more gold, so the depth a hero settles at follows its level,
 * its gear and its reinforcement, and it settles there without being knocked out to find it. The candidates tried and
 * the numbers behind these are in docs/evidence/sub-basement.md.
 *
 * Monsters at B1 are fitted to a level-36 hero in Mk V gear: three to four rounds and about a fifth of its health a
 * fight, below the Vault's band at its own unlock, so a fresh arrival has room to go down a few levels. XP at B1 is
 * about 1.18 times the Vault's per fight, so about 1.2 times its XP a day, under the 1.25 the long game allows (D251).
 *
 * Three career goals: "Win a fight in the Sub-basement" right after "Reach level 36", whose blurb now names the
 * floor, and "Reach B5" and "Reach B10" further along. A new predicate kind, `depth`, reads the best depth.
 * Everything else is v32.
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

const subBasement: BiomeNarrative = {
  victory: [
    `Defeated a {monster} on a level with no floor plan.${win}`,
    `Beat a {monster} at the bottom of the lift shaft.${win}`,
    `Left a {monster} in the wet concrete.${win}`,
    `Beat a {monster} under a bare bulb.${win}`,
    `Pushed a {monster} back down the stairwell.${win}`,
    `Beat a {monster} between two pillars marked TBC.${win}`,
    `Taped off a {monster} with hazard tape.${win}`,
    `Beat a {monster} where the plans just stop.${win}`,
  ],
  lootGold: [
    'Found {gold} gold that fell down the lift shaft.',
    'A dropped wallet had {gold} gold in it.',
    'Found {gold} gold in loose change from forty floors up.',
    'Found {gold} gold under a dust sheet.',
    "Found {gold} gold in the site office's petty cash.",
    'Prised {gold} gold out of the setting concrete.',
  ],
  trapHit: [
    'Stepped onto a stair that was never built. -{damage} HP.',
    'A stapler fell from forty floors up. -{damage} HP.',
    'Walked into a bar of exposed rebar. -{damage} HP.',
    'The bare bulb went out mid-step. -{damage} HP.',
    'Wet concrete kept a shoe. -{damage} HP.',
    'Banged a head on a low beam. -{damage} HP.',
    'A mug came down the lift shaft. -{damage} HP.',
    'Tripped over a cable reel. -{damage} HP.',
    'The scaffold plank tipped. -{damage} HP.',
    'Leaned on a wall that was only a dust sheet. -{damage} HP.',
    'A spirit level came down the shaft. -{damage} HP.',
    'Stood in a puddle beside a loose cable. -{damage} HP.',
    'The handrail stops halfway down. -{damage} HP.',
    "Fell over a box of somebody's desk things. -{damage} HP.",
    'A filing tray came down the shaft. -{damage} HP.',
    'Caught an elbow on a half-built pillar. -{damage} HP.',
    'The draught up the shaft threw grit in an eye. -{damage} HP.',
    'A sack of plaster split open. -{damage} HP.',
  ],
  trapHitCallbacks: { 'A stapler fell from forty floors up. -{damage} HP.': 'Another stapler. Somebody up there is aiming. -{damage} HP.' },
  rest: [
    'Sat on an upturned bucket. +{heal} HP.',
    'Napped on a pile of dust sheets. +{heal} HP.',
    'Read the plans for a floor nobody built. +{heal} HP.',
    'Ate a biscuit that fell down the shaft, still wrapped. +{heal} HP.',
    'Leaned on a pillar in the quiet. +{heal} HP.',
    "Found the site office's kettle. +{heal} HP.",
  ],
  eliteVictory: [
    `An elite {monster} went down the shaft for good.${win}`,
    `Took down an elite {monster} on an unfinished landing.${win}`,
    `An elite {monster} is now part of the foundations.${win}`,
  ],
  jackpot: [
    "Jackpot! The contractor's float, never paid back: {gold} gold.",
    'Jackpot! A whole cash box fell down the shaft: {gold} gold.',
    'Jackpot! A time capsule from the ground-breaking: {gold} gold.',
  ],
  lootGear: ['Found a {item} that fell down the lift shaft.', 'A {item} was lying in the wet concrete.', 'Pulled a {item} out of a skip.'],
  arrive: ['Went down past the Vault to the {destination}. The stairs keep going.', 'Made it to the {destination}. Mind the gaps in the floor.'],
}

const signature = (...lines: string[]): MonsterNarrative => ({ victory: lines.map((line) => `${line}${win}`) })

const monsters: Record<string, MonsterNarrative> = {
  swivel_chair: signature('Sat on a {monster} until it gave up.', 'Spun a {monster} round to face the wall.'),
  fax_banshee: signature('Fed a {monster} a cover sheet.', 'Pulled the plug on a {monster}.'),
  fire_drill: signature('Told a {monster} the drill was over.', 'Took the battery out of a {monster}.'),
  express_lift: signature('Pressed G and stopped a {monster}.', 'Held the doors on a {monster} until it gave up.'),
}

/* Field notes (D133): one per floor and per monster, 20 to 240 characters. */
const lore = {
  biomes: {
    sub_basement:
      'Below the Vault the architects kept digging. The levels are numbered B1, B2, B3 and on, none of them finished, and nobody has found the bottom. Everything that ever fell down the lift shaft is still down here.',
  },
  monsters: {
    swivel_chair:
      'Rolled out of open plan in 1998 and straight down the lift shaft. It has gone wild on the unfinished levels and spins to face whatever moves. Sit on it and it remembers it is a chair, for a while.',
    fax_banshee:
      'A fax machine that went down the shaft halfway through sending and never got its confirmation. It wails the dial-up tone at anyone who comes near. Feed it a cover sheet and it goes quiet.',
    fire_drill:
      'Somebody started a fire drill in 1987 and nobody has called it off. It is still looking for the assembly point and bores through anything in the way. Tell it the drill is over and it believes you, briefly.',
    express_lift:
      'The lift car that fell the whole way. It still thinks it is going down, and it opens its doors on every level to let people in. Press G and it stops to think about it.',
  },
}

/* D254: the floor without an end. Numbers from the harness (docs/evidence/sub-basement.md). */
const descent: DescentRule = {
  biomeId: 'sub_basement',
  winsPerLevel: 10,
  costlyFightPct: 25,
  hpStepPct: 8,
  attackStepPct: 2,
  xpStepPct: 1,
  goldStepPct: 2,
  narrative: {
    down: ['Took the stairs down to B{n}.', 'Found the next flight down, to B{n}.', 'Climbed down the lift shaft to B{n}.'],
    best: ['Down to B{n}, the deepest yet.', 'Reached B{n}. Never been this deep.'],
    up: ['Went back up to B{n} for some air.', 'That was enough. Back up to B{n}.', 'Climbed back up to B{n}.'],
  },
}

/* One rung right after "Reach level 36", which now names the floor; two depth goals further along. */
const LEVEL = 'level_36'
const LEVEL_BLURB = 'The Sub-basement opens at level 36.'
const floorWin: CareerRung = {
  id: 'sub_basement_win',
  title: 'Win a fight in the Sub-basement',
  blurb: 'Level 36 opens the Sub-basement under the Vault. Take the stairs down and win once.',
  predicate: { kind: 'biomeWin', biomeId: 'sub_basement' },
  gold: 300,
  companion: true,
}
const depth = (atLeast: number, gold: number, blurb: string): CareerRung => ({ id: `depth_${atLeast}`, title: `Reach B${atLeast}`, blurb, predicate: { kind: 'depth', atLeast }, gold })
const AFTER: Readonly<Record<string, CareerRung>> = {
  level_40: depth(5, 400, 'Ten wins in a row take you a level down. Five levels down is a fair way.'),
  level_45: depth(10, 600, 'B10. The lift shaft is still going, and so are you.'),
}
const rungs = contentV32.career!.rungs.flatMap((rung) => {
  if (rung.id === LEVEL) return [{ ...rung, blurb: LEVEL_BLURB }, floorWin]
  const after = AFTER[rung.id]
  return after === undefined ? [rung] : [rung, after]
})
if (rungs.length !== contentV32.career!.rungs.length + 3) throw new Error('a career rung the Sub-basement goals follow is missing')

export const contentV33: ContentCatalog = {
  ...contentV32,
  contentVersion: 'v33',
  biomes: [
    ...contentV32.biomes,
    {
      id: 'sub_basement',
      name: 'Sub-basement',
      unlockLevel: 36,
      safe: false,
      tier: 8,
      gearTier: 5,
      weights: { combat: 50, loot: 25, trap: 15, rest: 10 },
      monsterIds: ['swivel_chair', 'fax_banshee', 'fire_drill', 'express_lift'],
      lootGold: { min: 24, max: 29 },
      trapDamage: { min: 70, max: 105 },
      // The Vault's potion share (D222).
      lootWeights: contentV32.biomes.find((b) => b.id === 'vault')!.lootWeights!,
    },
  ],
  // At B1, fitted to a level-36 hero in common Mk V gear (520 HP, attack 105, defense 50): three to four rounds and
  // about a fifth of its HP a fight; XP about 1.18 times the Vault's mean (233 against 197).
  monsters: [
    ...contentV32.monsters,
    monster('swivel_chair', 'Feral Swivel Chair', 8, 250, 64, 30, [204, 226], [22, 26]),
    monster('fax_banshee', 'Fax Banshee', 8, 272, 67, 33, [214, 238], [23, 27]),
    monster('fire_drill', 'Fire Drill', 8, 296, 71, 31, [226, 250], [23, 28]),
    monster('express_lift', 'Express Lift', 8, 284, 75, 35, [238, 266], [24, 29]),
  ],
  potions: {
    ...contentV32.potions!,
    dropWeightsByTier: { ...contentV32.potions!.dropWeightsByTier, 8: contentV32.potions!.dropWeightsByTier[7]! },
  },
  todo: {
    ...contentV32.todo!,
    templates: contentV32.todo!.templates.map((template) => {
      const three = template.target[3]
      if (three === undefined) return template
      // Tier-8 targets continue the tier-3 ranges; gold targets go on from 2.2 and 2.6 to 3.0.
      const scale = template.kind === 'earn_gold' ? 3 : 1
      return { ...template, target: { ...template.target, 8: { min: Math.round(three.min * scale), max: Math.round(three.max * scale) } } }
    }),
    rewardByTier: { ...contentV32.todo!.rewardByTier, 8: 90 },
    monsterPlurals: {
      ...contentV32.todo!.monsterPlurals,
      swivel_chair: 'Feral Swivel Chairs',
      fax_banshee: 'Fax Banshees',
      fire_drill: 'Fire Drills',
      express_lift: 'Express Lifts',
    },
  },
  standoff: {
    ...contentV32.standoff!,
    byTier: { ...contentV32.standoff!.byTier, 8: contentV32.standoff!.byTier![7]! },
    narrative: {
      ...contentV32.standoff!.narrative,
      dugIn: {
        ...contentV32.standoff!.narrative.dugIn,
        sub_basement: ['An elite {monster} has dug in at the foot of the lift shaft.', 'An elite {monster} has dug in behind the scaffolding.', 'An elite {monster} has dug in on a landing with no stairs.'],
      },
      won: {
        ...contentV32.standoff!.narrative.won,
        sub_basement: ['The elite {monster} is set in concrete for good.', 'Saw the elite {monster} off down the shaft at last.', 'The elite {monster} is signed off for good.'],
      },
    },
  },
  descent,
  career: { rungs },
  lore: {
    biomes: { ...contentV32.lore!.biomes, ...lore.biomes },
    monsters: { ...contentV32.lore!.monsters, ...lore.monsters },
  },
  narrative: {
    ...contentV32.narrative,
    biomes: { ...contentV32.narrative.biomes, sub_basement: subBasement },
    monsters: { ...contentV32.narrative.monsters, ...monsters },
  },
}
