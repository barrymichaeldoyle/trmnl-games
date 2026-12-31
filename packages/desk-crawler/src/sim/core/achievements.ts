import { ACHIEVEMENTS, ACHIEVEMENT_FAMILIES, ACHIEVEMENTS_VERSION, type AchievementDef, type AchievementPredicate } from '../../content/achievements'
import type { ContentCatalog, HeroClass, HeroCounters } from './types'

/**
 * Pure achievement evaluation (achievements.md, D65). No database, clock or
 * RNG: a predicate is a function of bounded hero state, so the adapter can
 * diff before/after states each tick and run one full pass when the catalog
 * version moves. Deterministic and covered by unit tests and the harness.
 */

/** The bounded state every predicate reads. */
export interface AchievementState {
  readonly level: number
  readonly bagCapacity: number
  readonly counters: HeroCounters
  readonly keepsakeTotal: number
  /** P37: the evaluated hero's class; absent means warrior. */
  readonly heroClass?: HeroClass
  /** D254: the deepest level reached on the endless floor; absent before the first fight there. */
  readonly bestDepth?: number
}

/** Current value and target of one predicate, for progress figures and tests. */
export function measure(predicate: AchievementPredicate, state: AchievementState, content: ContentCatalog): { value: number; target: number } {
  const wins = state.counters.monsterWins
  const at = (id: string) => wins[id] ?? 0
  switch (predicate.kind) {
    case 'counter':
      return { value: state.counters[predicate.counter], target: predicate.atLeast }
    case 'monster':
      return { value: at(predicate.monsterId), target: predicate.atLeast }
    case 'level':
      return { value: state.level, target: predicate.atLeast }
    case 'bag':
      return { value: state.bagCapacity, target: predicate.atLeast }
    case 'keepsakes':
      return { value: state.keepsakeTotal, target: predicate.atLeast }
    case 'everyMonster':
      return { value: content.monsters.filter((m) => at(m.id) >= predicate.atLeast).length, target: content.monsters.length }
    case 'everyBiome':
      return { value: content.biomes.filter((b) => b.monsterIds.some((id) => at(id) >= predicate.atLeast)).length, target: content.biomes.length }
    case 'biomeMonsters': {
      const biome = content.biomes.find((b) => b.id === predicate.biomeId)
      const ids = biome?.monsterIds ?? []
      return { value: ids.filter((id) => at(id) >= predicate.atLeast).length, target: ids.length }
    }
    // P37: only a hero of the class counts; any other reads zero, so a Warrior never earns a Rogue's tier.
    case 'classLevel':
      return { value: (state.heroClass ?? 'warrior') === predicate.heroClass ? state.level : 0, target: predicate.atLeast }
    case 'classCounter':
      return { value: (state.heroClass ?? 'warrior') === predicate.heroClass ? state.counters[predicate.counter] : 0, target: predicate.atLeast }
    // D254: B1 is 1, so a hero that has fought there reads "1/5" toward B5.
    case 'depth':
      return { value: state.bestDepth ?? 0, target: predicate.atLeast }
  }
}

export function satisfied(predicate: AchievementPredicate, state: AchievementState, content: ContentCatalog): boolean {
  const { value, target } = measure(predicate, state, content)
  return target > 0 && value >= target
}

/** Every achievement the state satisfies, in catalog order. */
export function allSatisfied(state: AchievementState, content: ContentCatalog): AchievementDef[] {
  return ACHIEVEMENTS.filter((def) => satisfied(def.predicate, state, content))
}

/** Achievements `after` satisfies that `before` did not: the per-tick fast path, no storage read needed. */
export function newlyUnlocked(before: AchievementState, after: AchievementState, content: ContentCatalog): AchievementDef[] {
  return ACHIEVEMENTS.filter((def) => satisfied(def.predicate, after, content) && !satisfied(def.predicate, before, content))
}

/** A hero evaluated against an older (or no) catalog needs one full pass. */
export const needsFullPass = (achievementsVersion: number | undefined): boolean => (achievementsVersion ?? 0) < ACHIEVEMENTS_VERSION

export interface FamilyProgress {
  readonly family: string
  readonly name: string
  readonly category: string
  /** Highest earned tier (0 when none). */
  readonly tier: number
  readonly tiers: number
  readonly earned: AchievementDef | null
  readonly next: AchievementDef | null
  /** Progress toward `next`: current value and its target. */
  readonly value: number
  readonly target: number
}

