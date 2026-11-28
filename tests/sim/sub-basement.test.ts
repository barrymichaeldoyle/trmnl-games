import { describe, expect, it } from 'vitest'
import { catalogs } from '@trmnl-games/desk-crawler/content'
import { ACHIEVEMENT_FAMILIES, ACHIEVEMENTS, ACHIEVEMENTS_VERSION } from '@trmnl-games/desk-crawler/content/achievements'
import { achievementGoal } from '@trmnl-games/desk-crawler/content/achievementGoals'
import { validateCatalog } from '@trmnl-games/desk-crawler/content/validate'
import { contentTranslator } from '@trmnl-games/desk-crawler/i18n'
import { buildPayload, type PayloadInput } from '@trmnl-games/desk-crawler/payload'
import { measure, withinReach, type AchievementState } from '@trmnl-games/desk-crawler/sim/core/achievements'
import { depthOn, depthSuffix, gearTierOf, loreProblems, topGearTier } from '@trmnl-games/desk-crawler/sim/core/biomes'
import { measureRung, remapRung } from '@trmnl-games/desk-crawler/sim/core/career'
import { SimulationInvariantError } from '@trmnl-games/desk-crawler/sim/core/invariants'
import { simulateHero, SIMULATION_VERSION } from '@trmnl-games/desk-crawler/sim/core/simulate'
import { starterHero, starterKit } from '@trmnl-games/desk-crawler/sim/core/starter'
import { cumulativeXpToReach, maxHp } from '@trmnl-games/desk-crawler/sim/core/stats'
import type { ContentCatalog, Descent, HeroState, ItemSnapshot, SimulationResult, StreamSeeds } from '@trmnl-games/desk-crawler/sim/core/types'
import { seeds, withId } from './helpers'

const v30 = catalogs.v30
const v32 = catalogs.v32
const v33 = catalogs.v33
const EPOCH = Date.UTC(2026, 10, 28)
const QUARTER = 15 * 60 * 1000
const allStreams = (n: number): StreamSeeds => ({ ...seeds(n), quest: (n * 1597334677 + 11) >>> 0, raid: (n * 2246822519 + 7) >>> 0 })
const LOCALES = ['fr', 'de', 'es', 'it', 'pt', 'pl', 'nl'] as const

/** A hero at `level` in `biomeId`, wearing a common Mk V pair, with a pouch of healing potions. */
function hero(content: ContentCatalog, level: number, biomeId: string, overrides: Partial<HeroState> = {}): { hero: HeroState; inventory: ItemSnapshot[] } {
  const kit = starterKit(content)
  const tier5 = (templateId: string, kind: 'weapon' | 'armor', id: string): ItemSnapshot => {
    const stats = content.gearTiers[5]!
    return { id, templateId, contentVersion: content.contentVersion, kind, name: content.gearTemplates.find((t) => t.id === templateId)!.name, rarity: 'common', requiredLevel: stats.requiredLevel, attack: kind === 'weapon' ? stats.weaponAttack + 1 : 0, defense: kind === 'armor' ? stats.armorDefense + 1 : 0, saleValue: stats.saleValue, quantity: 1 }
  }
  const inventory = [tier5('vault_key', 'weapon', 'i000'), tier5('strongbox_plate', 'armor', 'i001'), withId({ ...kit.potions, quantity: 10 }, 'i999')]
  const base = starterHero('hero1', content, 0)
  return { hero: { ...base, level, hp: maxHp(level), lifetimeXp: cumulativeXpToReach(level, content), biomeId, weaponId: 'i000', armorId: 'i001', gold: 500, ...overrides }, inventory }
}

const run = (h: HeroState, inventory: readonly ItemSnapshot[], tick: number, seed: number, content: ContentCatalog) =>
  simulateHero({ hero: h, inventory, tick, content, simulationVersion: SIMULATION_VERSION, streams: allStreams(seed), tickAt: EPOCH + tick * QUARTER })

const asV32 = (result: SimulationResult) => JSON.parse(JSON.stringify(result).replaceAll('"v33"', '"v32"')) as SimulationResult
const plain = (result: SimulationResult) => JSON.parse(JSON.stringify(result)) as SimulationResult
const combat = (result: SimulationResult) => (result.event?.detail.outcome.variant === 'combat' ? result.event.detail.outcome : undefined)
const ordinary = (result: SimulationResult) => combat(result) !== undefined && combat(result)!.standoff === undefined && !combat(result)!.elite
const cost = (result: SimulationResult) => combat(result)!.rounds.reduce((sum, round) => sum + round.monsterDamage, 0)

