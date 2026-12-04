import type { GameSlug } from '@trmnl-games/platform'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import { isGame } from './gameHooks'

/** A player holds a handful of grants at most; more than this is not a real account. */
const GRANT_READ = 20

/**
 * D257: the owner's grants whose screen polled but could not be confirmed because no install window was open (the
 * success callback was lost and the first poll came after the 20-minute window). Grants with a verified-UUID binding
 * (D69 reconnection) are excluded: those never confirm a new UUID through polling.
 */
export async function unconfirmedGrants(ctx: QueryCtx, userId: Id<'users'>, slug: GameSlug): Promise<Doc<'trmnlGrants'>[]> {
  const grants = await ctx.db.query('trmnlGrants').withIndex('by_userId', (q) => q.eq('userId', userId)).take(GRANT_READ)
  return grants.filter((grant) => isGame(grant, slug) && grant.state === 'active' && !grant.authorizedUuid && grant.unconfirmedScreenAt !== undefined)
}

/**
 * The companion's view: when a screen last tried, and until when a window the owner reopened stays open (null when they
 * have not reopened one; the original 20-minute attempt is ignored). The client compares both with its clock, since a
 * query must not read it.
 */
export async function screenSetupView(ctx: QueryCtx, userId: Id<'users'>, slug: GameSlug): Promise<{ lastTriedAt: number; openUntil: number | null } | null> {
  const grants = await unconfirmedGrants(ctx, userId, slug)
  if (grants.length === 0) return null
  let openUntil: number | null = null
  for (const grant of grants) {
    const pending = await ctx.db.query('trmnlInstallAttempts').withIndex('by_grantId_and_state', (q) => q.eq('grantId', grant._id).eq('state', 'pending')).take(5)
    for (const attempt of pending) if (isGame(attempt, slug) && attempt.reopened === true && (openUntil === null || attempt.expiresAt > openUntil)) openUntil = attempt.expiresAt
  }
  return { lastTriedAt: Math.max(...grants.map((grant) => grant.unconfirmedScreenAt!)), openUntil }
}
