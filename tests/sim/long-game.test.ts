import { describe, expect, it } from 'vitest'
import { catalogs } from '@trmnl-games/desk-crawler/content'
import { validateCatalog } from '@trmnl-games/desk-crawler/content/validate'
import { liveRung, remapRung } from '@trmnl-games/desk-crawler/sim/core/career'
import { assertHeroInvariants } from '@trmnl-games/desk-crawler/sim/core/invariants'
import { starterHero, starterKit } from '@trmnl-games/desk-crawler/sim/core/starter'
import { applyXp, cumulativeXpToReach, deriveStats, levelCurvePct, maxHp, rescaleXp, xpToLeave } from '@trmnl-games/desk-crawler/sim/core/stats'
import type { ContentCatalog, ItemSnapshot } from '@trmnl-games/desk-crawler/sim/core/types'
import { applyStep, itemProblems, maxReinforcement, nextStep } from '@trmnl-games/desk-crawler/sim/core/workbench'
import { withId } from './helpers'

const v30 = catalogs.v30
const v31 = catalogs.v31
const ids = (content: ContentCatalog) => content.career!.rungs.map((r) => r.id)
const index = (content: ContentCatalog, id: string) => ids(content).indexOf(id)
const unmet = (open: string[]) => (rung: { id: string }) => open.includes(rung.id)