const ids = (content: ContentCatalog) => content.career!.rungs.map((r) => r.id)
const index = (content: ContentCatalog, id: string) => ids(content).indexOf(id)
const unmet = (open: string[]) => (rung: { id: string }) => open.includes(rung.id)

/** The first seed from `from` whose tick on the Sub-basement satisfies `pick`. */
function seedFor(h: HeroState, inventory: readonly ItemSnapshot[], pick: (result: SimulationResult) => boolean, from = 0, content: ContentCatalog = v33): { seed: number; result: SimulationResult } {
  for (let seed = from; seed < from + 20_000; seed += 1) {
    const result = run(h, inventory, 500, seed, content)
    if (pick(result)) return { seed, result }
  }
  throw new Error('no seed found')
}

describe('the Sub-basement (D254, content v33)', () => {
  it('is a valid catalog of eight floors and thirty-two monsters, with no new gear tier', () => {
    expect(validateCatalog(v33)).toEqual([])
    expect(loreProblems(v33)).toEqual([])
    expect(v33.biomes.map((b) => [b.id, b.unlockLevel, b.tier, gearTierOf(b)])).toEqual([...v32.biomes.map((b) => [b.id, b.unlockLevel, b.tier, gearTierOf(b)]), ['sub_basement', 36, 8, 5]])
    expect(v33.monsters).toHaveLength(32)
    expect(v33.monsters.slice(0, 28)).toEqual(v32.monsters)
    expect(topGearTier(v33)).toBe(5)
    expect(v33.gearTiers).toEqual(v32.gearTiers)
    expect(v33.gearTemplates).toEqual(v32.gearTemplates)
    expect(v33.workbench).toEqual(v32.workbench)
    const floor = v33.biomes[7]!
    expect(floor.monsterIds).toEqual(['swivel_chair', 'fax_banshee', 'fire_drill', 'express_lift'])
    for (const id of floor.monsterIds) {
      expect(v33.monsters.find((m) => m.id === id)?.tier).toBe(8)
      expect(v33.todo!.monsterPlurals[id]).toBeDefined()
      expect(v33.narrative.monsters[id]?.victory).toHaveLength(2)
      expect(v33.lore!.monsters[id]).toBeDefined()
    }
    // The Vault's potion share and weights, to-do pay going on from 60 and 75, and dug-in numbers and lines.
    expect(floor.lootWeights).toEqual(v33.biomes[6]!.lootWeights)
    expect(v33.potions!.dropWeightsByTier[8]).toEqual(v33.potions!.dropWeightsByTier[7])
    expect(v33.todo!.rewardByTier[8]).toBe(90)
    expect(v33.standoff!.byTier![8]).toEqual(v33.standoff!.byTier![7])
    expect(v33.standoff!.narrative.dugIn.sub_basement).toHaveLength(3)
    expect(v33.standoff!.narrative.won.sub_basement).toHaveLength(3)
    // XP at B1 is under 1.25 times the Vault's a fight (D251): every earlier floor took 1.5.
    const meanXp = (biomeId: string) => {
      const monsters = v33.biomes.find((b) => b.id === biomeId)!.monsterIds.map((id) => v33.monsters.find((m) => m.id === id)!)
      return monsters.reduce((sum, m) => sum + (m.xp.min + m.xp.max) / 2, 0) / monsters.length
    }
    expect(meanXp('sub_basement') / meanXp('vault')).toBeGreaterThan(1.1)
    expect(meanXp('sub_basement') / meanXp('vault')).toBeLessThan(1.2)
    // The rule, in whole percents.
    const { narrative, ...rule } = v33.descent!
    expect(rule).toEqual({ biomeId: 'sub_basement', winsPerLevel: 10, costlyFightPct: 25, hpStepPct: 8, attackStepPct: 2, xpStepPct: 1, goldStepPct: 2 })
    expect(narrative.down.length + narrative.best.length + narrative.up.length).toBe(8)
    expect(v32.descent).toBeUndefined()
    // Everything else is v32's.
    expect(v33.levelCurve).toEqual(v32.levelCurve)
    expect(v33.constants).toEqual(v32.constants)
    expect(v33.unlocks).toEqual(v32.unlocks)
  })

  it('validates the rule: the deepest real floor, bounded whole steps, lines that name only the depth', () => {
    const with_ = (patch: object): ContentCatalog => ({ ...v33, descent: { ...v33.descent!, ...patch } })
    expect(validateCatalog(with_({ biomeId: 'office_cubicles' }))).toContain('the endless floor office_cubicles must be a floor that is not safe')
    expect(validateCatalog(with_({ biomeId: 'vault' }))).toContain('the endless floor must be the deepest floor')
    expect(validateCatalog(with_({ winsPerLevel: 1 }))).toContain('wins per level must be 2 to 50')
    expect(validateCatalog(with_({ costlyFightPct: 5 }))).toContain('a costly fight is 10 to 100% of maximum HP')
    expect(validateCatalog(with_({ hpStepPct: 7.5 }))).toContain('descent hpStepPct must be a whole percent from 0 to 25')
    expect(validateCatalog(with_({ xpStepPct: 9 }))).toContain('descent xpStepPct must be a whole percent from 0 to 5')
    expect(validateCatalog(with_({ narrative: { ...v33.descent!.narrative, up: ['Back up to {monster}.', 'Up.', 'Up {n}.'] } }))).toEqual(expect.arrayContaining(['descent line uses {monster}: Back up to {monster}.', 'descent line needs {n}: Up.']))
  })

  it('changes nothing below level 36: a Vault hero replays v32 tick for tick until the floor opens', { timeout: 60_000 }, () => {
    let a = hero(v32, 33, 'vault')
    let b = hero(v33, 33, 'vault')
    let compared = 0
    for (let tick = 1; tick <= 600; tick += 1) {
      const ra = run(a.hero, a.inventory, tick, tick, v32)
      const rb = run(b.hero, b.inventory, tick, tick, v33)
      // Level 36 is where they part: v33 announces the Sub-basement and its goal.
      if (ra.nextHero.level >= 36) break
      expect(asV32(rb)).toEqual(plain(ra))
      compared += 1
      a = { hero: ra.nextHero, inventory: a.inventory }
      b = { hero: rb.nextHero, inventory: b.inventory }
    }
    expect(compared).toBeGreaterThan(100)
    // Single ticks on every floor a hero below 36 stands on, dug-in elites and knockouts among them.
    for (const [level, biomeId] of [[12, 'cafeteria_depths'], [18, 'parking_garage'], [24, 'boiler_room'], [30, 'vault'], [35, 'vault']] as const) {
      const from = hero(v32, level, biomeId)
      for (let seed = 0; seed < 3000; seed += 1) expect(asV32(run(from.hero, from.inventory, 500, seed, v33))).toEqual(plain(run(from.hero, from.inventory, 500, seed, v32)))
    }
  })

  it('scales monster HP, XP and gold by depth in whole percents: B1, B2 and B10', () => {
    const at = (depth: number) => hero(v33, 40, 'sub_basement', { descent: { depth, best: depth, streak: 0 } })
    const hpAt = (depth: number, monster: string) => Math.floor((v33.monsters.find((m) => m.id === monster)!.hp * (100 + 8 * (depth - 1))) / 100)
    expect([1, 2, 10].map((d) => hpAt(d, 'fire_drill'))).toEqual([296, 319, 509])
    let checked = 0
    for (let seed = 0; seed < 4000 && checked < 20; seed += 1) {
      const results = [1, 2, 10].map((d) => run(at(d).hero, at(d).inventory, 500, seed, v33))
      if (!results.every((r) => ordinary(r))) continue
      // The same draw picks the same monster at every depth; only its numbers move.
      const monster = combat(results[0]!)!.monsterId
      results.forEach((r, i) => {
        expect(combat(r)!.monsterId).toBe(monster)
        expect(combat(r)!.monsterHpStart).toBe(hpAt([1, 2, 10][i]!, monster))
      })
      if (results.every((r) => combat(r)!.outcome === 'victory')) {
        // The reward rolls are the same draws, scaled after: 100%, 101% and 109% of the XP, 100%, 102% and 118% of the gold.
        const [one, two, ten] = results.map((r) => combat(r)!)
        expect(two!.xpGranted).toBe(Math.floor((one!.xpGranted * 101) / 100))
        expect(ten!.xpGranted).toBe(Math.floor((one!.xpGranted * 109) / 100))
        expect(ten!.goldGranted).toBe(Math.floor((one!.goldGranted * 118) / 100))
        checked += 1
      }
    }
    expect(checked).toBeGreaterThanOrEqual(10)
    // Off the floor and under a catalog without the rule the numbers are the template's.
    expect(depthOn(v33, 'vault', { depth: 9 })).toBeUndefined()
    expect(depthOn(v32, 'sub_basement', { depth: 9 })).toBeUndefined()
    expect(depthOn(v33, 'sub_basement', undefined)).toBe(1)
    expect(depthSuffix(depthOn(v33, 'sub_basement', { depth: 7 }))).toBe(' B7')
  })

  it('goes a level down on the tenth clean win in a row, and says when that is a new best', () => {
    const near = (descent: Descent) => hero(v33, 40, 'sub_basement', { descent })
    const clean = (result: SimulationResult, h: HeroState) => ordinary(result) && combat(result)!.outcome === 'victory' && cost(result) * 100 <= maxHp(h.level) * 25
    const best = near({ depth: 3, best: 3, streak: 9 })
    const down = seedFor(best.hero, best.inventory, (r) => clean(r, best.hero)).result
    expect(down.nextHero.descent).toEqual({ depth: 4, best: 4, streak: 0 })
    expect(v33.descent!.narrative.best.some((line) => down.event!.summary.includes(line.replace('{n}', '4')))).toBe(true)
    const again = near({ depth: 3, best: 6, streak: 9 })
    const known = seedFor(again.hero, again.inventory, (r) => clean(r, again.hero)).result
    expect(known.nextHero.descent).toEqual({ depth: 4, best: 6, streak: 0 })
    expect(v33.descent!.narrative.down.some((line) => known.event!.summary.includes(line.replace('{n}', '4')))).toBe(true)
    // Short of ten, a clean win only counts.
    const counting = near({ depth: 3, best: 3, streak: 4 })
    const counted = seedFor(counting.hero, counting.inventory, (r) => clean(r, counting.hero)).result
    expect(counted.nextHero.descent).toEqual({ depth: 3, best: 3, streak: 5 })
    // A hero's first fight there starts the count at B1.
    const fresh = hero(v33, 40, 'sub_basement')
    expect(seedFor(fresh.hero, fresh.inventory, (r) => clean(r, fresh.hero)).result.nextHero.descent).toEqual({ depth: 1, best: 1, streak: 1 })
  })

  it('goes a level back up after a costly win, a retreat or a knockout, never above B1, keeping the best', () => {
    const deep = (depth: number, level = 36) => hero(v33, level, 'sub_basement', { descent: { depth, best: Math.max(depth, 9), streak: 7 } })
    const { hero: h, inventory } = deep(9)
    const costly = seedFor(h, inventory, (r) => ordinary(r) && combat(r)!.outcome === 'victory' && cost(r) * 100 > maxHp(h.level) * 25).result
    expect(costly.nextHero.descent).toEqual({ depth: 8, best: 9, streak: 0 })
    expect(v33.descent!.narrative.up.some((line) => costly.event!.summary.includes(line.replace('{n}', '8')))).toBe(true)
    // A knockout: the hero at low HP deep down.
    const weak = { ...deep(12).hero, hp: 160 }
    const ko = seedFor(weak, inventory, (r) => r.metrics.deaths === 1).result
    expect(ko.nextHero.status).toBe('dead')
    expect(ko.nextHero.descent).toEqual({ depth: 11, best: 12, streak: 0 })
    // A retreat: six rounds without a kill, far below where this hero belongs.
    const stuck = deep(40, 36)
    const retreat = seedFor(stuck.hero, stuck.inventory, (r) => ordinary(r) && combat(r)!.outcome === 'retreat')
    expect(retreat.result.nextHero.descent).toEqual({ depth: 39, best: 40, streak: 0 })
    // At B1 a hard fight resets the count and the depth stays B1, with no line.
    const top = hero(v33, 36, 'sub_basement', { descent: { depth: 1, best: 4, streak: 6 } })
    const hard = seedFor(top.hero, top.inventory, (r) => ordinary(r) && combat(r)!.outcome === 'victory' && cost(r) * 100 > maxHp(36) * 25).result
    expect(hard.nextHero.descent).toEqual({ depth: 1, best: 4, streak: 0 })
    expect(v33.descent!.narrative.up.some((line) => hard.event!.summary.includes(line.replace('{n}', '1')))).toBe(false)
  })

  it('leaves the depth alone off the floor and on a dug-in elite, so a hero resumes where it left', () => {
    const descent = { depth: 6, best: 8, streak: 3 }
    // Travel out and back: depart, arrive, depart, arrive.
    let { hero: h, inventory } = hero(v33, 40, 'sub_basement', { descent, status: 'travelling', targetBiomeId: 'vault', arriveAtTick: 1 })
    let r = run(h, inventory, 1, 1, v33)
    expect(r.nextHero.biomeId).toBe('vault')
    expect(r.nextHero.descent).toEqual(descent)
    // Fights on the Vault do not touch it either.
    for (let seed = 0; seed < 200; seed += 1) expect(run(r.nextHero, inventory, 500, seed, v33).nextHero.descent).toEqual(descent)
    h = { ...r.nextHero, status: 'travelling', targetBiomeId: 'sub_basement', arriveAtTick: 2 }
    r = run(h, inventory, 2, 2, v33)
    expect(r.nextHero.biomeId).toBe('sub_basement')
    expect(r.nextHero.descent).toEqual(descent)
    // A standoff tick that the hero steps back from changes nothing on the stairs.
    const back = hero(v33, 40, 'sub_basement', { descent })
    const dug = seedFor(back.hero, back.inventory, (x) => combat(x)?.standoff === 'dug_in').result
    expect(dug.nextHero.descent).toEqual(descent)
  })

  it('never lets the best fall or the depth move more than one level a tick, over a long run', { timeout: 60_000 }, () => {
    let { hero: h, inventory } = hero(v33, 40, 'sub_basement')
    let moved = 0
    let bests = 0
    for (let tick = 1; tick <= 3000; tick += 1) {
      const r = run(h, inventory, tick, tick * 7 + 3, v33)
      const before = h.descent ?? { depth: 1, best: 1, streak: 0 }
      const after = r.nextHero.descent ?? before
      expect(after.depth).toBeGreaterThanOrEqual(1)
      expect(after.best).toBeGreaterThanOrEqual(before.best)
      expect(after.best).toBeGreaterThanOrEqual(after.depth)
      expect(Math.abs(after.depth - before.depth)).toBeLessThanOrEqual(1)
      if (after.depth !== before.depth) moved += 1
      if (after.best > before.best) bests += 1
      h = r.nextHero.status === 'dead' ? { ...r.nextHero, status: 'exploring', hp: maxHp(40), biomeId: 'sub_basement' } : r.nextHero
      // The pouch stays full so the run is about the stairs, not about potions.
      delete (h as { reviveAtTick?: number }).reviveAtTick
    }
    expect(moved).toBeGreaterThan(5)
    expect(bests).toBeGreaterThan(1)
  })

  it('rejects a broken depth, and a catalog without the rule carries a stored one untouched', () => {
    const at = (descent: Descent, content: ContentCatalog = v33, biomeId = 'vault') => {
      const { hero: h, inventory } = hero(content, 40, biomeId, { descent })
      return () => run(h, inventory, 500, 1, content)
    }
    for (const bad of [{ depth: 0, best: 1, streak: 0 }, { depth: 5, best: 4, streak: 0 }, { depth: 2, best: 2, streak: -1 }, { depth: 2.5, best: 3, streak: 0 }, { depth: 2, best: 2, streak: 10 }]) {
      expect(at(bad)).toThrow(SimulationInvariantError)
    }
    // Under v32 a streak past v33's ten is no business of the catalog's, and the state rides through every tick.
    const stored = { depth: 7, best: 9, streak: 12 }
    for (let seed = 0; seed < 300; seed += 1) {
      const { hero: h, inventory } = hero(v32, 40, 'vault', { descent: stored })
      const withDepth = run(h, inventory, 500, seed, v32)
      expect(withDepth.nextHero.descent).toBe(h.descent)
      const { descent: _d, ...without } = h
      const { descent: _e, ...next } = withDepth.nextHero
      expect(plain({ ...withDepth, nextHero: next as HeroState })).toEqual(plain(run(without as HeroState, inventory, 500, seed, v32)))
    }
  })

  it('writes every Sub-basement line in the game voice and in all seven languages', { timeout: 60_000 }, () => {
    const summaries = new Set<string>()
    let { hero: h, inventory } = hero(v33, 40, 'sub_basement')
    for (let tick = 1; tick <= 2500; tick += 1) {
      const r = run(h, inventory, tick, tick * 13 + 5, v33)
      if (r.event) summaries.add(r.event.summary)
      for (const extra of r.extraEvents ?? []) summaries.add(extra.summary)
      h = r.nextHero.status === 'dead' ? { ...r.nextHero, status: 'exploring', hp: maxHp(40), biomeId: 'sub_basement' } : r.nextHero
      delete (h as { reviveAtTick?: number }).reviveAtTick
    }
    const depthLines = [...summaries].filter((s) => / B\d+[.,]/.test(s))
    expect(depthLines.length).toBeGreaterThan(5)
    for (const locale of LOCALES) {
      const t = contentTranslator(locale)
      expect([...summaries].filter((s) => t.story(s) === null), locale).toEqual([])
      for (const line of depthLines) expect(t.story(line), locale).toMatch(/B\d+/)
      for (const text of [...Object.values(v33.lore!.biomes), ...Object.values(v33.lore!.monsters)]) expect(t.text(text), `${locale}: ${text}`).not.toBe(text)
      for (const rung of v33.career!.rungs.filter((r) => ['sub_basement_win', 'depth_5', 'depth_10'].includes(r.id))) {
        expect(t.text(rung.title), locale).not.toBe(rung.title)
        expect(t.text(rung.blurb), locale).not.toBe(rung.blurb)
      }
      for (const def of ACHIEVEMENTS.filter((a) => a.family === 'depth')) expect(t.text(achievementGoal(def, v33)), locale).not.toContain('Reach')
    }
  })

  it('puts the career goals after "Reach level 36" and among the goals after +3, with a best-depth predicate', () => {
    expect(ids(v33)).toEqual(ids(v32).flatMap((id) => (id === 'level_36' ? ['level_36', 'sub_basement_win'] : id === 'level_40' ? ['level_40', 'depth_5'] : id === 'level_45' ? ['level_45', 'depth_10'] : [id])))
    expect(index(v33, 'depth_5')).toBeGreaterThan(index(v33, 'reinforce_3'))
    expect(v33.career!.rungs[index(v33, 'level_36')]!.blurb).toBe('The Sub-basement opens at level 36.')
    expect(v33.career!.rungs[index(v33, 'sub_basement_win')]).toMatchObject({ predicate: { kind: 'biomeWin', biomeId: 'sub_basement' }, gold: 300, companion: true })
    expect(v33.career!.rungs[index(v33, 'depth_5')]).toMatchObject({ title: 'Reach B5', predicate: { kind: 'depth', atLeast: 5 } })
    expect(v33.career!.rungs[index(v33, 'depth_10')]).toMatchObject({ title: 'Reach B10', predicate: { kind: 'depth', atLeast: 10 } })
    const fresh = starterHero('hero1', v33, 0)
    const predicate = (id: string) => v33.career!.rungs.find((r) => r.id === id)!.predicate
    expect(measureRung(predicate('depth_5'), fresh, v33)).toEqual({ value: 0, target: 5 })
    expect(measureRung(predicate('depth_5'), { ...fresh, descent: { depth: 2, best: 7, streak: 0 } }, v33)).toEqual({ value: 7, target: 5 })
    expect(measureRung(predicate('vault_win'), { ...fresh, counters: { ...fresh.counters, monsterWins: { express_lift: 1 } } }, v33)).toEqual({ value: 1, target: 1 })
  })

  it('remaps the ladder from v30, production\'s switch: every new goal after +3 is ahead of every hero, so nobody misses one', () => {
    const from = v30.career!
    const to = v33.career!
    const after = ids(v33).slice(index(v33, 'reinforce_3') + 1)
    expect(after).toEqual(['elites_25', 'level_36', 'sub_basement_win', 'reinforce_4', 'steamer_trunk', 'level_40', 'depth_5', 'standoffs_3', 'reinforce_5', 'level_45', 'depth_10', 'tasks_250', 'stationery_cupboard', 'reinforce_6', 'level_50'])
    // v30's ladder ends at +3; a hero on it or past its end lands on +3 or "Beat 25 elites" at the latest, so it walks
    // every goal after them in order, the Sub-basement's three among them.
    for (const rung of [index(v30, 'reinforce_3'), from.rungs.length]) {
      for (const open of [['reinforce_3', ...after], after]) expect(remapRung(from, to, rung, unmet(open))).toBeLessThanOrEqual(index(v33, 'elites_25'))
    }
    expect(remapRung(from, to, index(v30, 'reinforce_3'), unmet(['reinforce_3', ...after]))).toBe(index(v33, 'reinforce_3'))
    for (const id of ['first_win', 'level_24', 'boiler_win']) expect(remapRung(from, to, index(v30, id), unmet([id]))).toBe(index(v33, id))
  })

  it('remaps the ladder from v32: a hero on level 36, 40 or 45 or before meets the new goal after it; one already past a goal keeps its place', () => {
    const from = v32.career!
    const to = v33.career!
    // On or before each goal the new one follows: the pointer keeps its rung, and the new rung comes next in the ladder.
    for (const id of ['elites_25', 'level_36', 'level_40', 'level_45']) expect(remapRung(from, to, index(v32, id), unmet([id]))).toBe(index(v33, id))
    // Already past level 36 and on "Reinforce to +4": the floor goal was inserted right before it, so it comes first (D135).
    expect(remapRung(from, to, index(v32, 'reinforce_4'), unmet(['sub_basement_win', 'reinforce_4']))).toBe(index(v33, 'sub_basement_win'))
    expect(remapRung(from, to, index(v32, 'standoffs_3'), unmet(['depth_5', 'standoffs_3']))).toBe(index(v33, 'depth_5'))
    expect(remapRung(from, to, index(v32, 'tasks_250'), unmet(['depth_10', 'tasks_250']))).toBe(index(v33, 'depth_10'))
    // Further along than the goal right after the insert: the insert rule does not reach back, so that goal stays behind.
    const missed = remapRung(from, to, index(v32, 'level_40'), unmet(['sub_basement_win', 'level_40']))
    expect(missed).toBe(index(v33, 'level_40'))
    expect(missed).toBeGreaterThan(index(v33, 'sub_basement_win'))
    // Past the end of v32's ladder: lands past the end of v33's too, so the two depth goals are not offered.
    expect(remapRung(from, to, from.rungs.length, unmet(['depth_10']))).toBe(to.rungs.length)
    // Rolling back, a hero on a new goal lands on the goal after it.
    expect(remapRung(to, from, index(v33, 'sub_basement_win'))).toBe(index(v32, 'reinforce_4'))
    expect(remapRung(to, from, index(v33, 'depth_5'))).toBe(index(v32, 'standoffs_3'))
  })

  it('appends four monster families, a floor badge and a Depth family as catalog version 16, and measures depth for Within reach', () => {
    expect(ACHIEVEMENTS_VERSION).toBe(16)
    const families = ACHIEVEMENT_FAMILIES.map((f) => f.id)
    expect(families.slice(-6)).toEqual(['slay_swivel_chair', 'slay_fax_banshee', 'slay_fire_drill', 'slay_express_lift', 'floor_cleared_8', 'depth'])
    expect(ACHIEVEMENTS.filter((a) => a.family === 'depth').map((a) => a.predicate)).toEqual([5, 10, 15, 20, 30].map((atLeast) => ({ kind: 'depth', atLeast })))
    expect(ACHIEVEMENTS.find((a) => a.id === 'floor_cleared_8')?.predicate).toEqual({ kind: 'biomeMonsters', biomeId: 'sub_basement', atLeast: 25 })
    const fresh = starterHero('hero1', v33, 0)
    const state = (bestDepth: number | undefined, level = 40): AchievementState => ({ level, bagCapacity: fresh.bagCapacity, counters: fresh.counters, keepsakeTotal: 0, ...(bestDepth === undefined ? {} : { bestDepth }) })
    expect(measure({ kind: 'depth', atLeast: 10 }, state(7), v33)).toEqual({ value: 7, target: 10 })
    expect(measure({ kind: 'depth', atLeast: 5 }, state(undefined), v33)).toEqual({ value: 0, target: 5 })
    // Within reach: B7 with B5 earned reads 7/10, and a hero below level 36 is not shown it.
    const near = withinReach(state(7), v33, new Set(['depth_1']), 50).find((entry) => entry.def.family === 'depth')
    expect(near).toMatchObject({ value: 7, target: 10, def: { id: 'depth_2' } })
    expect(withinReach(state(3, 30), v33, new Set(), 50).some((entry) => entry.def.family === 'depth')).toBe(false)
    expect(achievementGoal(ACHIEVEMENTS.find((a) => a.id === 'depth_2')!, v33)).toBe('Reach B10 in the Sub-basement')
  })
})

