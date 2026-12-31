// @vitest-environment edge-runtime
import { convexTest } from 'convex-test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, internal } from '@trmnl-games/backend/api'
import schema from '../../apps/backend/convex/schema'
import { setCurrentHero } from '../../apps/backend/convex/lib/gameProfile'
import { RARITY_TALLY_MS } from '../../apps/backend/convex/lib/engine/publication'
import { runTick, seedHero, seedWorld, type T } from './helpers'
import { runIdleAnglerTick, seedAngler } from './idleAnglerHelpers'

const modules = import.meta.glob('../../apps/backend/convex/**/*.ts')
const SLOT = Date.UTC(2026, 9, 3, 10, 0, 0)
const PUBLISH_SLOT = Date.UTC(2026, 9, 3, 10, 45, 1)
const HOUR = 3_600_000

const as = (t: T, subject: string) => t.withIdentity({ issuer: 'issuer', subject })
const heroProfiles = (t: T) => t.run(async (ctx) => await ctx.db.query('deskCrawlerProfiles').collect())

/** Put a seeded hero behind a profile row with no card yet, as production rows were before D273. */
async function withProfile(t: T, heroId: Awaited<ReturnType<typeof seedHero>>) {
  await t.run(async (ctx) => {
    const hero = (await ctx.db.get(heroId))!
    await setCurrentHero(ctx, (await ctx.db.get(hero.userId))!, heroId)
    const profile = (await ctx.db.query('deskCrawlerProfiles').withIndex('by_userId', (q) => q.eq('userId', hero.userId)).unique())!
    await ctx.db.patch(profile._id, { activeHeroCard: undefined })
  })
}

describe('small copies of what other players see (D273)', () => {
  let t: T
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(SLOT)
    t = convexTest(schema, modules)
  })
  afterEach(() => vi.useRealTimers())

  it('fills a missing hero card on the tick, and a hidden page loses its link at once', async () => {
    await seedWorld(t, { lastPublishedAt: SLOT - 1000 })
    await seedHero(t, {}, 'Ana')
    const bo = await seedHero(t, { name: 'Bolt' }, 'Bo')
    await withProfile(t, bo)
    await runTick(t)
    expect((await heroProfiles(t)).map((p) => p.activeHeroCard)).toEqual([{ name: 'Bolt', public: true }])
    const seen = async () => (await as(t, 'Ana').query(api.presence.here, {}))!.named
    expect(await seen()).toMatchObject([{ name: 'Bo', heroName: 'Bolt', profile: true }])
    await as(t, 'Bo').mutation(api.heroes.setPublicProfile, { operationId: 'hide-page-1', visible: false })
    expect(await seen()).toMatchObject([{ name: 'Bo', heroName: 'Bolt', profile: false }])
  })

  it('corrects a card that disagrees with its hero', async () => {
    await seedWorld(t, { lastPublishedAt: SLOT - 1000 })
    const bo = await seedHero(t, { name: 'Bolt', publicProfile: false }, 'Bo')
    await withProfile(t, bo)
    await t.run(async (ctx) => await ctx.db.patch((await ctx.db.query('deskCrawlerProfiles').first())!._id, { activeHeroCard: { name: 'Old', public: true } }))
    await runTick(t)
    expect((await heroProfiles(t))[0]!.activeHeroCard).toEqual({ name: 'Bolt', public: false })
  })

  it('names nobody whose current hero is another one', async () => {
    await seedWorld(t, { lastPublishedAt: SLOT - 1000 })
    await seedHero(t, {}, 'Ana')
    const bo = await seedHero(t, {}, 'Bo')
    await withProfile(t, bo)
    await runTick(t)
    const other = await seedHero(t, {}, 'Cy')
    await t.run(async (ctx) => await ctx.db.patch((await ctx.db.query('deskCrawlerProfiles').first())!._id, { activeHeroId: other }))
    expect(await as(t, 'Ana').query(api.presence.here, {})).toMatchObject({ others: 1, named: [] })
  })

  it('hides an angler page on the water list at once', async () => {
    await seedAngler(t, {}, 'Fin')
    await seedAngler(t, {}, 'Gil')
    vi.setSystemTime(SLOT + 5 * 60_000)
    await runIdleAnglerTick(t)
    expect((await as(t, 'Fin').query(api.idleAngler.presence.here, {}))!.named).toMatchObject([{ name: 'Gil', profile: true }])
    await as(t, 'Gil').mutation(api.idleAngler.anglers.setPublicProfile, { operationId: 'hide-page-2', visible: false })
    expect((await as(t, 'Fin').query(api.idleAngler.presence.here, {}))!.named).toMatchObject([{ name: 'Gil', profile: false }])
  })
})

