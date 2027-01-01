import { v } from 'convex/values'
import { titleFor } from '@trmnl-games/idle-angler/sim'
import { showcaseBadges } from '@trmnl-games/idle-angler/art/badges'
import { showcaseBadges as showcaseDeskBadges } from '@trmnl-games/desk-crawler/art/badges'
import { paginator } from 'convex-helpers/server/pagination'
import { platformAchievements, PLATFORM_ACHIEVEMENTS } from '@trmnl-games/platform'
import schema from './schema'
import { internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import { internalMutation, query, type QueryCtx } from './_generated/server'
import { MAX_UNLOCK_ROWS } from './lib/achievements'
import { currentHero } from './lib/gameProfile'
import { readEngineWorld } from './lib/engine/world'
import { IDLE_ANGLER_RUNTIME } from './idleAngler/runtime'
import { MOUNTED_MAX, byWallOrder } from './idleAngler/records'
import { readWorld } from './world'
import { DESK_CRAWLER_RUNTIME } from './lib/engine/deskCrawler'
import { ALIAS_RULE, normalizeAlias } from './lib/names'
import { pagePublic } from './lib/publicPage'
import { adminRef } from './lib/adminAccess'
import { gameStatusOf } from './platform'
import { MAX_SW_UNLOCKS } from './idleAngler/achievements'
import { currentAngler } from './idleAngler/profile'
import type { EngineRuntime } from './lib/engine/runtime'

/**
 * The shared public profile (idle-angler.md "Platform profile and achievements", D115): one page per public name
 * listing each game whose page the player has not hidden (D144), with its level, start date and all-time rank, plus platform achievements.
 * Missing, private, suspended and name-repair profiles all read as the same null, as D109. A game that is not live
 * appears only to admins.
 */

/** The player's achievements earned in each game and the games with an active character. */
async function crossGame(ctx: QueryCtx, user: Doc<'users'>) {
  const hero = await currentHero(ctx, user)
  const angler = await currentAngler(ctx, user)
  const dcIds = (await ctx.db.query('heroAchievements').withIndex('by_userId_and_achievementId', (q) => q.eq('userId', user._id)).take(MAX_UNLOCK_ROWS)).map((row) => row.achievementId)
  const dcUnlocks = dcIds.length
  const iaIds = (await ctx.db.query('iaAchievements').withIndex('by_userId_and_achievementId', (q) => q.eq('userId', user._id)).take(MAX_SW_UNLOCKS)).map((row) => row.achievementId)
  const iaUnlocks = iaIds.length
  const games = (hero?.activationState === 'active' ? 1 : 0) + (angler?.activationState === 'active' ? 1 : 0)
  return { hero, angler, dcIds, dcUnlocks, iaIds, iaUnlocks, games, collected: dcUnlocks + iaUnlocks }
}

/** Holders per Desk Crawler achievement from the current publication, for ordering a profile's badges (P49); null before one. */
async function deskCrawlerRarity(ctx: QueryCtx): Promise<Record<string, number> | null> {
  const world = await readWorld(ctx)
  const publication = world?.publishedPublicationId ? await ctx.db.get(world.publishedPublicationId) : null
  if (publication === null || publication.state !== 'published') return null
  return (await ctx.db.query('achievementStats').withIndex('by_publicationId', (q) => q.eq('publicationId', publication._id)).unique())?.counts ?? null
}

/** Holders per Idle Angler achievement from the current publication, for ordering a profile's badges; null before one. */
async function idleAnglerRarity(ctx: QueryCtx): Promise<Record<string, number> | null> {
  const world = await readEngineWorld(ctx, IDLE_ANGLER_RUNTIME)
  const publicationId = world?.publishedPublicationId as unknown as Id<'iaLeaderboardPublications'> | undefined
  if (!publicationId) return null
  return (await ctx.db.query('iaAchievementStats').withIndex('by_publicationId', (q) => q.eq('publicationId', publicationId)).unique())?.counts ?? null
}

/** All-time rank in a game's published set, or null. */
async function overallRank(ctx: QueryCtx, runtime: EngineRuntime<unknown>, subjectId: string): Promise<{ rank: number; totalPlayers: number } | null> {
  const world = await readEngineWorld(ctx, runtime)
  if (!world?.publishedPublicationId) return null
  const publication = await ctx.db.get(world.publishedPublicationId)
  if (publication === null || publication.state !== 'published') return null
  const table = (runtime.tables.ranks as 'heroRanks')
  const row = await ctx.db.query(table).withIndex('by_publicationId_and_board_and_heroId', (q) => q.eq('publicationId', publication._id).eq('board', 'overall').eq('heroId', subjectId as Id<'heroes'>)).unique()
  return row ? { rank: row.rank, totalPlayers: publication.globalTotalPlayers } : null
}

export const view = query({
  args: { alias: v.string() },
  returns: v.any(),
  handler: async (ctx, { alias }) => {
    const normalized = normalizeAlias(alias)
    if (normalized.length < ALIAS_RULE.min || normalized.length > ALIAS_RULE.max) return null
    const user = await ctx.db.query('users').withIndex('by_normalizedAlias', (q) => q.eq('normalizedAlias', normalized)).first()
    if (user === null || user.state !== 'active' || user.nameRepairRequired) return null
    const { hero, angler, dcIds, dcUnlocks, iaIds, iaUnlocks, games, collected } = await crossGame(ctx, user)
    const admin = (await adminRef(ctx)) !== null
    const showIdleAngler = angler !== null && angler.activationState === 'active' && pagePublic(angler) && ((await gameStatusOf(ctx, 'idle-angler')) === 'live' || admin)
    const showDesk = hero !== null && hero.activationState === 'active' && pagePublic(hero)
    if (!showDesk && !showIdleAngler) return null
    const current = await ctx.db.query('platformStats').withIndex('by_key', (q) => q.eq('key', 'current')).unique()
    return {
      alias: user.publicAlias,
      games: [
        ...(showDesk ? [{ slug: 'desk-crawler' as const, name: hero.name, level: hero.level, since: hero.activatedAt ?? hero.createdAt, rank: await overallRank(ctx, DESK_CRAWLER_RUNTIME, hero._id), achievements: dcUnlocks, page: `/desk-crawler/heroes/${encodeURIComponent(user.publicAlias)}`, badges: showcaseDeskBadges(dcIds, await deskCrawlerRarity(ctx)) }] : []),
        ...(showIdleAngler
          ? [{
              slug: 'idle-angler' as const, name: user.publicAlias, title: titleFor(Object.keys(angler.logbook).length).name, since: angler.activatedAt ?? angler.createdAt, rank: null, achievements: iaUnlocks, species: Object.keys(angler.logbook).length, page: null,
              // D162: the trophy wall, at most MOUNTED_MAX mounted fish (rarest, then heaviest, first: D245), and the medal and rosette counts.
              wall: (await ctx.db.query('iaTrophies').withIndex('by_anglerId_and_kind', (q) => q.eq('anglerId', angler._id).eq('kind', 'fish')).take(MOUNTED_MAX)).sort(byWallOrder).map((t) => ({ speciesId: t.speciesId ?? '', grams: t.grams ?? 0 })),
              medals: angler.counters.medals ?? 0,
              // D250: the rosettes, one for each Open entered.
              rosettes: angler.counters.opensEntered ?? 0,
              // P48: six badges, finished families and the rarest first, rarity from the current publication.
              badges: showcaseBadges(iaIds, await idleAnglerRarity(ctx)),
            }]
          : []),
      ],
      platform: platformAchievements({ games, collected }).map((a) => ({ id: a.id, name: a.name, blurb: a.blurb, family: a.family, tier: a.tier, share: current && current.totalPlayers > 0 ? Math.max(1, Math.round(((current.counts[a.id] ?? 0) * 100) / current.totalPlayers)) : null })),
    }
  },
})

const TALLY_PAGE = 100

/**
 * Daily platform rarity tally (cron at 03:20 UTC): pages active users, counting those with an active character in
 * any game and each platform achievement held. Bounded reads per user; the result replaces `current` when done.
 */
export const tally = internalMutation({
  args: { cursor: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { cursor }) => {
    const now = Date.now()
    let building = await ctx.db.query('platformStats').withIndex('by_key', (q) => q.eq('key', 'building')).unique()
    if (cursor === undefined) {
      if (building) await ctx.db.delete(building._id)
      const id = await ctx.db.insert('platformStats', { key: 'building', counts: {}, totalPlayers: 0, at: now })
      building = (await ctx.db.get(id))!
    }
    if (building === null) return null
    const page = await paginator(ctx.db, schema).query('users').withIndex('by_state', (q) => q.eq('state', 'active')).paginate({ numItems: TALLY_PAGE, cursor: cursor ?? null })
    const counts = { ...building.counts }
    let players = building.totalPlayers
    for (const user of page.page) {
      const stats = await crossGame(ctx, user)
      if (stats.games === 0) continue
      players += 1
      for (const a of platformAchievements(stats)) counts[a.id] = (counts[a.id] ?? 0) + 1
    }
    if (!page.isDone) {
      await ctx.db.patch(building._id, { counts, totalPlayers: players, cursor: page.continueCursor })
      await ctx.scheduler.runAfter(0, internal.platformProfile.tally, { cursor: page.continueCursor })
      return null
    }
    const current = await ctx.db.query('platformStats').withIndex('by_key', (q) => q.eq('key', 'current')).unique()
    if (current) await ctx.db.delete(current._id)
    await ctx.db.insert('platformStats', { key: 'current', counts, totalPlayers: players, at: now })
    await ctx.db.delete(building._id)
    return null
  },
})

export { PLATFORM_ACHIEVEMENTS }
