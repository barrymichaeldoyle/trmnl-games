import { describe, expect, it } from 'vitest'
import { catalogs } from '@trmnl-games/desk-crawler/content'
import { ACHIEVEMENT_FAMILIES, ACHIEVEMENTS, ACHIEVEMENTS_VERSION } from '@trmnl-games/desk-crawler/content/achievements'
import { validateCatalog } from '@trmnl-games/desk-crawler/content/validate'
import { gearTierOf, loreProblems, topGearTier } from '@trmnl-games/desk-crawler/sim/core/biomes'
import { liveRung, measureRung, remapRung } from '@trmnl-games/desk-crawler/sim/core/career'
import { simulateHero, SIMULATION_VERSION } from '@trmnl-games/desk-crawler/sim/core/simulate'
import { starterHero, starterKit } from '@trmnl-games/desk-crawler/sim/core/starter'
import { cumulativeXpToReach, maxHp } from '@trmnl-games/desk-crawler/sim/core/stats'
import type { ContentCatalog, HeroState, ItemSnapshot, SimulationResult, StreamSeeds } from '@trmnl-games/desk-crawler/sim/core/types'
import { applyStep, itemProblems, nextStep, workbenchSuffix } from '@trmnl-games/desk-crawler/sim/core/workbench'
import { seeds, withId } from './helpers'

const v30 = catalogs.v30
const v31 = catalogs.v31
const v32 = catalogs.v32
const EPOCH = Date.UTC(2026, 10, 27)
const QUARTER = 15 * 60 * 1000
const allStreams = (n: number): StreamSeeds => ({ ...seeds(n), quest: (n * 1597334677 + 11) >>> 0, raid: (n * 2246822519 + 7) >>> 0 })

/** A hero at `level` in `biomeId`, wearing the common tier-4 pair, with a pouch of healing potions. */
function hero(content: ContentCatalog, level: number, biomeId: string, overrides: Partial<HeroState> = {}): { hero: HeroState; inventory: ItemSnapshot[] } {
  const kit = starterKit(content)
  const tier4 = (templateId: string, kind: 'weapon' | 'armor', id: string): ItemSnapshot => {
    const stats = content.gearTiers[4]!
    return { id, templateId, contentVersion: content.contentVersion, kind, name: content.gearTemplates.find((t) => t.id === templateId)!.name, rarity: 'common', requiredLevel: stats.requiredLevel, attack: kind === 'weapon' ? stats.weaponAttack : 0, defense: kind === 'armor' ? stats.armorDefense : 0, saleValue: stats.saleValue, quantity: 1 }
  }
  const inventory = [tier4('furnace_poker', 'weapon', 'i000'), tier4('fire_blanket_cloak', 'armor', 'i001'), withId({ ...kit.potions, quantity: 10 }, 'i999')]
  const base = starterHero('hero1', content, 0)
  return { hero: { ...base, level, hp: maxHp(level), lifetimeXp: cumulativeXpToReach(level, content), biomeId, weaponId: 'i000', armorId: 'i001', gold: 500, ...overrides }, inventory }
}

const run = (h: HeroState, inventory: readonly ItemSnapshot[], tick: number, seed: number, content: ContentCatalog) =>
  simulateHero({ hero: h, inventory, tick, content, simulationVersion: SIMULATION_VERSION, streams: allStreams(seed), tickAt: EPOCH + tick * QUARTER })

/** A result with the catalog version, the one field a v32 tick changes when nothing of the Vault is involved, written as v31. */
const asV31 = (result: SimulationResult) => JSON.parse(JSON.stringify(result).replaceAll('"v32"', '"v31"')) as SimulationResult
const plain = (result: SimulationResult) => JSON.parse(JSON.stringify(result)) as SimulationResult
const dugIn = (result: SimulationResult) => result.event?.detail.outcome.variant === 'combat' && result.event.detail.outcome.standoff === 'dug_in'

