import { v } from 'convex/values'
import { internalMutation } from './_generated/server'

const RETIRED = ['paper-lives', 'little-plot', 'pixel-wars']
const SWITCHES = ['majorDecision', 'lifeEnded', 'newArrival', 'bedsRipe', 'newSeed', 'deskTaken', 'leadLost', 'bell'] as const
/** Far above the rows production holds; a full page stops the run instead of clearing part of a table. */
const LIMIT = 2000

/** D279, run once by hand: removes what the games retired in D272 left in the tables both live games share. Deleted with the validators that still allow it. */
export const clearSharedRows = internalMutation({
  args: {},
  returns: v.object({ grants: v.number(), instances: v.number(), users: v.number() }),
  handler: async (ctx) => {
    const retired = <R extends { gameSlug?: string }>(rows: R[]) => {
      if (rows.length === LIMIT) throw new Error('Too many rows for one pass')
      return rows.filter((row) => row.gameSlug !== undefined && RETIRED.includes(row.gameSlug))
    }
    const instances = retired(await ctx.db.query('trmnlInstances').take(LIMIT))
    const grants = retired(await ctx.db.query('trmnlGrants').take(LIMIT))
    const users = await ctx.db.query('users').take(LIMIT)
    if (users.length === LIMIT) throw new Error('Too many rows for one pass')
    for (const instance of instances) await ctx.db.delete(instance._id)
    for (const grant of grants) {
      // As in deletion.ts: the old token stays tombstoned, so it can never authorize a screen again.
      const known = await ctx.db.query('revokedTrmnlCredentials').withIndex('by_tokenHash', (q) => q.eq('tokenHash', grant.tokenHash)).first()
      if (!known) await ctx.db.insert('revokedTrmnlCredentials', { tokenHash: grant.tokenHash, revokedAt: Date.now(), reasonCode: 'game_progress_deleted' })
      await ctx.db.delete(grant._id)
    }
    let cleared = 0
    for (const user of users) {
      if (!user.alerts || !SWITCHES.some((key) => user.alerts![key] !== undefined)) continue
      const alerts = { ...user.alerts }
      for (const key of SWITCHES) delete alerts[key]
      await ctx.db.patch(user._id, { alerts })
      cleared++
    }
    return { grants: grants.length, instances: instances.length, users: cleared }
  },
})
