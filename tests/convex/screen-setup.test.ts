// @vitest-environment edge-runtime
import { convexTest } from 'convex-test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, internal } from '@trmnl-games/backend/api'
import schema from '../../apps/backend/convex/schema'
import { sha256Hex } from '../../apps/backend/convex/lib/hash'
import { seedWorld, type T } from './helpers'

/** D257: a screen whose success callback was lost and whose first poll missed the 20-minute window. */
const modules = import.meta.glob('../../apps/backend/convex/**/*.ts')
const NOW = Date.UTC(2026, 11, 4, 10, 0)
const UUID_A = 'aaaaaaaa-1111-4aed-8464-bad68368e97c'
const UUID_B = 'bbbbbbbb-2222-4aed-8464-bad68368e97c'

const link = (t: T, alias: string, token: string, heroName?: string) =>
  t.mutation(internal.trmnl.linkInstall, { tokenIdentifier: `issuer|${alias}`, tokenHash: sha256Hex(token), publicAlias: alias, ...(heroName ? { heroName } : {}), timezone: 'UTC' })
const poll = (t: T, token: string, uuid: string) =>
  t.fetch('/trmnl/v1/screen', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ user_uuid: uuid }).toString() })
const as = (t: T, alias: string) => t.withIdentity({ tokenIdentifier: `issuer|${alias}`, subject: alias })
const grant = (t: T, token: string) => t.run(async (ctx) => await ctx.db.query('trmnlGrants').withIndex('by_tokenHash', (q) => q.eq('tokenHash', sha256Hex(token))).unique())

describe('Finish setup for a screen that missed its install window (D257)', () => {
  let t: T
  beforeEach(async () => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    vi.stubEnv('CONVEX_SITE_URL', 'https://example.convex.site')
    t = convexTest(schema, modules)
    await seedWorld(t)
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs() })

  it('shows the setup screen instead of a 404, then confirms once the owner reopens the window', async () => {
    await link(t, 'Ana', 'token-ana', 'Baz')
    vi.setSystemTime(NOW + 21 * 60_000)

    const stuck = await poll(t, 'token-ana', UUID_A)
    expect(stuck.status).toBe(200)
    const vars = (await stuck.json()).merge_variables
    expect(vars.data_state).toBe('unlinked')
    expect(vars.qr_label).toBe('Scan to finish setup')
    expect(vars.hero_tick).toBeNull()
    expect((await grant(t, 'token-ana'))?.unconfirmedScreenAt).toBe(NOW + 21 * 60_000)

    const me = await as(t, 'Ana').query(api.users.me, {})
    expect(me && 'screenSetup' in me ? me.screenSetup : undefined).toEqual({ lastTriedAt: NOW + 21 * 60_000, openUntil: null })

    const reopened = await as(t, 'Ana').mutation(api.trmnl.finishScreenSetup, {})
    expect(reopened.reopened).toBe(1)
    // A screen on a slow refresh still makes it: the reopened window lasts a day.
    vi.setSystemTime(NOW + 5 * 60 * 60_000)
    const fixed = await poll(t, 'token-ana', UUID_A)
    expect(fixed.status).toBe(200)
    expect((await fixed.json()).merge_variables.data_state).not.toBe('unlinked')

    const instance = await t.run(async (ctx) => await ctx.db.query('trmnlInstances').withIndex('by_uuid', (q) => q.eq('uuid', UUID_A)).unique())
    expect(instance).toMatchObject({ state: 'active', confirmedBy: 'screen_request' })
    expect((await t.run(async (ctx) => await ctx.db.query('heroes').first()))?.activationState).toBe('active')
    expect((await grant(t, 'token-ana'))?.unconfirmedScreenAt).toBeUndefined()
    const after = await as(t, 'Ana').query(api.users.me, {})
    expect(after && 'screenSetup' in after ? after.screenSetup : undefined).toBeNull()
  })

  it('rewrites the mark at most hourly while the screen keeps polling', async () => {
    await link(t, 'Ana', 'token-ana', 'Baz')
    vi.setSystemTime(NOW + 21 * 60_000)
    await poll(t, 'token-ana', UUID_A)
    vi.setSystemTime(NOW + 50 * 60_000)
    await poll(t, 'token-ana', UUID_A)
    expect((await grant(t, 'token-ana'))?.unconfirmedScreenAt).toBe(NOW + 21 * 60_000)
    vi.setSystemTime(NOW + 90 * 60_000)
    await poll(t, 'token-ana', UUID_A)
    expect((await grant(t, 'token-ana'))?.unconfirmedScreenAt).toBe(NOW + 90 * 60_000)
  })

  it('shows the setup screen, not the hero, when the owner plays on another screen', async () => {
    await link(t, 'Ana', 'token-one', 'Baz')
    await t.mutation(internal.trmnl.confirmInstance, { tokenHash: sha256Hex('token-one'), uuid: UUID_B, confirmedBy: 'success_callback' })
    await link(t, 'Ana', 'token-two')
    vi.setSystemTime(NOW + 21 * 60_000)
    const vars = (await (await poll(t, 'token-two', UUID_A)).json()).merge_variables
    expect(vars.data_state).toBe('unlinked')
    expect(vars.hero_tick).toBeNull()
  })

  it('still answers 404 to unknown tokens and does nothing for an owner with no stuck screen', async () => {
    expect((await poll(t, 'nobody-token', UUID_A)).status).toBe(404)
    await link(t, 'Ana', 'token-ana', 'Baz')
    expect(await as(t, 'Ana').mutation(api.trmnl.finishScreenSetup, {})).toEqual({ reopened: 0, openUntil: null })
    expect(await t.run(async (ctx) => (await ctx.db.query('trmnlInstallAttempts').collect()).filter((row) => row.reopened).length)).toBe(0)
  })

  it("only reopens the signed-in owner's own grants", async () => {
    await link(t, 'Ana', 'token-ana', 'Baz')
    await link(t, 'Bo', 'token-bo', 'Pip')
    vi.setSystemTime(NOW + 21 * 60_000)
    await poll(t, 'token-ana', UUID_A)
    expect((await as(t, 'Bo').mutation(api.trmnl.finishScreenSetup, {})).reopened).toBe(0)
    await poll(t, 'token-ana', UUID_A)
    expect(await t.run(async (ctx) => await ctx.db.query('trmnlInstances').collect())).toHaveLength(0)
  })

  it('drops the offer when the stuck screen is uninstalled, and keeps reopened windows out of the install funnel', async () => {
    await link(t, 'Ana', 'token-ana', 'Baz')
    vi.setSystemTime(NOW + 21 * 60_000)
    await poll(t, 'token-ana', UUID_A)
    await as(t, 'Ana').mutation(api.trmnl.finishScreenSetup, {})
    const summary = await t.query(internal.trmnl.installSummary, {})
    expect(summary.find((row) => row.game === 'desk-crawler')?.connected).toBe(1)
    expect(await t.mutation(internal.trmnl.uninstallInstance, { tokenHash: sha256Hex('token-ana'), uuid: UUID_A })).toBe(false)
    expect((await grant(t, 'token-ana'))?.unconfirmedScreenAt).toBeUndefined()
  })
})
