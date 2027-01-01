// @vitest-environment edge-runtime
import { convexTest } from 'convex-test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, internal } from '@trmnl-games/backend/api'
import { contentV7 } from '@trmnl-games/idle-angler/content'
import type { Id } from '@trmnl-games/backend/data-model'
import schema from '../../apps/backend/convex/schema'
import { recordCatch } from '../../apps/backend/convex/idleAngler/records'
import { purgeAngler } from '../../apps/backend/convex/idleAngler/purge'
import type { T } from './helpers'
import { nextIdleAnglerTick, runIdleAnglerTick, seedAngler } from './idleAnglerHelpers'

const modules = import.meta.glob('../../apps/backend/convex/**/*.ts')
const seedCounters = async () => (await import('@trmnl-games/idle-angler/sim')).zeroCounters()
const logbookOf = (ids: readonly string[]) => Object.fromEntries(ids.map((id) => [id, { count: 1, bestGrams: 100, firstTick: 1 }]))
const MILLPOND_EIGHT = ['minnow', 'roach', 'rudd', 'perch', 'bream', 'tench', 'crucian_carp', 'eel']
const TEN = [...MILLPOND_EIGHT, 'gudgeon', 'dace']
const PIER_SIX = ['sand_eel', 'whiting', 'mackerel', 'pollock', 'flounder', 'wrasse']

