import { v } from 'convex/values'
import { paginator } from 'convex-helpers/server/pagination'
import schema from './schema'
import { internal } from './_generated/api'
import { internalMutation, query } from './_generated/server'
import { withCounterDefaults } from '@trmnl-games/desk-crawler/sim/core/starter'
import { currentHero } from './lib/gameProfile'
import { currentUser } from './lib/intent'
import { achievementState, keepsakeTotal, MAX_UNLOCK_ROWS } from './lib/achievements'
import { ACHIEVEMENTS_VERSION } from '@trmnl-games/desk-crawler/content/achievements'
import { familyProgress, withinReach, withinReachBy, type WithinReach } from '@trmnl-games/desk-crawler/sim/core/achievements'
import { achievementGoal } from '@trmnl-games/desk-crawler/content/achievementGoals'
import type { ContentCatalog } from '@trmnl-games/desk-crawler/sim/core/types'
import { readWorld, worldContent } from './world'

/**
 * The owner's achievements (achievements.md, D65): unlock rows, per-family
 * progress from live counters, the badges within reach (D253) and rarity from
 * the current publication's tally. Three bounded reads; nothing is recomputed on a visit.
 */
export const mine = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const user = await currentUser(ctx)
    const hero = await currentHero(ctx, user)
    if (user === null || hero === null || hero.activationState !== 'active') return null
    const world = await readWorld(ctx)
    const content = worldContent(world)
    const rows = await ctx.db.query('heroAchievements').withIndex('by_userId_and_achievementId', (q) => q.eq('userId', user._id)).take(MAX_UNLOCK_ROWS)
    const unlocked = new Map(rows.map((row) => [row.achievementId, row.unlockedAt]))
    const state = achievementState(hero, await keepsakeTotal(ctx, user._id))
    const unlockedIds = new Set(unlocked.keys())
    const publication = world?.publishedPublicationId ? await ctx.db.get(world.publishedPublicationId) : null
    const stats = publication && publication.state === 'published'
      ? await ctx.db.query('achievementStats').withIndex('by_publicationId', (q) => q.eq('publicationId', publication._id)).unique()
      : null
    return {
      catalogVersion: ACHIEVEMENTS_VERSION,
      evaluatedVersion: hero.achievementsVersion ?? 0,
      unlocked: rows.map((row) => ({ id: row.achievementId, unlockedAt: row.unlockedAt })),
      families: familyProgress(state, content, unlockedIds).map((family) => ({
        family: family.family,
        name: family.name,
        category: family.category,
        tier: family.tier,
        tiers: family.tiers,
        earned: family.earned ? { id: family.earned.id, name: family.earned.name, blurb: family.earned.blurb, goal: achievementGoal(family.earned, content), tier: family.earned.tier, unlockedAt: unlocked.get(family.earned.id) ?? null } : null,
        next: family.next ? { id: family.next.id, tier: family.next.tier, goal: achievementGoal(family.next, content) } : null,
        value: family.value,
        target: family.target,
      })),
      // D253: the three unearned badges nearest their target, for the "Within reach" card.
      withinReach: withinReach(state, content, unlockedIds).map((item) => reachView(item, content)),
      rarity: stats ? { counts: stats.counts, totalPlayers: stats.totalPlayers, scoreAt: stats.scoreAt } : null,
    }
  },
})

const reachView = ({ def, value, target }: WithinReach, content: ContentCatalog) => ({ id: def.id, family: def.family, tier: def.tier, goal: achievementGoal(def, content), value, target })

/** The Hero page's "Within reach" card (D253) on its own: the same three badges as `mine`, without its unlock rows or rarity. */
export const near = query({
  args: {},
  returns: v.union(v.null(), v.array(v.object({ id: v.string(), family: v.string(), tier: v.number(), goal: v.optional(v.string()), value: v.number(), target: v.number() }))),
  handler: async (ctx) => {
    const user = await currentUser(ctx)
    const hero = await currentHero(ctx, user)
    if (user === null || hero === null || hero.activationState !== 'active') return null
    const content = worldContent(await readWorld(ctx))
    const isUnlocked = async (id: string) => (await ctx.db.query('heroAchievements').withIndex('by_userId_and_achievementId', (q) => q.eq('userId', user._id).eq('achievementId', id)).unique()) !== null
    return (await withinReachBy(achievementState(hero, await keepsakeTotal(ctx, user._id)), content, isUnlocked)).map((item) => reachView(item, content))
  },
})

/**
 * One-off, resumable backfill: write the nine D65 counters (at zero) into every
 * hero that predates them, 100 heroes per call, continuing by scheduler. Safe to
 * re-run; heroes that already have every counter are skipped. Run with
 * `npx convex run --prod achievements:backfillCounters '{}'`.
 */
export const backfillCounters = internalMutation({
  args: { cursor: v.optional(v.string()) },
  returns: v.object({ patched: v.number(), done: v.boolean() }),
  handler: async (ctx, args) => {
    const page = await paginator(ctx.db, schema)
      .query('heroes')
      .withIndex('by_createdAt')
      .paginate({ numItems: 100, cursor: args.cursor ?? null })
    let patched = 0
    for (const hero of page.page) {
      if (hero.counters.itemsSold !== undefined && hero.counters.monsterWins !== undefined) continue
      await ctx.db.patch(hero._id, { counters: withCounterDefaults(hero.counters) })
      patched += 1
    }
    if (!page.isDone) await ctx.scheduler.runAfter(0, internal.achievements.backfillCounters, { cursor: page.continueCursor })
    return { patched, done: page.isDone }
  },
})