describe('the depth on the device (D254)', () => {
  const NOW = Date.UTC(2026, 10, 28, 8, 20)
  const input: PayloadInput = {
    now: NOW,
    world: { currentTick: 1, lastCompletedTick: 1, lastCompletedAt: NOW - 60_000, createdAt: NOW - 3_600_000, ticksPaused: false, maintenanceMode: false },
    ownerAlias: 'Ana',
    timezone: 'UTC',
    hero: { name: 'Baz', level: 40, xp: 0, hp: 500, gold: 0, status: 'exploring', biomeId: 'sub_basement', lastTick: 0, quarantined: false, descent: { depth: 7 } },
    weaponName: null,
    armorName: null,
    weaponAttack: 0,
    armorDefense: 0,
    potions: 3,
    bagUsed: 0,
    bagCapacity: 30,
    heldItemName: null,
    logs: [{ at: NOW - 60_000, kind: 'combat', summary: 'Beat a [[Fire Drill]] under a bare bulb. +240 XP, +30 gold. Took the stairs down to B7.' }],
    instanceName: 'Desk Crawler',
    content: v33,
    spriteBaseUrl: null,
    artBaseUrl: 'https://art.test',
    latestEvent: null,
    ranking: null,
  }
  const view = (p: unknown) => p as { status_label: string; biome_name: string; log: { n: string }[] }

  it('adds the depth to the floor name in the status line and the area name, in English, German and Polish', () => {
    expect(view(buildPayload(input))).toMatchObject({ status_label: 'Exploring the [[Sub-basement B7]]', biome_name: 'Sub-basement B7' })
    expect(view(buildPayload({ ...input, locale: 'de' }))).toMatchObject({ status_label: 'Erkundet den [[Tiefkeller B7]]', biome_name: 'Tiefkeller B7' })
    expect(view(buildPayload({ ...input, locale: 'pl' })).status_label).toContain('[[Podziemie B7]]')
    expect(view(buildPayload({ ...input, locale: 'fr' })).status_label).toContain('[[Sous-sol B7]]')
    // Resting there, and on the way back down, the tag rides along; anywhere else, and before the first fight, it reads as before.
    expect(view(buildPayload({ ...input, hero: { ...input.hero!, status: 'resting' } })).status_label).toContain('[[Sub-basement B7]]')
    expect(view(buildPayload({ ...input, hero: { ...input.hero!, status: 'travelling', biomeId: 'office_cubicles', targetBiomeId: 'sub_basement', arriveAtTick: 3 } })).status_label).toContain('[[Sub-basement B7]]')
    expect(view(buildPayload({ ...input, hero: { ...input.hero!, biomeId: 'vault' } }))).toMatchObject({ status_label: 'Exploring the [[Vault]]', biome_name: 'Vault' })
    const { descent: _d, ...noDepth } = input.hero!
    expect(view(buildPayload({ ...input, hero: noDepth })).biome_name).toBe('Sub-basement B1')
  })

  it('tells the descent in the log in every language', () => {
    expect(view(buildPayload({ ...input, locale: 'de' })).log[0]!.n).toContain('B7')
    expect(view(buildPayload({ ...input, locale: 'pl' })).log[0]!.n).toContain('B7')
    expect(view(buildPayload({ ...input, locale: 'en' })).log[0]!.n).toContain('Took the stairs down to B7.')
  })
})