describe('rarity is counted every six hours (D273)', () => {
  let t: T
  beforeEach(() => {
    vi.useFakeTimers()
    t = convexTest(schema, modules)
  })
  afterEach(() => vi.useRealTimers())

  it('republishes the last tally in between, then counts again', async () => {
    vi.setSystemTime(PUBLISH_SLOT)
    await seedWorld(t, { lastPublishedAt: PUBLISH_SLOT - HOUR - 1000 })
    const heroId = await seedHero(t, {}, 'Ana')
    await runTick(t)
    const latest = () => t.run(async (ctx) => (await ctx.db.query('achievementStats').order('desc').first())!)
    const first = await latest()
    expect(first.talliedAt).toBe(first.scoreAt)
    expect(first.totalPlayers).toBe(1)
    // An unlock after the count, and a player who joined since, wait for the next one.
    await t.run(async (ctx) => await ctx.db.insert('heroAchievements', { userId: (await ctx.db.get(heroId))!.userId, heroId, achievementId: 'levels_4', unlockedAt: Date.now(), tick: 1, catalogVersion: 1 }))
    await seedHero(t, {}, 'Bo')
    vi.setSystemTime(PUBLISH_SLOT + HOUR)
    await runTick(t)
    const carried = await latest()
    expect(carried.scoreAt).toBe(first.scoreAt + HOUR)
    expect(carried).toMatchObject({ counts: first.counts, totalPlayers: 1, talliedAt: first.scoreAt })
    vi.setSystemTime(PUBLISH_SLOT + RARITY_TALLY_MS)
    await runTick(t)
    const again = await latest()
    expect(again.talliedAt).toBe(first.scoreAt + RARITY_TALLY_MS)
    expect(again.totalPlayers).toBe(2)
    expect(again.counts.levels_4).toBe(1)
  })
})

describe('a finished recap is counted once (D274)', () => {
  let t: T
  beforeEach(() => {
    vi.useFakeTimers()
    t = convexTest(schema, modules)
  })
  afterEach(() => vi.useRealTimers())

  const NIGHT_END = Date.UTC(2026, 9, 3, 7)
  const UUID = 'uuid-ana'

  /** An active installation, and eight ticks of adventures before the night ends. */
  async function playedNight() {
    vi.setSystemTime(NIGHT_END - 2 * HOUR)
    await seedWorld(t, { lastPublishedAt: NIGHT_END - 2 * HOUR })
    const heroId = await seedHero(t, {}, 'Ana')
    await withProfile(t, heroId)
    const instanceId = await t.run(async (ctx) => {
      const userId = (await ctx.db.get(heroId))!.userId
      const grantId = await ctx.db.insert('trmnlGrants', { userId, tokenHash: 'hash', state: 'active', createdAt: Date.now() } as never)
      return await ctx.db.insert('trmnlInstances', { grantId, userId, uuid: UUID, state: 'active', confirmedBy: 'success_callback', createdAt: Date.now() })
    })
    for (let i = 0; i < 8; i += 1) {
      vi.setSystemTime(NIGHT_END - 2 * HOUR + i * 15 * 60_000 + 1000)
      await runTick(t)
    }
    return { heroId, instanceId }
  }
  const poll = async (now: number, utcOffset = 0) => {
    const result = await t.query(internal.trmnlPayload.forInstance, { tokenHash: 'hash', uuid: UUID, now, instanceName: null, utcOffset })
    if (result?.outcome !== 'payload') throw new Error('no payload')
    return result
  }

  it('waits for the period to settle, stores the digest, then answers from it', async () => {
    const { heroId, instanceId } = await playedNight()
    expect((await poll(NIGHT_END + 60_000)).recap).toBeUndefined()
    const now = NIGHT_END + 20 * 60_000
    const first = await poll(now)
    expect(first.payload.recap.events).toBeGreaterThan(0)
    expect(first.recap).toMatchObject({ heroId, to: NIGHT_END })
    await t.mutation(internal.trmnl.recordScreenServed, { instanceId, at: now, recap: first.recap! })
    // Without its log the period could only be answered from the stored digest.
    await t.run(async (ctx) => { for (const log of await ctx.db.query('tickLogs').collect()) await ctx.db.delete(log._id) })
    const second = await poll(now + 60_000)
    expect(second.payload.recap).toEqual(first.payload.recap)
    expect(second.recap).toBeUndefined()
    expect(second.screenServedFor).toBeUndefined()
  })

  it('counts again for another period, another offset and another hero', async () => {
    const { instanceId } = await playedNight()
    const now = NIGHT_END + 20 * 60_000
    await t.mutation(internal.trmnl.recordScreenServed, { instanceId, at: now, recap: (await poll(now)).recap! })
    expect((await poll(now + 12 * HOUR)).recap?.to).toBe(NIGHT_END + 12 * HOUR)
    expect((await poll(now, 3600)).recap?.to).toBe(NIGHT_END - HOUR)
    const other = await seedHero(t, {}, 'Bo')
    await t.run(async (ctx) => {
      const row = (await ctx.db.get(instanceId))!
      await ctx.db.patch(instanceId, { recap: { ...row.recap!, heroId: other } })
    })
    expect((await poll(now)).recap).toBeDefined()
  })
})

