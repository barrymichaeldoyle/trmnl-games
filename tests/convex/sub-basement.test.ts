// @vitest-environment edge-runtime
import { convexTest } from 'convex-test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@trmnl-games/backend/api'
import type { Id } from '@trmnl-games/backend/data-model'
import schema from '../../apps/backend/convex/schema'
import { contentV33 } from '@trmnl-games/desk-crawler/content/v33'
import { heroMaxHp } from '@trmnl-games/desk-crawler/sim/core/stats'
import { runTick, seedHero, seedWorld, type T } from './helpers'

const modules = import.meta.glob('../../apps/backend/convex/**/*.ts')
const hp = heroMaxHp(contentV33, { level: 40, class: 'warrior' })
const hero = { level: 40, hp, biomeId: 'sub_basement', bagCapacity: 24 }

const heroDoc = (t: T, id: Id<'heroes'>) => t.run(async (ctx) => (await ctx.db.get(id))!)
const as = async (t: T, id: Id<'heroes'>) => {
  const user = await t.run(async (ctx) => (await ctx.db.get((await ctx.db.get(id))!.userId))!)
  return t.withIdentity({ tokenIdentifier: user.tokenIdentifier })
}

describe('the Sub-basement depth in the backend (D254)', () => {
  let t: T
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.UTC(2026, 10, 28, 10, 0, 2))
    t = convexTest(schema, modules)
  })
  afterEach(() => vi.useRealTimers())

  it('reads a stored depth into the tick and writes the next one back', async () => {
    await seedWorld(t, { activeContentVersion: 'v33' })
    const descent = { depth: 4, best: 6, streak: 3 }
    const id = await seedHero(t, { ...hero, descent })
    await runTick(t)
    const after = await heroDoc(t, id)
    expect(after.simulationState).toBe('healthy')
    expect(after.lastTick).toBe(1)
    // Whatever the tick drew, the stored state is a whole depth that moved at most one level and kept its best.
    expect(after.descent).toBeDefined()
    const next = after.descent!
    expect(Math.abs(next.depth - descent.depth)).toBeLessThanOrEqual(1)
    expect(next.best).toBeGreaterThanOrEqual(descent.best)
    expect(next.best).toBeGreaterThanOrEqual(next.depth)
  })

  it('carries a stored depth untouched through a tick under a catalog without the floor', async () => {
    await seedWorld(t, { activeContentVersion: 'v32' })
    const descent = { depth: 7, best: 9, streak: 12 }
    const id = await seedHero(t, { ...hero, biomeId: 'vault', descent })
    await runTick(t)
    const after = await heroDoc(t, id)
    expect(after.simulationState).toBe('healthy')
    expect(after.lastTick).toBe(1)
    expect(after.descent).toEqual(descent)
  })

  it('shows the depth and the best in heroes.mine, B1 before the first fight, and nothing under v32', async () => {
    await seedWorld(t, { activeContentVersion: 'v33' })
    const id = await seedHero(t, { ...hero, descent: { depth: 7, best: 9, streak: 0 } })
    const user = await as(t, id)
    expect((await user.query(api.heroes.mine, {})).descent).toEqual({ biomeId: 'sub_basement', depth: 7, best: 9 })
    await t.run(async (ctx) => await ctx.db.patch(id, { descent: undefined }))
    expect((await user.query(api.heroes.mine, {})).descent).toEqual({ biomeId: 'sub_basement', depth: 1, best: null })
    await t.run(async (ctx) => {
      const world = (await ctx.db.query('worldState').first())!
      await ctx.db.patch(world._id, { activeContentVersion: 'v32' })
    })
    expect((await user.query(api.heroes.mine, {})).descent).toBeNull()
  })
})