/** One row per family for the companion: current rung, the next one and the figure toward it. */
export function familyProgress(state: AchievementState, content: ContentCatalog, unlocked: ReadonlySet<string>): FamilyProgress[] {
  return ACHIEVEMENT_FAMILIES.map((family) => {
    const tiers = ACHIEVEMENTS.filter((def) => def.family === family.id)
    const earned = [...tiers].reverse().find((def) => unlocked.has(def.id)) ?? null
    const next = tiers.find((def) => def.tier === (earned?.tier ?? 0) + 1) ?? null
    const { value, target } = measure((next ?? earned ?? tiers[0]!).predicate, state, content)
    return { family: family.id, name: family.name, category: family.category, tier: earned?.tier ?? 0, tiers: tiers.length, earned, next, value, target }
  })
}

/** D253: how many badges the "Within reach" card lists. */
export const WITHIN_REACH_COUNT = 3
/** D253: the Hero page shows the card from this level, or once the career ladder is finished; the Achievements page always does. */
export const WITHIN_REACH_HERO_LEVEL = 20

export interface WithinReach {
  readonly def: AchievementDef
  readonly value: number
  readonly target: number
}

/**
 * Whether this hero, as it stands, can earn the predicate by playing on: not another class's badge (P37), and no
 * monster or floor behind a level the hero has not reached. A floor the level opens is reachable even if never visited.
 */
export function reachable(predicate: AchievementPredicate, state: AchievementState, content: ContentCatalog): boolean {
  const open = (biome: ContentCatalog['biomes'][number] | undefined) => biome !== undefined && biome.unlockLevel <= state.level
  switch (predicate.kind) {
    case 'classLevel':
    case 'classCounter':
      return (state.heroClass ?? 'warrior') === predicate.heroClass
    case 'monster':
      return open(content.biomes.find((b) => b.monsterIds.includes(predicate.monsterId)))
    case 'biomeMonsters':
      return open(content.biomes.find((b) => b.id === predicate.biomeId))
    case 'everyMonster':
    case 'everyBiome':
      return content.biomes.every(open)
    case 'depth':
      return open(content.biomes.find((b) => b.id === content.descent?.biomeId))
    default:
      return true
  }
}

/**
 * D253: the unearned badges this hero is closest to, for the "Within reach" card. One candidate per family (its next
 * tier, since a later tier is never nearer), kept when it is reachable and started but not yet met (a met one unlocks
 * on the next evaluation). Closest is the highest share of the target; ties go to the smaller amount left, then
 * catalog order, so the list is deterministic and copes with families appended to the catalog.
 */
export function withinReach(state: AchievementState, content: ContentCatalog, unlocked: ReadonlySet<string>, count: number = WITHIN_REACH_COUNT): WithinReach[] {
  const candidates = familyProgress(state, content, unlocked).flatMap((family, order) => {
    const def = family.next
    if (def === null || family.target <= 0 || family.value <= 0 || family.value >= family.target) return []
    if (!reachable(def.predicate, state, content)) return []
    return [{ def, value: family.value, target: family.target, order }]
  })
  // value/target compared by cross-multiplying, so no float rounding decides a tie.
  candidates.sort((a, b) => b.value * a.target - a.value * b.target || (a.target - a.value) - (b.target - b.value) || a.order - b.order)
  return candidates.slice(0, count).map(({ def, value, target }) => ({ def, value, target }))
}

/**
 * `withinReach` for a caller that would rather ask about a few badges than load every unlock (D274): the Hero page's card
 * needs three rows' answers, and an account's unlock rows are the largest read behind the Achievements page.
 */
export async function withinReachBy(state: AchievementState, content: ContentCatalog, isUnlocked: (id: string) => Promise<boolean>): Promise<WithinReach[]> {
  // A met tier counts as unlocked; what is left to find out is whether an unmet one was unlocked by another hero of the account.
  const unlocked = new Set(allSatisfied(state, content).map((def) => def.id))
  const locked = new Set<string>()
  for (;;) {
    const near = withinReach(state, content, unlocked)
    const unsure = near.filter(({ def }) => !locked.has(def.id))
    if (unsure.length === 0) return near
    for (const { def } of unsure) (await isUnlocked(def.id) ? unlocked : locked).add(def.id)
  }
}
