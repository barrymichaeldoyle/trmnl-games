import { describe, expect, it } from 'vitest'
import { ACTIVE_CONTENT, catalogs } from '@trmnl-games/desk-crawler/content'
import { validateCatalog } from '@trmnl-games/desk-crawler/content/validate'
import { simulateHero, SIMULATION_VERSION } from '@trmnl-games/desk-crawler/sim/core/simulate'
import { starterHero, starterKit } from '@trmnl-games/desk-crawler/sim/core/starter'
import { cumulativeXpToReach, maxHp } from '@trmnl-games/desk-crawler/sim/core/stats'
import type { ContentCatalog, ItemSnapshot, SimulationResult } from '@trmnl-games/desk-crawler/sim/core/types'
import { seeds, withId } from './helpers'

const v33 = catalogs.v33
const v34 = catalogs.v34
const EPOCH = Date.UTC(2026, 10, 29)
const QUARTER = 15 * 60 * 1000

/** One exploring tick per seed on a floor, the same hero under either catalog. */
function ticks(content: ContentCatalog, biomeId: string, level: number, n: number): SimulationResult[] {
  const kit = starterKit(content)
  const inventory: ItemSnapshot[] = [withId(kit.weapon, 'i000'), withId(kit.armor, 'i001'), withId({ ...kit.potions, quantity: 10 }, 'i002')]
  const hero = { ...starterHero('hero1', content, 0), level, hp: maxHp(level), lifetimeXp: cumulativeXpToReach(level, content), biomeId, weaponId: 'i000', armorId: 'i001' }
  return Array.from({ length: n }, (_, seed) =>
    simulateHero({ hero, inventory, tick: 1000, content, simulationVersion: SIMULATION_VERSION, streams: { ...seeds(seed), quest: seed + 11, raid: seed + 7 }, tickAt: EPOCH + 1000 * QUARTER }),
  )
}
const found = (results: readonly SimulationResult[]) => results.flatMap((r) => (r.event?.detail.outcome.variant === 'loot' ? [r.event.detail.outcome.found] : []))
const share = (list: readonly string[], kind: string) => list.filter((f) => f === kind).length / list.length
const asV33 = (results: readonly SimulationResult[]) => JSON.parse(JSON.stringify(results).replaceAll('"v34"', '"v33"')) as SimulationResult[]
const plain = (results: readonly SimulationResult[]) => JSON.parse(JSON.stringify(results)) as SimulationResult[]

describe('the deep floors corrected (D255, content v34)', () => {
  it('is the active catalog, valid, and changes only the two loot shares and the Vault\'s dug-in attack', () => {
    expect(ACTIVE_CONTENT).toBe('v34')
    expect(validateCatalog(v34)).toEqual([])
    const share45 = { ...v34.constants.lootWeights, potion: 45, gold: v34.constants.lootWeights.gold - (45 - v34.constants.lootWeights.potion) }
    expect(v34.biomes.find((b) => b.id === 'vault')!.lootWeights).toEqual(share45)
    expect(v34.biomes.find((b) => b.id === 'sub_basement')!.lootWeights).toEqual(share45)
    expect(v34.standoff!.byTier).toEqual({ ...v33.standoff!.byTier, 7: { digInPct: 18, hpMultiplierPct: 800, attackPct: 140 } })
    expect(v34.standoff!.byTier![8]).toEqual({ digInPct: 18, hpMultiplierPct: 800, attackPct: 155 })
    const rest = ({ contentVersion: _v, biomes: _b, standoff: _s, ...others }: ContentCatalog) => others
    expect(rest(v34)).toEqual(rest(v33))
    expect(v34.biomes.filter((b) => b.id !== 'vault' && b.id !== 'sub_basement')).toEqual(v33.biomes.filter((b) => b.id !== 'vault' && b.id !== 'sub_basement'))
    // The same ladder and the same curve: the switch moves and rescales nobody.
    expect(v34.career).toBe(v33.career)
    expect(v34.levelCurve).toBe(v33.levelCurve)
  })

  it('plays every other floor exactly as v33 does', { timeout: 30_000 }, () => {
    for (const [biomeId, level] of [['cafeteria_depths', 12], ['parking_garage', 18], ['boiler_room', 24]] as const) {
      expect(plain(asV33(ticks(v34, biomeId, level, 1500)))).toEqual(plain(ticks(v33, biomeId, level, 1500)))
    }
  })

  it('finds potions more often on the Vault and the Sub-basement, in place of gold', { timeout: 30_000 }, () => {
    for (const [biomeId, level] of [['vault', 30], ['sub_basement', 38]] as const) {
      const before = found(ticks(v33, biomeId, level, 3000))
      const after = found(ticks(v34, biomeId, level, 3000))
      expect(share(after, 'potion')).toBeGreaterThan(share(before, 'potion') + 0.08)
      expect(share(after, 'gold')).toBeLessThan(share(before, 'gold'))
      expect(share(after, 'gear')).toBeCloseTo(share(before, 'gear'), 1)
    }
  })

  it('digs an elite in on the Vault as often as before, hitting less hard', { timeout: 30_000 }, () => {
    const dug = (results: readonly SimulationResult[]) =>
      results.flatMap((r) => {
        const o = r.event?.detail.outcome
        return o?.variant === 'combat' && o.standoff === 'dug_in' ? [o] : []
      })
    const before = dug(ticks(v33, 'vault', 30, 20000))
    const after = dug(ticks(v34, 'vault', 30, 20000))
    expect(after.length).toBeGreaterThan(0)
    expect(after.length).toBe(before.length)
    expect(after.map((o) => o.monsterHpMax)).toEqual(before.map((o) => o.monsterHpMax))
    const taken = (list: typeof after) => list.reduce((sum, o) => sum + o.rounds.reduce((s, round) => s + round.monsterDamage, 0), 0)
    expect(taken(after)).toBeLessThan(taken(before))
  })
})