const ids = (content: ContentCatalog) => content.career!.rungs.map((r) => r.id)
const index = (content: ContentCatalog, id: string) => ids(content).indexOf(id)
const unmet = (open: string[]) => (rung: { id: string }) => open.includes(rung.id)

describe('the Vault (D252, content v32)', () => {
  it('is a valid catalog of seven floors, twenty-eight monsters and a fifth gear tier the new floor drops', () => {
    expect(validateCatalog(v32)).toEqual([])
    expect(loreProblems(v32)).toEqual([])
    expect(v32.biomes.map((b) => [b.id, b.unlockLevel, b.tier, gearTierOf(b)])).toEqual([
      ['office_cubicles', 1, 1, 1],
      ['server_room', 4, 2, 2],
      ['cafeteria_depths', 8, 3, 3],
      ['archive', 12, 4, 3],
      ['parking_garage', 16, 5, 3],
      ['boiler_room', 20, 6, 4],
      ['vault', 28, 7, 5],
    ])
    expect(v32.monsters).toHaveLength(28)
    expect(v32.monsters.slice(0, 24)).toEqual(v31.monsters)
    expect(topGearTier(v32)).toBe(5)
    expect(topGearTier(v31)).toBe(4)
    expect(v32.gearTiers[5]).toEqual({ weaponAttack: 25, armorDefense: 20, requiredLevel: 28, saleValue: 96 })
    expect(v32.gearTemplates.filter((t) => t.tier === 5).map((t) => t.id)).toEqual(['bill_spike', 'vault_key', 'pinstripe_mail', 'strongbox_plate'])
    const vault = v32.biomes[6]!
    expect(vault.monsterIds).toEqual(['ledger_moth', 'time_lock', 'bearer_bond', 'silent_partner'])
    for (const id of vault.monsterIds) {
      expect(v32.monsters.find((m) => m.id === id)?.tier).toBe(7)
      expect(v32.todo!.monsterPlurals[id]).toBeDefined()
      expect(v32.narrative.monsters[id]?.victory.length).toBeGreaterThanOrEqual(2)
      expect(v32.lore!.monsters[id]).toBeDefined()
    }
    expect(v32.lore!.biomes.vault).toBeDefined()
    // The Boiler Room's potion share (D222), its own potion weights, to-do pay and dug-in lines.
    expect(vault.lootWeights).toEqual(v32.biomes[5]!.lootWeights)
    expect(v32.potions!.dropWeightsByTier[7]).toEqual({ minor: 0, healing: 15, major: 85 })
    expect(v32.todo!.rewardByTier[7]).toBe(75)
    expect(v32.standoff!.narrative.dugIn.vault).toHaveLength(3)
    expect(v32.standoff!.narrative.won.vault).toHaveLength(3)
    // XP is about 1.27 times the Boiler Room's, not the 1.5 times each earlier floor took over the one above it (D251's curve).
    const meanXp = (biomeId: string) => {
      const monsters = v32.biomes.find((b) => b.id === biomeId)!.monsterIds.map((id) => v32.monsters.find((m) => m.id === id)!)
      return monsters.reduce((sum, m) => sum + (m.xp.min + m.xp.max) / 2, 0) / monsters.length
    }
    expect(meanXp('vault') / meanXp('boiler_room')).toBeGreaterThan(1.2)
    expect(meanXp('vault') / meanXp('boiler_room')).toBeLessThan(1.3)
    expect(meanXp('boiler_room') / meanXp('parking_garage')).toBeGreaterThan(1.45)
    // The ladder: one rung right after "Reach level 28", which names the floor; nothing else moves or changes.
    expect(ids(v32)).toEqual(ids(v31).flatMap((id) => (id === 'level_28' ? ['level_28', 'vault_win'] : [id])))
    expect(v32.career!.rungs[index(v32, 'level_28')]!.blurb).toBe('The Vault opens at level 28.')
    expect(v32.career!.rungs[index(v32, 'vault_win')]).toMatchObject({ predicate: { kind: 'biomeWin', biomeId: 'vault' }, gold: 250, companion: true })
    expect(v32.career!.rungs.filter((r) => r.id !== 'level_28' && r.id !== 'vault_win')).toEqual(v31.career!.rungs.filter((r) => r.id !== 'level_28'))
    // Everything a catalog carries besides the floor's own slices is v31's.
    expect(v32.levelCurve).toEqual(v31.levelCurve)
    expect(v32.constants).toEqual(v31.constants)
    expect(v32.unlocks).toEqual(v31.unlocks)
  })

  it('drops tier-5 gear at required level 28 and tier-7 potions in the Vault', () => {
    const { hero: h, inventory } = hero(v32, 28, 'vault')
    let gear = 0
    const potions: Record<string, number> = {}
    for (let seed = 1; seed <= 400; seed += 1) {
      const result = run(h, inventory, seed, seed, v32)
      for (const change of result.itemChanges) {
        if (change.type === 'potion_increment') potions.healing_potion = (potions.healing_potion ?? 0) + 1
        if (change.type !== 'create') continue
        if (change.item.kind === 'weapon' || change.item.kind === 'armor') {
          gear += 1
          expect(v32.gearTemplates.find((t) => t.id === change.item.templateId)?.tier).toBe(5)
          expect(change.item.requiredLevel).toBe(28)
        }
        if (change.item.kind === 'potion') potions[change.item.templateId] = (potions[change.item.templateId] ?? 0) + 1
      }
      if (result.event?.detail.outcome.variant === 'combat') expect(v32.biomes[6]!.monsterIds).toContain(result.event.detail.outcome.monsterId)
    }
    expect(gear).toBeGreaterThan(5)
    expect(potions.major_potion ?? 0).toBeGreaterThan(potions.healing_potion!)
    expect(potions.minor_potion ?? 0).toBe(0)
  })

  it('changes nothing below level 28 on a floor above the Boiler Room: a Garage hero replays v31 tick for tick, dug-in elites included', { timeout: 60_000 }, () => {
    let a = hero(v31, 18, 'parking_garage')
    let b = hero(v32, 18, 'parking_garage')
    for (let tick = 1; tick <= 400; tick += 1) {
      const ra = run(a.hero, a.inventory, tick, tick, v31)
      const rb = run(b.hero, b.inventory, tick, tick, v32)
      // Level 28 is where the floors differ: v32 announces the Vault.
      if (ra.nextHero.level >= 28) break
      expect(rb.event?.summary).toBe(ra.event?.summary)
      expect(rb.itemChanges).toEqual(ra.itemChanges.map((change) => (change.type === 'create' ? { ...change, item: { ...change.item, contentVersion: 'v32' } } : change)))
      expect(rb.nextHero).toEqual(ra.nextHero)
      a = { hero: ra.nextHero, inventory: a.inventory }
      b = { hero: rb.nextHero, inventory: b.inventory }
    }
    expect(a.hero.level).toBeGreaterThan(18)
    // Every single tick too, over enough seeds to dig elites in on tiers 3 to 5: the rule's own 12%, 1,000% and 180%.
    for (const [level, biomeId] of [[12, 'cafeteria_depths'], [14, 'archive'], [18, 'parking_garage']] as const) {
      const from = hero(v31, level, biomeId)
      let dug = 0
      for (let seed = 0; seed < 6000; seed += 1) {
        const before = run(from.hero, from.inventory, 500, seed, v31)
        expect(asV31(run(from.hero, from.inventory, 500, seed, v32))).toEqual(plain(before))
        if (dugIn(before)) {
          dug += 1
          expect(before.nextHero.standoff?.maxHp).toBe(v31.monsters.find((m) => m.id === before.nextHero.standoff!.monsterId)!.hp * 10)
        }
      }
      expect(dug).toBeGreaterThan(0)
    }
  })

  it('changes only the dug-in elites on the Boiler Room below level 28: same draw, 18% against 12%, 800% HP', { timeout: 60_000 }, () => {
    const from = hero(v31, 24, 'boiler_room')
    let elites = 0
    let before = 0
    let after = 0
    for (let seed = 0; seed < 20_000; seed += 1) {
      const ra = run(from.hero, from.inventory, 500, seed, v31)
      const rb = run(from.hero, from.inventory, 500, seed, v32)
      const outcome = rb.event?.detail.outcome
      if (outcome?.variant === 'combat' && outcome.elite) elites += 1
      if (dugIn(ra)) before += 1
      if (dugIn(rb)) {
        after += 1
        const standoff = rb.nextHero.standoff ?? { monsterId: outcome?.variant === 'combat' ? outcome.monsterId : '', maxHp: outcome?.variant === 'combat' ? outcome.monsterHpMax : undefined }
        expect(standoff.maxHp).toBe(v32.monsters.find((m) => m.id === standoff.monsterId)!.hp * 8)
      } else {
        // The draw is D163's own, so an elite that dug in under v31 digs in under v32, and a tick with no dig-in is v31's.
        expect(dugIn(ra)).toBe(false)
        expect(asV31(rb)).toEqual(plain(ra))
      }
    }
    expect(before).toBeGreaterThan(10)
    // 18% of elites against v31's 12%: about one and a half times the dig-ins (these seeds read 39 against 28 of 267 elites).
    expect(after / elites).toBeGreaterThan(0.1)
    expect(after / elites).toBeLessThan(0.24)
    expect(after / before).toBeGreaterThan(1.2)
    expect(after / before).toBeLessThan(1.9)
  })

  it('gives tiers 6 and 7 their own dug-in numbers and leaves the rule for every other tier', { timeout: 60_000 }, () => {
    const { byTier, narrative: _n, ...rule } = v32.standoff!
    const { narrative: _m, ...old } = v31.standoff!
    expect(rule).toEqual(old)
    expect(v31.standoff!.byTier).toBeUndefined()
    expect(byTier).toEqual({ 6: { digInPct: 18, hpMultiplierPct: 800, attackPct: 155 }, 7: { digInPct: 18, hpMultiplierPct: 800, attackPct: 155 } })
    expect(v32.standoff).toMatchObject({ digInPct: 12, hpMultiplierPct: 1000, attackPct: 180, minLevel: 12, minBiomeTier: 3 })
    // A Vault elite digs in at 800% of its HP and hits at 155%: softer than the same catalog without the tier's numbers.
    const plainRule: ContentCatalog = { ...v32, standoff: { ...rule, narrative: v32.standoff!.narrative } }
    const from = hero(v32, 28, 'vault')
    let seen = 0
    for (let seed = 0; seed < 20_000 && seen < 5; seed += 1) {
      const hard = run(from.hero, from.inventory, 500, seed, plainRule)
      if (!dugIn(hard)) continue
      const soft = run(from.hero, from.inventory, 500, seed, v32)
      expect(dugIn(soft)).toBe(true)
      seen += 1
      const monster = v32.monsters.find((m) => m.id === hard.nextHero.standoff?.monsterId || (hard.event?.detail.outcome.variant === 'combat' && m.id === hard.event.detail.outcome.monsterId))!
      const max = (result: SimulationResult) => (result.event?.detail.outcome.variant === 'combat' ? result.event.detail.outcome.monsterHpMax : undefined)
      expect(max(hard)).toBe(monster.hp * 10)
      expect(max(soft)).toBe(monster.hp * 8)
      const taken = (result: SimulationResult) => (result.event?.detail.outcome.variant === 'combat' ? Math.max(...result.event.detail.outcome.rounds.map((round) => round.monsterDamage)) : 0)
      expect(taken(soft)).toBeLessThan(taken(hard))
    }
    expect(seen).toBe(5)
    // The validator holds a tier's numbers to the rule's bounds and to a floor an elite can dig in on.
    const withTier = (tier: number, own: object): ContentCatalog => ({ ...v32, standoff: { ...v32.standoff!, byTier: { [tier]: own } } })
    expect(validateCatalog(withTier(7, { digInPct: 60 }))).toContain('dig-in chance for tier 7 must be 1–50%')
    expect(validateCatalog(withTier(7, { hpMultiplierPct: 100 }))).toContain('a dug-in elite on tier 7 needs more HP than a one-tick elite')
    expect(validateCatalog(withTier(7, { attackPct: 50 }))).toContain("a dug-in elite on tier 7 hits at 100–300% of the monster's attack")
    expect(validateCatalog(withTier(9, { digInPct: 20 }))).toContain('standoff numbers for tier 9 name no floor where an elite can dig in')
    expect(validateCatalog(withTier(1, { digInPct: 20 }))).toContain('standoff numbers for tier 1 name no floor where an elite can dig in')
  })

  it('offers Mk V only from level 28, reinforces Mk IV below it, and carries reinforcement up with the tier', () => {
    const mk4 = (reinforced: number): ItemSnapshot => ({ id: 'w', templateId: 'furnace_poker', contentVersion: 'v31', kind: 'weapon', name: 'Furnace Poker', rarity: 'common', requiredLevel: 20, attack: 19 + reinforced, defense: 0, saleValue: 48, quantity: 1, tier: 4, reinforced })
    expect(v32.workbench!.steps.filter((step) => step.kind === 'tier').map((step) => (step.kind === 'tier' ? [step.toTier, step.gold] : []))).toEqual([...v31.workbench!.steps.filter((step) => step.kind === 'tier').map((step) => (step.kind === 'tier' ? [step.toTier, step.gold] : [])), [5, 6000]])
    expect(v32.workbench!.steps.filter((step) => step.kind === 'reinforce')).toEqual(v31.workbench!.steps.filter((step) => step.kind === 'reinforce'))
    expect(v32.workbench!.reinforceFromTier).toBe(3)
    // Below level 28 the hero cannot equip Mk V, so a Mk IV piece reinforces exactly as it does under v31.
    for (const [reinforced, level] of [[0, 20], [2, 24], [3, 27], [5, 27]] as const) expect(nextStep(v32, mk4(reinforced), level)).toEqual(nextStep(v31, mk4(reinforced), level))
    expect(nextStep(v32, mk4(3), 27)).toMatchObject({ kind: 'reinforce', to: 4 })
    expect(nextStep(v32, mk4(6), 27)).toBeUndefined()
    // A Mk III piece below level 20 still reinforces at Mk III, and at level 20 to 27 its step is Mk IV.
    const mk3: ItemSnapshot = { id: 'h', templateId: 'spork_halberd', contentVersion: 'v30', kind: 'weapon', name: 'Spork Halberd', rarity: 'common', requiredLevel: 8, attack: 13, defense: 0, saleValue: 24, quantity: 1, tier: 3, reinforced: 1 }
    expect(nextStep(v32, mk3, 19)).toMatchObject({ kind: 'reinforce', to: 2 })
    expect(nextStep(v32, mk3, 24)).toMatchObject({ kind: 'tier', toTier: 4 })
    // From level 28 the tier step is next, and it keeps the reinforcement: Mk IV +6 becomes Mk V +6.
    const step = nextStep(v32, mk4(6), 28)!
    expect(step).toMatchObject({ kind: 'tier', toTier: 5, gold: 6000, materials: { scrap: 16, parts: 10, components: 4 } })
    const raised = applyStep(v32, mk4(6), step)
    expect(raised).toMatchObject({ tier: 5, reinforced: 6, attack: 25 + 1 + 6, requiredLevel: 28, saleValue: 96, contentVersion: 'v32' })
    expect(workbenchSuffix(v32, raised)).toBe('Mk V +6')
    expect(itemProblems(v32, raised)).toBeUndefined()
    expect(nextStep(v32, raised, 40)).toBeUndefined()
    // A Mk IV +2 raised at level 28 continues reinforcing at Mk V.
    const partly = applyStep(v32, mk4(2), nextStep(v32, mk4(2), 28)!)
    expect(nextStep(v32, partly, 28)).toMatchObject({ kind: 'reinforce', to: 3 })
    // Gear reinforced under v31 is still whole under v32, and a found tier-5 piece carries no suffix.
    expect(itemProblems(v32, mk4(6))).toBeUndefined()
    expect(workbenchSuffix(v32, { templateId: 'vault_key', requiredLevel: 28, kind: 'weapon' })).toBe('')
  })

  it('remaps the ladder from v30, production\'s switch: a hero on +3 or past the end meets the first unmet of level 28, the Vault, 100 tasks and level 32', () => {
    const from = v30.career!
    const to = v32.career!
    const onPlus3 = index(v30, 'reinforce_3')
    expect(ids(v32).slice(index(v32, 'boiler_win'), index(v32, 'elites_25'))).toEqual(['boiler_win', 'level_28', 'vault_win', 'tasks_100', 'level_32', 'reinforce_3'])
    for (const rung of [onPlus3, from.rungs.length]) {
      // Level 27: level 28 first. Level 28 or more, no Vault win (nobody has one at the switch): the Vault goal.
      expect(remapRung(from, to, rung, unmet(['level_28', 'vault_win', 'tasks_100', 'level_32', 'reinforce_3', 'elites_25']))).toBe(index(v32, 'level_28'))
      expect(remapRung(from, to, rung, unmet(['vault_win', 'tasks_100', 'level_32', 'reinforce_3', 'elites_25']))).toBe(index(v32, 'vault_win'))
      expect(remapRung(from, to, rung, unmet(['vault_win', 'reinforce_3', 'elites_25']))).toBe(index(v32, 'vault_win'))
      // A hero with a Vault win could only come from a rollback: then 100 tasks, then level 32.
      expect(remapRung(from, to, rung, unmet(['tasks_100', 'level_32', 'reinforce_3', 'elites_25']))).toBe(index(v32, 'tasks_100'))
      expect(remapRung(from, to, rung, unmet(['level_32', 'reinforce_3', 'elites_25']))).toBe(index(v32, 'level_32'))
    }
    // All four met: +3 stays for the hero standing on it, and a finished hero goes to the first goal after it.
    expect(remapRung(from, to, onPlus3, unmet(['reinforce_3', 'elites_25']))).toBe(index(v32, 'reinforce_3'))
    expect(remapRung(from, to, from.rungs.length, unmet(['elites_25']))).toBe(index(v32, 'elites_25'))
    // Below +3 the pointer keeps its goal and walks to the new ones in order.
    for (const id of ['first_win', 'level_20', 'level_24', 'boiler_win']) expect(remapRung(from, to, index(v30, id), unmet([id, 'level_28', 'vault_win']))).toBe(index(v32, id))
    expect(index(v32, 'vault_win')).toBe(index(v32, 'level_28') + 1)
    // Rolling back to v30, a hero on any of the new goals lands on +3.
    for (const id of ['level_28', 'vault_win', 'tasks_100', 'level_32']) expect(remapRung(to, from, index(v32, id))).toBe(onPlus3)
  })

  it('remaps the ladder from v31: only a hero on level 28 or on 100 tasks meets the Vault goal; one further along is never offered it', () => {
    const from = v31.career!
    const to = v32.career!
    // Below level 28, on "Reach level 28": the goal stays and the Vault goal follows it.
    expect(remapRung(from, to, index(v31, 'level_28'), unmet(['level_28', 'vault_win', 'tasks_100']))).toBe(index(v32, 'level_28'))
    // Level 28 or more, on "Finish 100 to-do tasks": the Vault goal is inserted right before it, so it comes first (D135).
    expect(remapRung(from, to, index(v31, 'tasks_100'), unmet(['vault_win', 'tasks_100', 'level_32']))).toBe(index(v32, 'vault_win'))
    // On "Reach level 32" or anything after it, or past the end, the insert rule does not reach back: the pointer keeps
    // its goal and the Vault goal stays behind it, unpaid. These are the heroes at level 28+ with 100 tasks done.
    for (const id of ['level_32', 'reinforce_3', 'elites_25', 'level_36', 'reinforce_6', 'level_50']) {
      const landed = remapRung(from, to, index(v31, id), unmet([id, 'vault_win']))
      expect(landed).toBe(index(v32, id))
      expect(landed).toBeGreaterThan(index(v32, 'vault_win'))
      expect(liveRung(to, landed, [])).toBe(landed)
    }
    expect(remapRung(from, to, from.rungs.length, unmet(['vault_win']))).toBe(to.rungs.length)
    // Below the new goals nothing moves; rolling back, a hero on the Vault goal lands on 100 tasks.
    for (const id of ['first_win', 'level_24', 'boiler_win']) expect(remapRung(from, to, index(v31, id), unmet([id, 'vault_win']))).toBe(index(v32, id))
    expect(remapRung(to, from, index(v32, 'vault_win'))).toBe(index(v31, 'tasks_100'))
  })

  it('counts only a Vault win for the Vault goal, and a Vault win for every floor goal above it', () => {
    const fresh = starterHero('hero1', v32, 0)
    const wins = (monsterWins: Record<string, number>): HeroState => ({ ...fresh, counters: { ...fresh.counters, monsterWins } })
    const predicate = (id: string) => v32.career!.rungs.find((r) => r.id === id)!.predicate
    expect(measureRung(predicate('vault_win'), fresh, v32)).toEqual({ value: 0, target: 1 })
    expect(measureRung(predicate('vault_win'), wins({ caretaker: 40, ghost_car: 2 }), v32)).toEqual({ value: 0, target: 1 })
    expect(measureRung(predicate('vault_win'), wins({ ledger_moth: 1 }), v32)).toEqual({ value: 1, target: 1 })
    expect(measureRung(predicate('boiler_win'), wins({ silent_partner: 2 }), v32)).toEqual({ value: 2, target: 1 })
    expect(measureRung(predicate('garage_win'), wins({ time_lock: 1 }), v32)).toEqual({ value: 1, target: 1 })
  })

  it('appends four monster families and a floor set piece as catalog version 15', () => {
    expect(ACHIEVEMENTS_VERSION).toBeGreaterThanOrEqual(15)
    const families = ACHIEVEMENT_FAMILIES.map((f) => f.id)
    const first = families.indexOf('slay_ledger_moth')
    expect(families.slice(first, first + 5)).toEqual(['slay_ledger_moth', 'slay_time_lock', 'slay_bearer_bond', 'slay_silent_partner', 'floor_cleared_7'])
    expect(families.indexOf('slay_ledger_moth')).toBe(families.indexOf('long_service') + 1)
    expect(ACHIEVEMENTS.find((a) => a.id === 'floor_cleared_7')?.predicate).toEqual({ kind: 'biomeMonsters', biomeId: 'vault', atLeast: 25 })
    for (const id of v32.biomes[6]!.monsterIds) {
      expect(ACHIEVEMENT_FAMILIES.find((f) => f.id === `slay_${id}`)?.category).toBe('Vault monster')
      expect(ACHIEVEMENTS.filter((a) => a.family === `slay_${id}`)).toHaveLength(5)
    }
  })
})
