import { describe, expect, it } from 'vitest'
import { catalogs } from '@trmnl-games/desk-crawler/content'
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID } from '@trmnl-games/desk-crawler/content/achievements'
import { allSatisfied, reachable, withinReach, WITHIN_REACH_COUNT, type AchievementState } from '@trmnl-games/desk-crawler/sim/core/achievements'
import { zeroCounters } from '@trmnl-games/desk-crawler/sim/core/starter'
import type { HeroCounters } from '@trmnl-games/desk-crawler/sim/core/types'

/** Pinned to v31, whose last floor (the Boiler Room) opens at level 20, so a later catalog's floor cannot move the cases. */
const content = catalogs.v31

const state = (overrides: Partial<HeroCounters> = {}, extra: Partial<AchievementState> = {}): AchievementState => ({
  level: 1,
  bagCapacity: 6,
  keepsakeTotal: 0,
  ...extra,
  counters: { ...zeroCounters(), ...overrides },
})

/** Every achievement the state already satisfies counts as unlocked, as it would after the tick's evaluation. */
const settled = (s: AchievementState) => new Set(allSatisfied(s, content).map((def) => def.id))
const ids = (s: AchievementState, unlocked = settled(s)) => withinReach(s, content, unlocked).map((r) => r.def.id)

describe('badges within reach (D253)', () => {
  it('is empty when every family is earned or nothing measurable has started', () => {
    const everything = new Set(ACHIEVEMENTS.map((def) => def.id))
    expect(withinReach(state({ ticksExplored: 50 }, { level: 30 }), content, everything)).toEqual([])
    expect(withinReach(state({}, { level: 0, bagCapacity: 0 }), content, new Set())).toEqual([])
    // A new hero's level and starter bag already count toward the first level and bag badges, and nothing else does.
    expect(ids(state())).toEqual(['bags_1', 'levels_1', 'big_bags_1'])
  })

  it('lists at most three, highest share of the target first, with the figures', () => {
    const veteran = state({ ticksExplored: 9_000, deaths: 90, potionsUsed: 120, monsterWins: { paper_imp: 412 } }, { level: 30, bagCapacity: 20 })
    const picked = withinReach(veteran, content, settled(veteran))
    expect(picked).toHaveLength(WITHIN_REACH_COUNT)
    // 9,000/10,000 adventures (0.90), 90/100 knockouts (0.90), level 30 of 32 (0.94), 412/500 imps (0.82).
    expect(picked.map((r) => r.def.id)).toEqual(['long_service_3', 'knockouts_4', 'adventures_5'])
    expect(picked[0]).toMatchObject({ value: 30, target: 32 })
    expect(picked[2]).toMatchObject({ value: 9_000, target: 10_000 })
    for (let i = 1; i < picked.length; i += 1) expect(picked[i - 1]!.value / picked[i - 1]!.target).toBeGreaterThanOrEqual(picked[i]!.value / picked[i]!.target)
  })

  it('breaks a tie on share by the smaller amount left, then catalog order', () => {
    // 90/100 knockouts and 9,000/10,000 adventures share 0.9; the knockouts have 10 to go, the adventures 1,000.
    const tied = state({ ticksExplored: 9_000, deaths: 90 }, { level: 3, bagCapacity: 6 })
    const order = ids(tied)
    expect(order.indexOf('knockouts_4')).toBeLessThan(order.indexOf('adventures_5'))
    // Equal share and equal amount left: catalog order decides, and the result never changes between calls.
    // Rescues come before retreats in the catalog; both are at 3 of 5.
    const twins = state({ retreats: 3, rescues: 3 }, { level: 0, bagCapacity: 0 })
    expect(ids(twins)).toEqual(['rescues_2', 'retreats_2'])
    expect(ids(twins)).toEqual(ids(twins))
  })

  it('offers only the next tier of a family, never a later one or an earned one', () => {
    const s = state({ monsterWins: { paper_imp: 400 } }, { level: 1 })
    const picked = withinReach(s, content, settled(s))
    expect(picked.filter((r) => r.def.family === 'slay_paper_imp').map((r) => r.def.id)).toEqual(['slay_paper_imp_5'])
    for (const r of picked) expect(settled(s).has(r.def.id)).toBe(false)
  })

  it('skips a badge already met but not yet written, which unlocks on the next evaluation', () => {
    const s = state({ trips: 10 }, { level: 0, bagCapacity: 0 })
    // Nothing unlocked yet: trips_1 and trips_2 are both met, so the family offers nothing until they are written.
    expect(ids(s, new Set())).not.toContain('trips_1')
    expect(ids(s, new Set(['trips_1']))).not.toContain('trips_2')
    expect(ids(s, new Set(['trips_1', 'trips_2']))).toContain('trips_3')
  })

  it("skips another class's badges and floors the hero's level has not opened", () => {
    const warrior = state({ raidsWon: 9, goldEarned: 9_000, monsterWins: { paper_imp: 1, cable_serpent: 1, coffee_slime: 1, box_file_beetle: 1, trolley_swarm: 1 } }, { level: 18 })
    const picked = ids(warrior)
    expect(picked.some((id) => ACHIEVEMENT_BY_ID.get(id)!.family.startsWith('rogue'))).toBe(false)
    expect(reachable(ACHIEVEMENT_BY_ID.get('rogue_raids_2')!.predicate, warrior, content)).toBe(false)
    expect(reachable(ACHIEVEMENT_BY_ID.get('rogue_raids_2')!.predicate, { ...warrior, heroClass: 'rogue' }, content)).toBe(true)
    // The Boiler Room opens at level 20: its monsters, its floor and the every-floor set pieces wait until then.
    for (const id of ['slay_pipe_python_1', 'floor_cleared_6', 'full_tour', 'office_census']) {
      expect(reachable(ACHIEVEMENT_BY_ID.get(id)!.predicate, warrior, content), id).toBe(false)
      expect(reachable(ACHIEVEMENT_BY_ID.get(id)!.predicate, { ...warrior, level: 20 }, content), id).toBe(true)
    }
    // Five of six floors visited would be Full Tour at 5/6, but the sixth is shut at level 18.
    expect(picked).not.toContain('full_tour')
    expect(ids({ ...warrior, level: 20 })).toContain('full_tour')
  })

  it('copes with any catalog size: every candidate is a real next tier', () => {
    const s = state({ ticksExplored: 50, itemsFound: 40, goldEarned: 700, restTicks: 60 }, { level: 6, bagCapacity: 8, keepsakeTotal: 3 })
    const picked = withinReach(s, content, settled(s), ACHIEVEMENTS.length)
    expect(picked.length).toBeGreaterThan(WITHIN_REACH_COUNT)
    expect(new Set(picked.map((r) => r.def.family)).size).toBe(picked.length)
    for (const r of picked) {
      expect(r.value).toBeGreaterThan(0)
      expect(r.value).toBeLessThan(r.target)
    }
  })
})
