import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { appError } from '../lib/errors'
import { pagePublic } from '../lib/publicPage'

/** The user's Idle Angler profile, or null before they start. */
export async function idleAnglerProfile(ctx: QueryCtx, userId: Id<'users'>): Promise<Doc<'idleAnglerProfiles'> | null> {
  return await ctx.db.query('idleAnglerProfiles').withIndex('by_userId', (q) => q.eq('userId', userId)).unique()
}

/** The user's current angler, or null when signed out, inactive, deleting or not started. */
export async function currentAngler(ctx: QueryCtx, user: Doc<'users'> | null): Promise<Doc<'anglers'> | null> {
  if (!user || user.state !== 'active') return null
  const profile = await idleAnglerProfile(ctx, user._id)
  if (!profile || profile.state === 'deleting' || !profile.anglerId) return null
  const angler = await ctx.db.get(profile.anglerId)
  return angler?.userId === user._id && angler.isActive ? angler : null
}

/** D273: the user's current angler and whether its page is open, from the small profile row, as `currentHeroCard` does for a hero. */
export async function currentAnglerCard(ctx: QueryCtx, user: Doc<'users'> | null): Promise<{ readonly _id: Id<'anglers'>; readonly publicProfile: boolean } | null> {
  if (!user || user.state !== 'active') return null
  const profile = await idleAnglerProfile(ctx, user._id)
  if (!profile || profile.state === 'deleting' || !profile.anglerId) return null
  if (profile.anglerPublic !== undefined) return { _id: profile.anglerId, publicProfile: profile.anglerPublic }
  const angler = await currentAngler(ctx, user)
  return angler && { _id: angler._id, publicProfile: pagePublic(angler) }
}

/**
 * Whether an angler already in hand is its owner's current one: the test `currentAngler` makes, without reading the
 * angler again. The tick asks it for every angler, so it also fills or corrects the profile's `anglerPublic`.
 */
export async function checkCurrentAngler(ctx: MutationCtx, owner: Doc<'users'>, angler: Doc<'anglers'>): Promise<boolean> {
  if (owner.state !== 'active' || !angler.isActive || angler.userId !== owner._id) return false
  const profile = await idleAnglerProfile(ctx, owner._id)
  if (!profile || profile.state === 'deleting' || profile.anglerId !== angler._id) return false
  if (profile.anglerPublic !== pagePublic(angler)) await ctx.db.patch(profile._id, { anglerPublic: pagePublic(angler) })
  return true
}

/** Call in the transaction that shows or hides the angler's page. */
export async function syncAnglerPublic(ctx: MutationCtx, angler: Doc<'anglers'>, visible: boolean): Promise<void> {
  const profile = await idleAnglerProfile(ctx, angler.userId)
  if (profile?.anglerId === angler._id) await ctx.db.patch(profile._id, { anglerPublic: visible })
}

export async function setCurrentAngler(ctx: MutationCtx, user: Doc<'users'>, anglerId: Id<'anglers'>): Promise<void> {
  const profile = await idleAnglerProfile(ctx, user._id)
  if (profile?.state === 'deleting') throw appError('GAME_UNAVAILABLE', 'Idle Angler progress is being deleted. Try again shortly.')
  const pointer = { anglerId, anglerPublic: pagePublic(await ctx.db.get(anglerId)) }
  if (profile) await ctx.db.patch(profile._id, pointer)
  else await ctx.db.insert('idleAnglerProfiles', { userId: user._id, state: 'active', ...pointer, createdAt: Date.now() })
}
