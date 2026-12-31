// @vitest-environment edge-runtime
import { convexTest } from 'convex-test'
import { expect, it } from 'vitest'
import { internal } from '../../apps/backend/convex/_generated/api'
import schema from '../../apps/backend/convex/schema'

const modules = import.meta.glob('../../apps/backend/convex/**/*.*s')

it('removes only what the retired games left in the shared tables', async () => {
  const t = convexTest(schema, modules)
  const alerts = { asleep: true, merchant: false, baitOut: true, quietStart: 22, quietEnd: 7 }
  const userId = await t.run(async (ctx) => {
    const userId = await ctx.db.insert('users', { tokenIdentifier: 'issuer|a', publicAlias: 'A', normalizedAlias: 'a', timezone: 'UTC', state: 'active', createdAt: 0, publicNameVersion: 1, alerts: { ...alerts, bell: false, lifeEnded: true } })
    for (const gameSlug of ['paper-lives', 'idle-angler', undefined] as const) {
      const grantId = await ctx.db.insert('trmnlGrants', { ...(gameSlug ? { gameSlug } : {}), userId, tokenHash: `hash-${gameSlug}`, state: 'active', createdAt: 0 })
      await ctx.db.insert('trmnlInstances', { ...(gameSlug ? { gameSlug } : {}), grantId, userId, uuid: `uuid-${gameSlug}`, state: 'active', confirmedBy: 'success_callback', createdAt: 0 })
    }
    return userId
  })
  expect(await t.mutation(internal.retiredGames.clearSharedRows, {})).toEqual({ grants: 1, instances: 1, users: 1 })
  await t.run(async (ctx) => {
    expect((await ctx.db.query('trmnlGrants').collect()).map((row) => row.gameSlug)).toEqual(['idle-angler', undefined])
    expect((await ctx.db.query('trmnlInstances').collect()).map((row) => row.gameSlug)).toEqual(['idle-angler', undefined])
    expect((await ctx.db.query('revokedTrmnlCredentials').collect()).map((row) => row.tokenHash)).toEqual(['hash-paper-lives'])
    expect((await ctx.db.get(userId))!.alerts).toEqual(alerts)
  })
  expect(await t.mutation(internal.retiredGames.clearSharedRows, {})).toEqual({ grants: 0, instances: 0, users: 0 })
})