describe('Idle Angler, the full game (D162, F2)', () => {
  let t: T
  beforeEach(async () => {
    vi.useFakeTimers()
    // Monday 19 Oct 2026, a spring week under content v2.
    vi.setSystemTime(Date.UTC(2026, 9, 19, 6, 5, 3))
    t = convexTest(schema, modules)
    await runIdleAnglerTick(t)
    await t.mutation(internal.idleAngler.operations.setActiveContentVersion, { contentVersion: 'v2' })
  })
  afterEach(() => vi.useRealTimers())

  const as = (alias: string) => t.withIdentity({ issuer: 'issuer', subject: alias })
  const angler = async (id: Id<'anglers'>) => (await t.run(async (ctx) => await ctx.db.get(id)))!
  const addFish = async (anglerId: Id<'anglers'>, fish: Array<[string, number, number]>) =>
    await t.run(async (ctx) => {
      const ids = []
      for (const [speciesId, grams, value] of fish) ids.push(await ctx.db.insert('catches', { anglerId, speciesId, grams, value, caughtTick: 1, contentVersion: 'v2', createdAt: Date.now(), band: 'day' }))
      return ids
    })

  it('lists each water in the logbook common to epic, with v2 season visitors among their own rarity (issue #10)', async () => {
    await seedAngler(t, { logbook: logbookOf(['sea_trout']) }, 'Pat')
    const book = (await as('Pat').query(api.idleAngler.anglers.logbook, {}))!
    const ids = (water: string) => book.find((w: { water: { id: string } }) => w.water.id === water)!.species.map((s: { id: string }) => s.id)
    expect(ids('river_bend').slice(-2)).toEqual(['sea_trout', 'salmon'])
    expect(ids('harbour_pier').indexOf('garfish')).toBeLessThan(ids('harbour_pier').indexOf('sea_bass'))
    expect(ids('harbour_pier').at(-1)).toBe('thornback_ray')
  })

  it('puts three orders on the slate once orders unlock, and the Dock shows them with the fish that fit', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(['minnow', 'roach', 'rudd', 'perch']) }, 'Pat')
    await nextIdleAnglerTick(t)
    expect((await angler(id)).orders).toHaveLength(3)
    const dock = await as('Pat').query(api.idleAngler.anglers.dock, {})
    expect(dock.full.orders).toHaveLength(3)
    expect(dock.full.features).toMatchObject({ orders: true, trophies: false, deadbait: false })
    expect(dock.full.season).toMatchObject({ id: 'spring', name: 'Spring' })
  })

  it('lists owned passes and the ones on sale, with no name or price for later passes (issue #7)', async () => {
    await seedAngler(t, { access: ['waders'], logbook: logbookOf(MILLPOND_EIGHT) }, 'Pat')
    const dock = await as('Pat').query(api.idleAngler.anglers.dock, {})
    expect(dock.shop.access.map((a: { id: string; owned: boolean }) => [a.id, a.owned])).toEqual([['waders', true], ['pier_permit', false], ['rowing_boat', false]])
    expect(dock.shop.moreAccess).toBe(true)
    expect(JSON.stringify(dock.shop)).not.toMatch(/ice_auger|Ice Auger|3500/)
  })

  it('marks a companion goal off at once: selling a fish on the "Sell a fish" goal pays it and names the next', async () => {
    const id = await seedAngler(t, { goal: { rung: 1, castsAtStart: 0 }, counters: { ...(await seedCounters()), fishCaught: 1 } }, 'Pat')
    const [fish] = await addFish(id, [['roach', 200, 10]])
    await as('Pat').mutation(api.idleAngler.anglers.sellCatches, { operationId: 'sell-goal-1', catchIds: [fish!] })
    const after = await angler(id)
    expect(after).toMatchObject({ gold: 20, goal: { rung: 2 }, counters: { goalsReached: 1, fishSold: 1 } })
    const lines = await t.run(async (ctx) => await ctx.db.query('iaTickLogs').withIndex('by_anglerId_and_at_and_sequence', (q) => q.eq('anglerId', id)).collect())
    expect(lines.map((l) => l.summary)).toContain('Goal reached: Sell a fish. Next: Buy a tub of bread.')
  })

  it('holds a reached goal\'s coins for the Claim button under content v3, then pays them once', async () => {
    await t.mutation(internal.idleAngler.operations.setActiveContentVersion, { contentVersion: 'v3' })
    const id = await seedAngler(t, { goal: { rung: 1, castsAtStart: 0 }, counters: { ...(await seedCounters()), fishCaught: 1 } }, 'Pat')
    const [fish] = await addFish(id, [['roach', 200, 10]])
    await as('Pat').mutation(api.idleAngler.anglers.sellCatches, { operationId: 'sell-goal-v3', catchIds: [fish!] })
    expect(await angler(id)).toMatchObject({ gold: 10, goal: { rung: 2, unclaimed: [{ id: 'first_sale', coins: 10 }] } })
    const dock = await as('Pat').query(api.idleAngler.anglers.dock, {})
    expect(dock.full.goal.unclaimed).toEqual([{ id: 'first_sale', title: 'Sell a fish', coins: 10 }])
    const claimed = await as('Pat').mutation(api.idleAngler.full.claimGoal, { operationId: 'claim-goal-1' })
    expect(claimed).toMatchObject({ changed: true, gold: 20 })
    expect(await as('Pat').mutation(api.idleAngler.full.claimGoal, { operationId: 'claim-goal-1' })).toEqual(claimed)
    expect(await angler(id)).toMatchObject({ gold: 20, goal: { rung: 2 } })
    expect(await as('Pat').mutation(api.idleAngler.full.claimGoal, { operationId: 'claim-goal-2' })).toMatchObject({ ok: false, message: expect.stringMatching(/No goal reward/) })
  })

  it('reaches goals one at a time under content v4, each claimable, with ticks between claims and the device pointing to them (issue #8)', async () => {
    // A v2 angler: goals v2 already paid stay paid, and the switch sets nothing aside for them.
    const id = await seedAngler(t, { gold: 40, goal: { rung: 1, castsAtStart: 0 }, bait: { worms: 12, bread: 5 }, counters: { ...(await seedCounters()), fishCaught: 1 } }, 'Pat')
    await t.mutation(internal.idleAngler.operations.setActiveContentVersion, { contentVersion: 'v4' })
    await nextIdleAnglerTick(t)
    expect(await angler(id)).toMatchObject({ goal: { rung: 1 } })
    expect((await angler(id)).goal?.unclaimed).toBeUndefined()
    const gold = (await angler(id)).gold
    // One sale meets "Sell a fish"; the bread already bought meets "Buy a tub of bread", reached on the next evaluation.
    const [fish] = await addFish(id, [['roach', 200, 10]])
    await as('Pat').mutation(api.idleAngler.anglers.sellCatches, { operationId: 'sell-goal-v4', catchIds: [fish!] })
    expect(await angler(id)).toMatchObject({ gold: gold + 10, goal: { rung: 2, unclaimed: [{ id: 'first_sale', coins: 10 }] } })
    await nextIdleAnglerTick(t)
    const waiting = await angler(id)
    expect(waiting.goal).toMatchObject({ rung: 3, unclaimed: [{ id: 'first_sale', coins: 10 }, { id: 'buy_bread', coins: 10 }] })
    expect(waiting.gold).toBe(gold + 10)
    expect(await as('Pat').query(api.idleAngler.payload.preview, {})).toMatchObject({ goal_claim: { count: 2, coins: 20 } })
    // A claim, a tick, then the second claim: each reward paid once, oldest first.
    expect(await as('Pat').mutation(api.idleAngler.full.claimGoal, { operationId: 'claim-v4-1' })).toMatchObject({ changed: true })
    await nextIdleAnglerTick(t)
    expect((await angler(id)).goal?.unclaimed).toEqual([{ id: 'buy_bread', coins: 10 }])
    const before = (await angler(id)).gold
    expect(await as('Pat').mutation(api.idleAngler.full.claimGoal, { operationId: 'claim-v4-2' })).toMatchObject({ changed: true, gold: before + 10 })
    expect((await angler(id)).goal?.unclaimed).toBeUndefined()
    expect(await as('Pat').query(api.idleAngler.payload.preview, {})).toMatchObject({ goal_claim: null })
    const lines = await t.run(async (ctx) => await ctx.db.query('iaTickLogs').withIndex('by_anglerId_and_at_and_sequence', (q) => q.eq('anglerId', id)).collect())
    expect(lines.filter((l) => l.kind === 'goal').map((l) => l.summary)).toEqual(['Goal reached: Sell a fish. Next: Buy a tub of bread.', 'Goal reached: Buy a tub of bread. Next: Catch a fish on bread.'])
  })

  it('pays an order once for exactly the right fish, the receipt answering a retry', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(['minnow', 'roach', 'rudd', 'perch']), orders: [{ id: 'o1', kind: 'species', speciesId: 'roach', count: 2, bonus: 20 }] }, 'Pat')
    const [a, b, c] = await addFish(id, [['roach', 200, 10], ['roach', 300, 14], ['perch', 400, 18]])
    expect(await as('Pat').mutation(api.idleAngler.full.handOverOrder, { operationId: 'order-0001', orderId: 'o1', catchIds: [a!, c!] })).toMatchObject({ ok: false, message: expect.stringMatching(/do not fit/) })
    const first = await as('Pat').mutation(api.idleAngler.full.handOverOrder, { operationId: 'order-0002', orderId: 'o1', catchIds: [a!, b!] })
    expect(first).toMatchObject({ changed: true, gold: 56, count: 2 })
    expect(await as('Pat').mutation(api.idleAngler.full.handOverOrder, { operationId: 'order-0002', orderId: 'o1', catchIds: [a!, b!] })).toEqual(first)
    expect(await angler(id)).toMatchObject({ gold: 56, orders: [], counters: { ordersFilled: 1 } })
    expect(await as('Pat').mutation(api.idleAngler.full.handOverOrder, { operationId: 'order-0003', orderId: 'o1', catchIds: [c!] })).toMatchObject({ ok: false })
  })

  it('swaps one order a day', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(['minnow', 'roach', 'rudd', 'perch']) }, 'Pat')
    await nextIdleAnglerTick(t)
    const orders = (await angler(id)).orders!
    await as('Pat').mutation(api.idleAngler.full.swapFishmongerOrder, { operationId: 'swap-00001', orderId: orders[0]!.id })
    expect((await angler(id)).orders![0]).not.toEqual(orders[0])
    expect(await as('Pat').mutation(api.idleAngler.full.swapFishmongerOrder, { operationId: 'swap-00002', orderId: orders[1]!.id })).toMatchObject({ ok: false, message: expect.stringMatching(/swapped an order today/) })
  })

  it('turns a small fish into deadbait and refuses a big one', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(TEN) }, 'Pat')
    const [roach, perch] = await addFish(id, [['roach', 120, 10], ['perch', 400, 18]])
    expect(await as('Pat').mutation(api.idleAngler.full.useAsBait, { operationId: 'bait-00001', catchId: perch! })).toMatchObject({ ok: false, message: expect.stringMatching(/small fish/) })
    await as('Pat').mutation(api.idleAngler.full.useAsBait, { operationId: 'bait-00002', catchId: roach! })
    expect((await angler(id)).bait).toMatchObject({ deadbait: 3 })
    expect(await t.run(async (ctx) => await ctx.db.get(roach!))).toBeNull()
  })

  it('offers Use as bait only while the deadbait bucket has room for the fish', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(TEN), bait: { deadbait: 21 } }, 'Pat')
    const [roach] = await addFish(id, [['roach', 120, 10]])
    expect((await as('Pat').query(api.idleAngler.anglers.dock, {})).full.catchActions[roach!].bait).toBe(true)
    await t.run(async (ctx) => await ctx.db.patch(id, { bait: { deadbait: 22 } }))
    expect((await as('Pat').query(api.idleAngler.anglers.dock, {})).full.catchActions[roach!].bait).toBe(false)
  })

  it('mounts a big fish on a peg, shows it on the wall, and takes it down', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT), gold: 500 }, 'Pat')
    const [tench, small] = await addFish(id, [['tench', 2000, 58], ['tench', 600, 40]])
    expect(await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'mount-0001', catchId: small! })).toMatchObject({ ok: false, message: expect.stringMatching(/too small/) })
    expect(await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'mount-0002', catchId: tench! })).toMatchObject({ gold: 342 })
    const wall = await as('Pat').query(api.idleAngler.full.trophies, {})
    expect(wall).toMatchObject({ pegs: 6, wall: [{ name: 'Tench', grams: 2000, peg: 0 }], medals: [] })
    // D167: the Dock counts free pegs, so the cooler offers Mount only while one is free.
    expect((await as('Pat').query(api.idleAngler.anglers.dock, {})).full.pegs).toMatchObject({ pegs: 6, free: 5 })
    await as('Pat').mutation(api.idleAngler.full.takeDownTrophy, { operationId: 'down-00001', trophyId: wall.wall[0].id })
    expect((await as('Pat').query(api.idleAngler.full.trophies, {})).wall).toEqual([])
  })

  it('keeps a held fish from sales, orders and deadbait, and keeps one fish of each kind on the wall, the heaviest (D245, D246)', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(TEN), gold: 500, orders: [{ id: 'o1', kind: 'species', speciesId: 'roach', count: 1, bonus: 20 }, { id: 'o2', kind: 'species', speciesId: 'tench', count: 1, bonus: 20 }] }, 'Pat')
    const [big, bigger, roach] = await addFish(id, [['tench', 2000, 58], ['tench', 2400, 62], ['roach', 120, 10]])
    await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'hold-mount1', catchId: big! })
    const [lighter] = await addFish(id, [['tench', 1900, 57]])
    let dock = await as('Pat').query(api.idleAngler.anglers.dock, {})
    // D246: only the cooler's heaviest tench beats the wall; it is the wall fish, and the fishmonger never gets it.
    expect(dock.full.catchActions[bigger!]).toMatchObject({ mountCost: 162, replaces: 2000, outweighed: null })
    expect(dock.full.catchActions[lighter!]).toMatchObject({ mountCost: null, outweighed: { grams: 2400, by: 'cooler' } })
    expect(dock.full.catchActions[roach!]).toMatchObject({ mountCost: null, replaces: null, outweighed: null })
    expect(dock.full.orders.map((o: { catchIds: string[] }) => o.catchIds)).toEqual([[roach], [lighter]])
    for (const fish of [lighter!, roach!]) expect(await as('Pat').mutation(api.idleAngler.full.holdCatch, { operationId: `hold-on-${fish}`, catchId: fish, held: true })).toMatchObject({ changed: true })
    dock = await as('Pat').query(api.idleAngler.anglers.dock, {})
    expect(dock.catches.find((c: { id: string }) => c.id === lighter).held).toBe(true)
    expect(dock.full.orders.map((o: { catchIds: string[] }) => o.catchIds)).toEqual([[], []])
    expect(dock.full.catchActions[roach!].bait).toBe(false)
    expect(await as('Pat').mutation(api.idleAngler.anglers.sellCatches, { operationId: 'hold-sell01', catchIds: [lighter!] })).toMatchObject({ ok: false, message: expect.stringMatching(/set aside/) })
    expect(await as('Pat').mutation(api.idleAngler.full.handOverOrder, { operationId: 'hold-order1', orderId: 'o1', catchIds: [roach!] })).toMatchObject({ ok: false, message: expect.stringMatching(/set aside/) })
    expect(await as('Pat').mutation(api.idleAngler.full.useAsBait, { operationId: 'hold-bait01', catchId: roach! })).toMatchObject({ ok: false, message: expect.stringMatching(/set aside/) })
    // The heavier tench takes the lighter one's peg; a lighter one cannot go up beside it.
    expect(await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'hold-mount2', catchId: bigger! })).toMatchObject({ gold: 180 })
    expect((await as('Pat').query(api.idleAngler.full.trophies, {})).wall).toMatchObject([{ grams: 2400, peg: 0 }])
    expect((await as('Pat').query(api.idleAngler.anglers.dock, {})).full.catchActions[lighter!]).toMatchObject({ mountCost: null, outweighed: { grams: 2400, by: 'wall' } })
    expect(await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'hold-mount3', catchId: lighter! })).toMatchObject({ ok: false, message: expect.stringMatching(/heavier one/) })
    const lines = await t.run(async (ctx) => (await ctx.db.query('iaTickLogs').withIndex('by_anglerId_and_at_and_sequence', (q) => q.eq('anglerId', id)).collect()).map((l) => l.summary))
    expect(lines.filter((l) => l.includes('in place of'))).toEqual(['The 2.4 kg Tench goes up on the wall in place of the 2.0 kg one.'])
    expect((await angler(id)).counters.trophiesMounted).toBe(2)
    await as('Pat').mutation(api.idleAngler.full.holdCatch, { operationId: 'hold-off-01', catchId: roach!, held: false })
    expect(await as('Pat').mutation(api.idleAngler.anglers.sellCatches, { operationId: 'hold-sell02', catchIds: [roach!] })).toMatchObject({ changed: true, count: 1 })
  })

  it('swaps a heavier fish onto a full wall, sorted rarest then heaviest (D245, D246)', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(TEN), gold: 500 }, 'Pat')
    await t.run(async (ctx) => {
      const doc = (await ctx.db.get(id))!
      for (const [peg, [speciesId, grams]] of ([['minnow', 20], ['roach', 300], ['rudd', 300], ['perch', 600], ['bream', 2000], ['tench', 2000]] as const).entries()) await ctx.db.insert('iaTrophies', { anglerId: id, userId: doc.userId, kind: 'fish', speciesId, grams, water: 'millpond', at: peg, peg })
    })
    const [tench, eel] = await addFish(id, [['tench', 2600, 63], ['eel', 2000, 60]])
    const dock = await as('Pat').query(api.idleAngler.anglers.dock, {})
    expect(dock.full.pegs).toMatchObject({ pegs: 6, free: 0 })
    expect(dock.full.catchActions[tench!]).toMatchObject({ replaces: 2000 })
    expect(await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'full-eel01', catchId: eel! })).toMatchObject({ ok: false, message: expect.stringMatching(/Every peg/) })
    await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'full-tench1', catchId: tench! })
    const wall = (await as('Pat').query(api.idleAngler.full.trophies, {})).wall
    expect(wall).toHaveLength(6)
    expect(wall.find((w: { speciesId: string }) => w.speciesId === 'tench')).toMatchObject({ grams: 2600, peg: 5 })
  })

  it('holds one of every species from v7, and the Dock and wall read them all (D280)', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(TEN), gold: 20_000, pegs: 24 }, 'Pat')
    const mount = async (species: ReadonlyArray<{ id: string; water: string }>) =>
      await t.run(async (ctx) => {
        const doc = (await ctx.db.get(id))!
        for (const [peg, s] of species.entries()) await ctx.db.insert('iaTrophies', { anglerId: id, userId: doc.userId, kind: 'fish', speciesId: s.id, grams: 100, water: s.water, at: peg, peg })
      })
    const others = contentV7.species.filter((s) => s.id !== 'tench')
    await mount(others.slice(0, 24))
    const [tench] = await addFish(id, [['tench', 2600, 63]])
    expect(await as('Pat').mutation(api.idleAngler.full.buyMorePegs, { operationId: 'pegs-00001' })).toMatchObject({ ok: false })
    await t.mutation(internal.idleAngler.operations.setActiveContentVersion, { contentVersion: 'v7' })
    expect(await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'pegs-mount1', catchId: tench! })).toMatchObject({ ok: false, message: expect.stringMatching(/Every peg/) })
    for (const [n, pegs] of [36, 48, 58].entries()) {
      await as('Pat').mutation(api.idleAngler.full.buyMorePegs, { operationId: `pegs-0001${n}` })
      expect((await angler(id)).pegs).toBe(pegs)
    }
    await t.run(async (ctx) => { for (const row of await ctx.db.query('iaTrophies').withIndex('by_anglerId_and_kind', (q) => q.eq('anglerId', id).eq('kind', 'fish')).collect()) await ctx.db.delete(row._id) })
    await mount(others)
    expect((await as('Pat').query(api.idleAngler.anglers.dock, {})).full.pegs).toEqual({ pegs: 58, free: 1, next: null })
    await as('Pat').mutation(api.idleAngler.full.mountCatch, { operationId: 'pegs-mount2', catchId: tench! })
    const wall = (await as('Pat').query(api.idleAngler.full.trophies, {})).wall
    expect(new Set(wall.map((w: { speciesId: string }) => w.speciesId)).size).toBe(contentV7.species.length)
    expect((await as('Pat').query(api.idleAngler.anglers.dock, {})).full.pegs.free).toBe(0)
  })

  it('points the mount goal at the wall until a cooler fish is big enough, and shows trophy weights (issue #6)', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT), goal: { rung: 13, castsAtStart: 0 } }, 'Pat')
    const before = (await as('Pat').query(api.idleAngler.anglers.dock, {})).full
    expect(before.goal).toMatchObject({ line: 'Mount a fish on the wall', page: 'log', hint: "Catch a fish at 60% of its species' top weight, then mount it from the Cooler." })
    expect(before.trophies).toEqual({ minPercent: 60, fee: 100 })
    await addFish(id, [['tench', 1800, 58]])
    expect((await as('Pat').query(api.idleAngler.anglers.dock, {})).full.goal.page).toBe('cooler')
    const tench = (await as('Pat').query(api.idleAngler.anglers.logbook, {})).flatMap((w: { species: Array<{ id: string }> }) => w.species).find((s: { id: string }) => s.id === 'tench')
    expect(tench).toMatchObject({ maxGrams: 3000, trophyGrams: 1800 })
  })

  it('takes the angler out on a charter, spends the ticket and sails back to the Pier', async () => {
    const id = await seedAngler(t, { logbook: logbookOf(PIER_SIX), gold: 1000, waterId: 'harbour_pier', access: ['waders', 'pier_permit'], rodTier: 4, baitOnHook: 'strip', bait: { strip: 48 } }, 'Pat')
    expect(await as('Pat').mutation(api.idleAngler.anglers.travelTo, { operationId: 'sea-000001', waterId: 'deep_sea' })).toMatchObject({ ok: false, message: expect.stringMatching(/charter ticket/) })
    expect(await as('Pat').mutation(api.idleAngler.full.buyCharterTicket, { operationId: 'sea-000002' })).toMatchObject({ gold: 450 })
    await as('Pat').mutation(api.idleAngler.anglers.travelTo, { operationId: 'sea-000003', waterId: 'deep_sea' })
    await nextIdleAnglerTick(t)
    expect(await angler(id)).toMatchObject({ waterId: 'deep_sea', charterCasts: 96 })
    await t.run(async (ctx) => await ctx.db.patch(id, { charterCasts: 1 }))
    await nextIdleAnglerTick(t)
    expect((await angler(id)).charterCasts).toBe(0)
    await nextIdleAnglerTick(t)
    expect((await angler(id)).waterId).toBe('harbour_pier')
  })

  it('counts a first Open entry once and awards the weekend medals once', async () => {
    const ids = [await seedAngler(t, {}, 'Ana'), await seedAngler(t, {}, 'Bo'), await seedAngler(t, {}, 'Cy'), await seedAngler(t, {}, 'Di')]
    const saturday = Date.UTC(2026, 9, 24, 12, 0)
    const entries = await t.run(async (ctx) => {
      const out = []
      for (const [i, id] of ids.entries()) {
        const doc = (await ctx.db.get(id))!
        out.push((await recordCatch(ctx, doc, { waterId: 'millpond', speciesId: 'perch', grams: 300 + i * 100 }, saturday + i, true)).firstOpenEntry)
      }
      out.push((await recordCatch(ctx, (await ctx.db.get(ids[0]!))!, { waterId: 'millpond', speciesId: 'perch', grams: 250 }, saturday + 9, true)).firstOpenEntry)
      return out
    })
    expect(entries).toEqual([true, true, true, true, false])
    vi.setSystemTime(Date.UTC(2026, 9, 26, 0, 10))
    await t.mutation(internal.idleAngler.full.closeOpens, {})
    await t.mutation(internal.idleAngler.full.closeOpens, {})
    const after = await Promise.all(ids.map(angler))
    expect(after.map((a) => a.counters.medals ?? 0)).toEqual([0, 1, 1, 1])
    expect(after.map((a) => a.gold)).toEqual([0, 150, 300, 500])
    const medals = await t.run(async (ctx) => await ctx.db.query('iaTrophies').collect())
    expect(medals.map((m) => m.place).sort()).toEqual([1, 2, 3])
  })

  it('names the weekend Open from Monday and shows its board on the Dock, in Rankings and on the device (D240, D242)', async () => {
    await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT) }, 'Ana')
    const bo = await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT) }, 'Bo')
    await seedAngler(t, { logbook: logbookOf(['minnow', 'roach']) }, 'Cy')
    // Monday: the coming weekend's target at the Millpond (the Crucian Carp that week), with no place yet.
    const monday = await as('Ana').query(api.idleAngler.anglers.dock, {})
    expect(monday.open).toMatchObject({ waterId: 'millpond', target: { id: 'crucian_carp' }, on: false, own: null, startsAt: Date.UTC(2026, 9, 24), endsAt: Date.UTC(2026, 9, 26) })
    expect((await as('Cy').query(api.idleAngler.anglers.dock, {})).open).toBeNull()
    expect((await as('Ana').query(api.idleAngler.payload.preview, {})).board.label).toBe('This week at the Millpond')
    // D242: Monday to Friday the device names the coming target first in its stories, with no time.
    expect((await as('Ana').query(api.idleAngler.payload.preview, {})).stories[0]).toEqual({ kind: 'open', summary: 'Weekend Open: Crucian Carp on bread' })
    expect((await as('Cy').query(api.idleAngler.payload.preview, {})).stories.some((s: { kind: string }) => s.kind === 'open')).toBe(false)
    // Saturday: Bo enters; Ana sees the leader and the device shows the Open's board in place of the week's.
    vi.setSystemTime(Date.UTC(2026, 9, 24, 12, 0))
    await t.run(async (ctx) => {
      await recordCatch(ctx, (await ctx.db.get(bo))!, { waterId: 'millpond', speciesId: 'crucian_carp', grams: 900 }, Date.now(), true)
    })
    expect((await as('Ana').query(api.idleAngler.anglers.dock, {})).open).toMatchObject({ on: true, own: null, leader: { grams: 900, own: false } })
    expect((await as('Bo').query(api.idleAngler.anglers.dock, {})).open).toMatchObject({ on: true, own: { rank: 1, grams: 900 } })
    const device = (await as('Ana').query(api.idleAngler.payload.preview, {})).board
    expect(device.label).toBe('Crucian Carp Open at the Millpond')
    expect(device.rank_label).toBe('Not entered yet \u00b7 until Sun')
    expect(device.rows.map((r: { name: string }) => r.name)).toEqual(['Bo'])
    expect((await as('Ana').query(api.idleAngler.payload.preview, {})).stories.some((s: { kind: string; u?: number }) => s.kind === 'open' && s.u === undefined)).toBe(false)
    const board = await as('Ana').query(api.idleAngler.leaderboard.view, { waterId: 'millpond', period: 'open' })
    expect(board).toMatchObject({ open: { targetId: 'crucian_carp', on: true }, own: null })
    expect(board.entries.map((r: { name: string }) => r.name)).toEqual(['Bo'])
    // An angler below the Opens' unlock keeps the week's board on the device.
    expect((await as('Cy').query(api.idleAngler.payload.preview, {})).board.label).toBe('This week at the Millpond')
  })

  it('opens the logbook on the water being fished (D240)', async () => {
    await seedAngler(t, { waterId: 'river_bend', access: ['waders'] }, 'Pat')
    const book = (await as('Pat').query(api.idleAngler.anglers.logbook, {}))!
    expect(book.filter((w: { here: boolean }) => w.here).map((w: { water: { id: string } }) => w.water.id)).toEqual(['river_bend'])
  })

  it('hands one medal an angler a weekend, passes the other place down and says so (D230)', async () => {
    const ids = [await seedAngler(t, {}, 'Ana'), await seedAngler(t, {}, 'Bo'), await seedAngler(t, {}, 'Cy')]
    const saturday = Date.UTC(2026, 9, 24, 12, 0)
    await t.run(async (ctx) => {
      const docs = await Promise.all(ids.map(async (id) => (await ctx.db.get(id))!))
      // That week's targets are the Crucian Carp and the Grayling. Ana leads both waters: a 1,200 g crucian (75% of
      // 1,600) and a 900 g grayling (60% of 1,500). The crucian is her medal.
      await recordCatch(ctx, docs[0]!, { waterId: 'millpond', speciesId: 'crucian_carp', grams: 1200 }, saturday, true)
      await recordCatch(ctx, docs[1]!, { waterId: 'millpond', speciesId: 'crucian_carp', grams: 900 }, saturday + 1, true)
      await recordCatch(ctx, docs[0]!, { waterId: 'river_bend', speciesId: 'grayling', grams: 900 }, saturday + 2, true)
      await recordCatch(ctx, docs[2]!, { waterId: 'river_bend', speciesId: 'grayling', grams: 700 }, saturday + 3, true)
    })
    // On Sunday the Rankings card already says which of Ana's places will pass down.
    vi.setSystemTime(Date.UTC(2026, 9, 25, 12, 0))
    const card = await as('Ana').query(api.idleAngler.full.opens, {})
    expect(card.waters.filter((w: { own: unknown }) => w.own).map((w: { id: string; own: { rank: number; passes: boolean } }) => [w.id, w.own.rank, w.own.passes])).toEqual([
      ['millpond', 1, false],
      ['river_bend', 1, true],
    ])
    vi.setSystemTime(Date.UTC(2026, 9, 26, 0, 10))
    await t.mutation(internal.idleAngler.full.closeOpens, {})
    const after = await Promise.all(ids.map(angler))
    expect(after.map((a) => a.counters.medals ?? 0)).toEqual([1, 1, 1])
    // Ana gold at the Millpond (500), Bo silver there (300), Cy gold at River Bend (500) in Ana's place.
    expect(after.map((a) => a.gold)).toEqual([500, 300, 500])
    const medals = await t.run(async (ctx) => await ctx.db.query('iaTrophies').collect())
    expect(medals.map((m) => [m.water, m.place]).sort()).toEqual([
      ['millpond', 1],
      ['millpond', 2],
      ['river_bend', 1],
    ])
    const stories = await t.run(async (ctx) => (await ctx.db.query('iaTickLogs').withIndex('by_anglerId_and_at_and_sequence', (q) => q.eq('anglerId', ids[0]!)).collect()).filter((l) => l.kind === 'open').map((l) => l.summary))
    expect(stories).toEqual(['Gold in the Crucian Carp Open at the Millpond with 1.2 kg. 500 coins.', 'One medal a weekend: your gold in the Grayling Open at River Bend passed to the next angler.'])
    const awards = await t.run(async (ctx) => await ctx.db.query('iaOpenAwards').collect())
    // Every water gets its receipt, so a rerun awards nothing twice; only two held entries.
    expect(awards.filter((a) => a.awarded > 0).map((a) => [a.waterId, a.awarded]).sort()).toEqual([
      ['millpond', 2],
      ['river_bend', 1],
    ])
  })

  it('shows last weekend\'s Open results on the Dock from Monday until Nice (D247)', async () => {
    const ids = [await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT) }, 'Ana'), await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT) }, 'Bo'), await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT) }, 'Cy'), await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT) }, 'Di'), await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT) }, 'Ed')]
    const saturday = Date.UTC(2026, 9, 24, 12, 0)
    await t.run(async (ctx) => {
      for (const [i, id] of ids.slice(0, 4).entries()) await recordCatch(ctx, (await ctx.db.get(id))!, { waterId: 'millpond', speciesId: 'crucian_carp', grams: 1200 - i * 100 }, saturday + i, true)
    })
    // During the weekend there is no result yet, and before the Monday close neither.
    vi.setSystemTime(Date.UTC(2026, 9, 25, 12, 0))
    expect(await as('Ana').query(api.idleAngler.full.openResult, {})).toBeNull()
    vi.setSystemTime(Date.UTC(2026, 9, 26, 0, 5))
    expect(await as('Ana').query(api.idleAngler.full.openResult, {})).toBeNull()
    vi.setSystemTime(Date.UTC(2026, 9, 26, 0, 10))
    await t.mutation(internal.idleAngler.full.closeOpens, {})
    expect(await as('Ana').query(api.idleAngler.full.openResult, {})).toEqual({ period: 'o2026-10-24', results: [{ waterId: 'millpond', speciesId: 'crucian_carp', grams: 1200, rank: 1, entries: 4, more: false, winnerGrams: 1200, place: 1, prize: 500, passed: false }] })
    expect((await as('Di').query(api.idleAngler.full.openResult, {}))!.results[0]).toMatchObject({ rank: 4, entries: 4, place: null, prize: 0, winnerGrams: 1200 })
    expect(await as('Ed').query(api.idleAngler.full.openResult, {})).toBeNull()
    expect(await as('Ana').mutation(api.idleAngler.full.seeOpenResult, { operationId: 'open-seen-1', period: 'o2026-10-24' })).toMatchObject({ changed: true })
    expect(await as('Ana').query(api.idleAngler.full.openResult, {})).toBeNull()
    // Bo has not said Nice, but the next Open starting clears the card.
    vi.setSystemTime(Date.UTC(2026, 9, 31, 1, 0))
    expect(await as('Bo').query(api.idleAngler.full.openResult, {})).toBeNull()
  })

  it('lists each Open entered on the shelf, with its place, medal and whether it has closed (D250)', async () => {
    const ids = [await seedAngler(t, { logbook: logbookOf(MILLPOND_EIGHT) }, 'Ana'), await seedAngler(t, {}, 'Bo'), await seedAngler(t, {}, 'Cy')]
    const saturday = Date.UTC(2026, 9, 24, 12, 0)
    await t.run(async (ctx) => {
      const docs = await Promise.all(ids.map(async (id) => (await ctx.db.get(id))!))
      await recordCatch(ctx, docs[0]!, { waterId: 'millpond', speciesId: 'crucian_carp', grams: 1200 }, saturday, true)
      await recordCatch(ctx, docs[1]!, { waterId: 'millpond', speciesId: 'crucian_carp', grams: 1200 }, saturday - 1, true)
      await recordCatch(ctx, docs[0]!, { waterId: 'river_bend', speciesId: 'grayling', grams: 900 }, saturday + 2, true)
      await recordCatch(ctx, docs[2]!, { waterId: 'river_bend', speciesId: 'grayling', grams: 700 }, saturday + 3, true)
    })
    // On Sunday both are under way; Bo's equal fish came first, so Ana is second at the Millpond.
    vi.setSystemTime(Date.UTC(2026, 9, 25, 12, 0))
    expect((await as('Ana').query(api.idleAngler.full.trophies, {}))!.shelf).toEqual([
      { period: 'o2026-10-24', waterId: 'millpond', speciesId: 'crucian_carp', grams: 1200, rank: 2, closed: false, place: null, passed: false },
      { period: 'o2026-10-24', waterId: 'river_bend', speciesId: 'grayling', grams: 900, rank: 1, closed: false, place: null, passed: false },
    ])
    vi.setSystemTime(Date.UTC(2026, 9, 26, 0, 10))
    await t.mutation(internal.idleAngler.full.closeOpens, {})
    // Bo takes the Millpond gold and Ana River Bend's; her Millpond silver passes on (one medal a weekend), Cy takes River Bend's silver.
    const shelf = (await as('Ana').query(api.idleAngler.full.trophies, {}))!.shelf
    expect(shelf.map((r: { waterId: string; rank: number; place: number | null; closed: boolean; passed: boolean }) => [r.waterId, r.rank, r.place, r.closed, r.passed])).toEqual([
      ['millpond', 2, null, true, true],
      ['river_bend', 1, 1, true, false],
    ])
    expect((await as('Cy').query(api.idleAngler.full.trophies, {}))!.shelf.map((r: { place: number | null }) => r.place)).toEqual([2])
  })

  it('purges the wall and the shelf with the angler', async () => {
    const id = await seedAngler(t, {}, 'Pat')
    await t.run(async (ctx) => {
      const doc = (await ctx.db.get(id))!
      await ctx.db.insert('iaTrophies', { anglerId: id, userId: doc.userId, kind: 'fish', speciesId: 'tench', grams: 2000, water: 'millpond', at: 1, peg: 0 })
      await ctx.db.insert('iaTrophies', { anglerId: id, userId: doc.userId, kind: 'medal', speciesId: 'perch', grams: 600, water: 'millpond', at: 1, place: 1, periodKey: 'o2026-10-24' })
      while ((await purgeAngler(ctx, id, 50)) > 0);
    })
    expect(await t.run(async (ctx) => await ctx.db.query('iaTrophies').collect())).toEqual([])
  })
})