describe('smaller hero documents (D274)', () => {
  it('shrinks an old visit checkpoint on the tick without changing what the return recap says', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(SLOT)
    const t = convexTest(schema, modules)
    await seedWorld(t, { lastPublishedAt: SLOT - 1000 })
    const heroId = await seedHero(t, {}, 'Ana')
    await t.run(async (ctx) => {
      const hero = (await ctx.db.get(heroId))!
      await ctx.db.patch(heroId, { companionVisitBaseline: { at: SLOT - HOUR, level: 1, lifetimeXp: 0, logSequence: hero.logSequence, counters: hero.counters } })
    })
    await runTick(t)
    const hero = await t.run(async (ctx) => (await ctx.db.get(heroId))!)
    expect(Object.keys(hero.companionVisitBaseline!.counters).sort()).toEqual(['combatWins', 'deaths', 'goldEarned', 'itemsFound'])
    expect((await as(t, 'Ana').query(api.heroes.returnSummary, {})).counters).toMatchObject({ combatWins: hero.counters.combatWins })
    vi.useRealTimers()
  })

  it('gives the Hero page the badges the Achievements page lists', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(SLOT)
    const t = convexTest(schema, modules)
    await seedWorld(t, { lastPublishedAt: SLOT - 1000 })
    const heroId = await seedHero(t, {}, 'Ana')
    await runTick(t)
    const both = async () => ({ near: await as(t, 'Ana').query(api.achievements.near, {}), all: (await as(t, 'Ana').query(api.achievements.mine, {})).withinReach })
    const before = await both()
    expect(before.near!.length).toBeGreaterThan(0)
    expect(before.near).toEqual(before.all)
    // Another hero of the account already earned the nearest one.
    await t.run(async (ctx) => await ctx.db.insert('heroAchievements', { userId: (await ctx.db.get(heroId))!.userId, heroId, achievementId: before.near![0]!.id, unlockedAt: Date.now(), tick: 1, catalogVersion: 1 }))
    const after = await both()
    expect(after.near!.map((item) => item.id)).not.toContain(before.near![0]!.id)
    expect(after.near).toEqual(after.all)
    vi.useRealTimers()
  })
})

