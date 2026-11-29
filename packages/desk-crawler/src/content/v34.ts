import type { ContentCatalog, LootWeights, StandoffTierRule } from '../sim/core/types'
import { contentV33 } from './v33'

/*
 * Content catalog v34 (D255): two corrections to the deep floors, from the first harness runs read at each floor's
 * own levels.
 *
 * The Vault's dug-in elites hit less hard. Under v33 heroes leave the Vault at level 36, so its knockouts are read
 * at its own levels for the first time: 1.9 / 2.0 / 1.4% of hero-days for daily, three-day and weekly managers,
 * against the 1% line, and two in three of them dealt by a dug-in elite. Their attack share comes down from 155% to
 * 140% (chance 18% and HP 800% as before): 0.7 / 0.5 / 0.6%. The Boiler Room (tier 6) and the Sub-basement (tier 8)
 * keep 155%; both already read under the line.
 *
 * The Vault and the Sub-basement find more potions. Both began about 45% of their ticks with an empty pouch (the
 * Boiler Room's 35 potion share against monsters that cost more a fight). The share goes to 45, taken out of gold as
 * D222 did: about 29% of ticks.
 *
 * Everything else is v33. No hero state changes, so the switch moves and rescales nobody.
 */

const VAULT_STANDOFF: StandoffTierRule = { digInPct: 18, hpMultiplierPct: 800, attackPct: 140 }
const DEEP_FLOORS: readonly string[] = ['vault', 'sub_basement']
const POTION_SHARE = 45
const base = contentV33.constants.lootWeights
const lootWeights: LootWeights = { ...base, potion: POTION_SHARE, gold: base.gold - (POTION_SHARE - base.potion) }

export const contentV34: ContentCatalog = {
  ...contentV33,
  contentVersion: 'v34',
  biomes: contentV33.biomes.map((biome) => (DEEP_FLOORS.includes(biome.id) ? { ...biome, lootWeights } : biome)),
  standoff: { ...contentV33.standoff!, byTier: { ...contentV33.standoff!.byTier, 7: VAULT_STANDOFF } },
}
