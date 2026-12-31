import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { appError } from './errors'
import { pagePublic } from './publicPage'

export { DESK_CRAWLER_GAME as DESK_CRAWLER } from '@trmnl-games/platform'
import { DESK_CRAWLER_GAME as DESK_CRAWLER } from '@trmnl-games/platform'

/** Only omitted pre-migration credentials inherit the original game's scope. */
export function isDeskCrawler(row: { gameSlug?: string }): boolean {
  return row.gameSlug === undefined || row.gameSlug === DESK_CRAWLER
}

export async function gameProfile(ctx: QueryCtx, userId: Id<'users'>) {
  return await ctx.db.query('deskCrawlerProfiles').withIndex('by_userId', (q) => q.eq('userId', userId)).unique()
}

/** Read legacy owner pointers only until the bounded migration creates a profile. */
export async function currentHero(ctx: QueryCtx, user: Doc<'users'> | null): Promise<Doc<'heroes'> | null> {
  if (!user || user.state !== 'active') return null
  const profile = await gameProfile(ctx, user._id)
  if (profile?.state === 'deleting') return null
  const heroId = profile ? profile.activeHeroId : user.activeHeroId
  const hero = heroId ? await ctx.db.get(heroId) : null
  return hero?.userId === user._id && hero.isActive ? hero : null
}

/** What other players' screens need of a hero: which one it is, its name and whether its page is open. */
export interface HeroCard {
  readonly _id: Id<'heroes'>
  readonly name: string
  readonly publicProfile: boolean
}

const cardOf = (hero: Pick<Doc<'heroes'>, 'name' | 'publicProfile'>) => ({ name: hero.name, public: pagePublic(hero) })

/**
 * D273: the owner's current hero as a card from the small profile row, for boards and lists that name other players. A
 * hero document is many times larger, so only a row the tick has not filled yet reads it.
 */
export async function currentHeroCard(ctx: QueryCtx, user: Doc<'users'> | null): Promise<HeroCard | null> {
  if (!user || user.state !== 'active') return null
  const profile = await gameProfile(ctx, user._id)
  if (profile?.state === 'deleting') return null
  if (profile?.activeHeroId && profile.activeHeroCard) return { _id: profile.activeHeroId, name: profile.activeHeroCard.name, publicProfile: profile.activeHeroCard.public }
  const hero = await currentHero(ctx, user)
  return hero && { _id: hero._id, name: hero.name, publicProfile: pagePublic(hero) }
}

/** Whether a hero already in hand is its owner's current one: the test `currentHero` makes, without reading the hero again. */
export async function isCurrentHero(ctx: QueryCtx, owner: Doc<'users'>, hero: Doc<'heroes'>): Promise<boolean> {
  return pointsAt(owner, await gameProfile(ctx, owner._id), hero)
}

function pointsAt(owner: Doc<'users'>, profile: Doc<'deskCrawlerProfiles'> | null, hero: Doc<'heroes'>): boolean {
  if (owner.state !== 'active' || profile?.state === 'deleting') return false
  return hero.isActive && hero.userId === owner._id && (profile ? profile.activeHeroId : owner.activeHeroId) === hero._id
}

/** The tick's `isCurrentHero`, which also fills or corrects the profile's card, so existing rows need no backfill. */
export async function checkCurrentHero(ctx: MutationCtx, owner: Doc<'users'>, hero: Doc<'heroes'>): Promise<boolean> {
  const profile = await gameProfile(ctx, owner._id)
  if (!pointsAt(owner, profile, hero)) return false
  if (profile) await writeCard(ctx, profile, hero)
  return true
}

/** Call with the hero as it now is, in the transaction that changed its name or visibility. */
export async function syncHeroCard(ctx: MutationCtx, hero: Pick<Doc<'heroes'>, '_id' | 'userId' | 'name' | 'publicProfile'>): Promise<void> {
  const profile = await gameProfile(ctx, hero.userId)
  if (profile?.activeHeroId === hero._id) await writeCard(ctx, profile, hero)
}

async function writeCard(ctx: MutationCtx, profile: Doc<'deskCrawlerProfiles'>, hero: Pick<Doc<'heroes'>, 'name' | 'publicProfile'>): Promise<void> {
  const card = cardOf(hero)
  if (profile.activeHeroCard?.name !== card.name || profile.activeHeroCard.public !== card.public) await ctx.db.patch(profile._id, { activeHeroCard: card })
}

export async function setCurrentHero(ctx: MutationCtx, user: Doc<'users'>, heroId: Id<'heroes'>) {
  const profile = await gameProfile(ctx, user._id)
  if (profile?.state === 'deleting') throw appError('GAME_UNAVAILABLE', 'Desk Crawler progress is being deleted. Try again shortly.')
  const hero = await ctx.db.get(heroId)
  const pointer = { activeHeroId: heroId, activeHeroCard: hero ? cardOf(hero) : undefined }
  if (profile) await ctx.db.patch(profile._id, pointer)
  else await ctx.db.insert('deskCrawlerProfiles', { userId: user._id, state: 'active', ...pointer, createdAt: Date.now() })
  if (user.activeHeroId) await ctx.db.patch(user._id, { activeHeroId: undefined })
}

/** The counters a companion visit's checkpoint keeps (D274). */
export const visitCountersOf = ({ combatWins, goldEarned, itemsFound, deaths }: Pick<Doc<'heroes'>['counters'], 'combatWins' | 'goldEarned' | 'itemsFound' | 'deaths'>) => ({ combatWins, goldEarned, itemsFound, deaths })