describe('the long game (D251, content v31)', () => {
  it('is a valid catalog that changes only the curve, the workbench steps and the ladder', () => {
    expect(validateCatalog(v31)).toEqual([])
    const { contentVersion: _a, levelCurve: _b, workbench: _c, career: _d, ...rest } = v31
    const { contentVersion: _e, workbench: _f, career: _g, ...before } = v30
    expect(rest).toEqual(before)
  })

  it('leaves levels 1 to 10 alone, doubles a level by 20 and triples it from 30', () => {
    for (let level = 1; level <= 10; level += 1) expect(xpToLeave(level, v31)).toBe(xpToLeave(level, v30))
    expect([10, 11, 15, 19, 20, 21, 25, 29, 30, 38, 80].map((level) => levelCurvePct(v31, level))).toEqual([100, 110, 150, 190, 200, 210, 250, 290, 300, 300, 300])
    expect(xpToLeave(20, v31)).toBe(xpToLeave(20) * 2)
    expect(xpToLeave(30, v31)).toBe(xpToLeave(30) * 3)
    expect(xpToLeave(15, v31)).toBe(Math.floor((xpToLeave(15) * 150) / 100))
    // Never less than the shared curve, and each level asks for more than the one before.
    for (let level = 1; level < 100; level += 1) {
      expect(xpToLeave(level, v31)).toBeGreaterThanOrEqual(xpToLeave(level))
      expect(xpToLeave(level + 1, v31)).toBeGreaterThan(xpToLeave(level, v31))
    }
    // A catalog without a curve is the shared curve, as every catalog before v31 played.
    expect(levelCurvePct(v30, 40)).toBe(100)
    expect(cumulativeXpToReach(10, v31)).toBe(cumulativeXpToReach(10, v30))
    expect(cumulativeXpToReach(30, v31)).toBeGreaterThan(cumulativeXpToReach(30, v30))
  })

  it('levels, displays and checks a hero by the catalog curve', () => {
    const need = xpToLeave(30, v31)
    expect(applyXp(30, 0, xpToLeave(30), v31)).toMatchObject({ level: 30, xp: xpToLeave(30), levelsGained: 0 })
    expect(applyXp(30, 0, need, v31)).toMatchObject({ level: 31, xp: 0, levelsGained: 1 })
    expect(applyXp(30, 0, xpToLeave(30), v30)).toMatchObject({ level: 31, levelsGained: 1 })
    const kit = starterKit(v31)
    const inventory: ItemSnapshot[] = [withId(kit.weapon, 'i000'), withId(kit.armor, 'i001'), withId(kit.potions, 'i002')]
    const hero = { ...starterHero('hero1', v31, 0), level: 30, hp: maxHp(30), weaponId: 'i000', armorId: 'i001' }
    expect(deriveStats(hero, inventory, v31).xpToNext).toBe(need)
    expect(deriveStats(hero, inventory, v30).xpToNext).toBe(xpToLeave(30))
    // XP a v30 level could not hold is fine under v31, and the bound is the catalog's own.
    expect(() => assertHeroInvariants({ ...hero, xp: need - 1 }, inventory, v31)).not.toThrow()
    expect(() => assertHeroInvariants({ ...hero, xp: need }, inventory, v31)).toThrow(/xp/)
    expect(() => assertHeroInvariants({ ...hero, xp: xpToLeave(30) }, inventory, v30)).toThrow(/xp/)
  })

  it('keeps a hero at the same share of its level when the curve changes, never past the level', () => {
    for (const level of [1, 9, 10, 11, 14, 20, 26, 30, 38, 60]) {
      const before = xpToLeave(level, v30)
      const after = xpToLeave(level, v31)
      for (const xp of [0, 1, Math.floor(before / 3), Math.floor(before / 2), before - 1]) {
        const moved = rescaleXp(level, xp, v30, v31)
        expect(moved).toBeGreaterThanOrEqual(xp)
        expect(moved).toBeLessThan(after)
        // The bar reads the same whole percent, give or take the rounding of one XP.
        expect(Math.abs(moved / after - xp / before)).toBeLessThan(1 / before)
        // Rolling back lands within one XP of where it started, inside the shorter level.
        const back = rescaleXp(level, moved, v31, v30)
        expect(back).toBeLessThan(before)
        expect(xp - back).toBeGreaterThanOrEqual(0)
        expect(xp - back).toBeLessThanOrEqual(1)
      }
    }
    expect(rescaleXp(8, 123, v30, v31)).toBe(123)
    expect(rescaleXp(30, 5000, v30, v31)).toBe(15000)
  })

  it('reinforces to +6 at rising prices, and +1 to +3 cost what they did', () => {
    const steps = v31.workbench!.steps.filter((step) => step.kind === 'reinforce')
    expect(maxReinforcement(v31.workbench!)).toBe(6)
    expect(steps.slice(0, 3)).toEqual(v30.workbench!.steps.filter((step) => step.kind === 'reinforce'))
    expect(steps.slice(3).map((step) => step.gold)).toEqual([12000, 18000, 26000])
    const template = v31.gearTemplates.find((t) => t.tier === 4 && t.kind === 'weapon')!
    const stats = v31.gearTiers[4]!
    let item: ItemSnapshot = { id: 'i000', templateId: template.id, contentVersion: 'v31', kind: 'weapon', name: template.name, rarity: 'common', requiredLevel: stats.requiredLevel, attack: stats.weaponAttack + (template.statOffset ?? 0), defense: 0, saleValue: stats.saleValue, quantity: 1, tier: 4, reinforced: 3 }
    item = applyStep(v31, { ...item, attack: item.attack + 3 }, nextStep(v31, { ...item }, 30)!)
    expect(item.reinforced).toBe(4)
    for (const to of [5, 6]) {
      const step = nextStep(v31, item, 30)
      expect(step).toMatchObject({ kind: 'reinforce', to })
      item = applyStep(v31, item, step!)
    }
    expect(item.attack).toBe(stats.weaponAttack + (template.statOffset ?? 0) + 6)
    expect(itemProblems(v31, item)).toBeUndefined()
    expect(nextStep(v31, item, 30)).toBeUndefined()
    // A +3 piece was fully reinforced under v30 and has a next step again.
    expect(nextStep(v30, { ...item, reinforced: 3 }, 30)).toBeUndefined()
  })

  it('puts the goals reached by playing before +3, so heroes waiting there and finished heroes meet them first', () => {
    const from = v30.career!
    const to = v31.career!
    expect(to.rungs.length).toBe(from.rungs.length + 15)
    expect(ids(v31).slice(index(v31, 'boiler_win'))).toEqual(['boiler_win', 'level_28', 'tasks_100', 'level_32', 'reinforce_3', 'elites_25', 'level_36', 'reinforce_4', 'steamer_trunk', 'level_40', 'standoffs_3', 'reinforce_5', 'level_45', 'tasks_250', 'stationery_cupboard', 'reinforce_6', 'level_50'])
    // Every earlier goal keeps its place and its words.
    expect(to.rungs.slice(0, index(v31, 'level_28'))).toEqual(from.rungs.slice(0, index(v30, 'reinforce_3')))
    // On +3 at level 27: level 28 comes first. At level 29 with 100 tasks done: level 32. At level 33: +3 stays.
    const onPlus3 = index(v30, 'reinforce_3')
    expect(remapRung(from, to, onPlus3, unmet(['level_28', 'level_32', 'reinforce_3']))).toBe(index(v31, 'level_28'))
    expect(remapRung(from, to, onPlus3, unmet(['tasks_100', 'level_32', 'reinforce_3']))).toBe(index(v31, 'tasks_100'))
    expect(remapRung(from, to, onPlus3, unmet(['level_32', 'reinforce_3']))).toBe(index(v31, 'level_32'))
    expect(remapRung(from, to, onPlus3, unmet(['reinforce_3']))).toBe(index(v31, 'reinforce_3'))
    // Finished the v30 ladder: an unmet goal before +3 first, else the first goal after it.
    expect(remapRung(from, to, from.rungs.length, unmet(['level_32', 'elites_25']))).toBe(index(v31, 'level_32'))
    expect(remapRung(from, to, from.rungs.length, unmet(['elites_25']))).toBe(index(v31, 'elites_25'))
    // A goal already reached under the old ladder is walked past unpaid.
    expect(liveRung(to, index(v31, 'reinforce_3'), [{ id: 'reinforce_3' }])).toBe(index(v31, 'elites_25'))
    // Below +3 the pointer keeps its goal; rolling back, a hero on a new goal lands on +3 or past the end.
    for (const id of ['first_win', 'level_20', 'boiler_win']) expect(remapRung(from, to, index(v30, id), unmet([id, 'level_28']))).toBe(index(v31, id))
    expect(remapRung(to, from, index(v31, 'level_28'))).toBe(index(v30, 'reinforce_3'))
    expect(remapRung(to, from, index(v31, 'reinforce_5'))).toBe(from.rungs.length)
  })
})