describe('lighter ticks (D275)', () => {
  let t: T
  beforeEach(async () => {
    vi.useFakeTimers()
    vi.setSystemTime(SLOT)
    t = convexTest(schema, modules)
    await seedWorld(t, { lastPublishedAt: SLOT - 1000 })
  })
  afterEach(() => vi.useRealTimers())

  it('publishes who is where, counts the floors, and keeps no list on the finished run', async () => {
    await seedHero(t, {}, 'Ana')
    await seedHero(t, {}, 'Bo')
    await runTick(t)
    const stored = await t.run(async (ctx) => ({ run: (await ctx.db.query('simulationRuns').first())!, floors: await ctx.db.query('floorPresence').collect(), tally: (await ctx.db.query('officeCensus').first())! }))
    expect(stored.run.state).toBe('completed')
    expect(stored.run.censusPresence).toBeUndefined()
    expect(stored.floors.length).toBeGreaterThan(0)
    expect(stored.tally.floors).toEqual(Object.fromEntries(stored.floors.map((row) => [row.biomeId, row.count])))
    // The hero's own floor does not count the hero.
    const hero = await as(t, 'Ana').query(api.heroes.mine, {})
    const here = await as(t, 'Ana').query(api.presence.here, {})
    expect(hero.biomes.find((biome: { id: string }) => biome.id === hero.biomeId).others).toBe(here!.others)
  })

  it('leaves a water row alone while the same anglers fish there', async () => {
    await seedAngler(t, {}, 'Fin')
    await seedAngler(t, {}, 'Gil')
    const row = () => t.run(async (ctx) => (await ctx.db.query('waterPresence').first())!)
    vi.setSystemTime(SLOT + 5 * 60_000)
    await runIdleAnglerTick(t)
    const first = await row()
    expect(first.count).toBe(2)
    vi.setSystemTime(SLOT + 20 * 60_000)
    await runIdleAnglerTick(t)
    const second = await row()
    const same = JSON.stringify(first.members) === JSON.stringify(second.members)
    expect(second.asOfTick).toBe(same ? first.asOfTick : first.asOfTick + 1)
  })

  it('finds the newest log line without the hero document', async () => {
    const heroId = await seedHero(t, {}, 'Ana')
    await runTick(t)
    const newest = await t.run(async (ctx) => (await ctx.db.query('tickLogs').withIndex('by_heroId_and_at_and_sequence', (q) => q.eq('heroId', heroId)).order('desc').first())!)
    expect((await as(t, 'Ana').query(api.heroes.latestLog, {})).id).toBe(newest._id)
  })
})

describe('the world row live queries read (D278)', () => {
  let t: T
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(PUBLISH_SLOT)
    t = convexTest(schema, modules)
  })
  afterEach(() => vi.useRealTimers())
  const pins = () => t.run(async (ctx) => await ctx.db.query('worldPins').collect())
  const world = () => t.run(async (ctx) => (await ctx.db.query('worldState').first())!)

  it('is filled by the first tick, follows a publication, and stays put on an ordinary tick', async () => {
    await seedWorld(t, { lastPublishedAt: PUBLISH_SLOT - HOUR - 1000 })
    await seedHero(t, {}, 'Ana')
    expect((await as(t, 'Ana').query(api.leaderboard.view, {})).published).toBe(false)
    await runTick(t)
    const first = await pins()
    expect(first).toHaveLength(1)
    expect(first[0]).toMatchObject({ game: 'desk-crawler', publishedPublicationId: (await world()).publishedPublicationId })
    expect(await as(t, 'Ana').query(api.leaderboard.view, {})).toMatchObject({ published: true, own: { rank: 1 } })
    vi.setSystemTime(PUBLISH_SLOT + 15 * 60_000)
    await runTick(t)
    expect(await pins()).toEqual(first)
    vi.setSystemTime(PUBLISH_SLOT + HOUR)
    await runTick(t)
    expect((await pins())[0]!.publishedPublicationId).toBe((await world()).publishedPublicationId)
    expect((await pins())[0]!.publishedPublicationId).not.toBe(first[0]!.publishedPublicationId)
  })

  it('switches catalogs with the world, and a tick corrects a row that disagrees', async () => {
    await seedWorld(t, { lastPublishedAt: PUBLISH_SLOT })
    await seedHero(t, {}, 'Ana')
    await runTick(t)
    await t.mutation(internal.world.setActiveContentVersion, { contentVersion: 'v2' })
    expect((await pins())[0]!.activeContentVersion).toBe('v2')
    await t.run(async (ctx) => await ctx.db.patch((await ctx.db.query('worldPins').first())!._id, { activeContentVersion: 'v1' }))
    vi.setSystemTime(PUBLISH_SLOT + 15 * 60_000)
    await runTick(t)
    expect((await pins())[0]!.activeContentVersion).toBe('v2')
  })
})
