import type { IdleAnglerCatalog } from '../sim/types'
import { contentV6 } from './v6'

/**
 * Idle Angler content v7 (D280): the trophy wall grows to a peg for every species, so an angler can mount one of each.
 * The wall stopped at 24 pegs while 58 species can be mounted. The steps past 24 cost what the last one did. Every draw,
 * goal and other price is v6's.
 */
export const contentV7: IdleAnglerCatalog = {
  ...contentV6,
  contentVersion: 'v7',
  trophies: { ...contentV6.trophies!, pegs: [6, 12, 18, 24, 36, 48, contentV6.species.length], pegPrices: [0, 800, 2500, 6000, 6000, 6000, 6000] },
}
