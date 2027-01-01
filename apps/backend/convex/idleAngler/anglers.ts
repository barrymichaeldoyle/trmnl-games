import { v } from 'convex/values'
import { contentV1 } from '@trmnl-games/idle-angler/content'
import { sortByRarity } from '@trmnl-games/idle-angler/content/order'
import { activeBait, baitOf, bitePermille, canFish, coolerOf, forecastBlock, nextTitle, rodOf, speciesLogged, titleFor, unlocked, waterOf, waterRankFor, type AnglerState, type IdleAnglerCatalog, type WaterId } from '@trmnl-games/idle-angler/sim'
import { buyAccess, buyBait, buyCooler, buyRod, nextAccess, nextCooler, nextRod, sell, setBait, travel, tubsThatFit, type ShopResult } from '@trmnl-games/idle-angler/sim/shop'
import { conditionsAt } from '@trmnl-games/idle-angler/sim/simulate'
import { forecastFor } from '@trmnl-games/idle-angler/sim/seed'
import type { Doc } from '../_generated/dataModel'
import { mutation, query, type MutationCtx, type QueryCtx } from '../_generated/server'
import { appError } from '../lib/errors'
import { pagePublic } from '../lib/publicPage'
import { currentUser, intentReturns, isIntentRefusal, runIntent, type IntentRefusal, type IntentResult } from '../lib/intent'
import { readEngineWorld, readWorldPins, type WorldPins } from '../lib/engine/world'
import { fromAnglerState, toAnglerState } from './adapter'
import { waterCounts } from './presence'
import { currentAngler, idleAnglerProfile, syncAnglerPublic } from './profile'
import { IDLE_ANGLER_RUNTIME, IDLE_ANGLER_SCHEDULE } from './runtime'
import { awardAfterAnglerIntent } from './achievements'
import { accessId, baitClass, waterId } from './validators'
import { MAX_RECAP_STORIES, RECAP_MS } from '@trmnl-games/idle-angler/payload'
import { fullDock } from './dockFull'
import { MOUNTED_MAX, anglerOpen } from './records'

/**
 * Idle Angler companion API (idle-angler.md "Selling and the shop"). Every change is
 * a receipted, rate-limited intent on the owner's own angler; rules come from the
 * pure shop module so the companion, the harness and the tick agree.
 */

export const MAX_SELL = 24
/** D245: a held fish stays in the cooler until it is let go. */
export const HELD_REFUSAL = 'That fish is set aside. Let it go first.'

export async function worldContentOf(ctx: QueryCtx): Promise<{ world: Doc<'worldState'> | null; content: IdleAnglerCatalog }> {
  const world = await readEngineWorld(ctx, IDLE_ANGLER_RUNTIME)
  return { world, content: (world && IDLE_ANGLER_RUNTIME.content(world.activeContentVersion)) ?? contentV1 }
}

/** The catalog and seed for queries that do not show the tick itself, so they run once per tick, not three times (D278). */
export async function pinnedContentOf(ctx: QueryCtx): Promise<{ world: WorldPins | null; content: IdleAnglerCatalog }> {
  const world = await readWorldPins(ctx, IDLE_ANGLER_RUNTIME)
  return { world, content: (world && IDLE_ANGLER_RUNTIME.content(world.activeContentVersion)) ?? contentV1 }
}

/** Intents need an activated, healthy angler. */
export async function playableAngler(ctx: QueryCtx, user: Doc<'users'>): Promise<Doc<'anglers'>> {
  const angler = await currentAngler(ctx, user)
  if (angler === null) throw appError('HERO_NOT_FOUND', 'No angler yet.')
  if (angler.activationState !== 'active') throw appError('TRMNL_REQUIRED', 'Save Idle Angler in TRMNL to start fishing.')
  if (angler.simulationState === 'quarantined') throw appError('SERVICE_PAUSED', 'This angler is paused for a service check.')
  return angler
}

export const REFUSAL: Record<string, string> = {
  NOT_ENOUGH_GOLD: 'Not enough coins yet.',
  MAX_TIER: 'You already have the best one.',
  ALREADY_OWNED: 'You already have that.',
  BAIT_FULL: 'That would hold more bait than the tub allows.',
  LOCKED: 'That is not open to you yet.',
  UNKNOWN: 'That item is not in the shop.',
  SAME_WATER: 'You are already fishing there.',
  NOT_USED_HERE: 'That bait is not used here.',
  CLOSED: 'Frozen Tarn is only open in winter.',
  NO_TICKET: 'Book a charter ticket in the tackle shop first.',
  TICKET_HELD: 'You already hold a charter ticket.',
  TOO_SMALL: 'That fish is too small to mount.',
  WALL_FULL: 'Every peg on the wall is taken.',
  NOT_BIGGER: 'Your wall already has a heavier one of these.',
  NOT_BAIT_FISH: 'Only small fish go on the hook as deadbait.',
}

export async function commandLog(ctx: MutationCtx, angler: Doc<'anglers'>, operation: string, summary: string, gold = 0): Promise<number> {
  const sequence = angler.logSequence + 1
  const at = Date.now()
  await ctx.db.insert('iaTickLogs', { anglerId: angler._id, source: 'command', sequence, at, kind: 'system', summary: summary.slice(0, 90), detail: { v: 1, operation }, deltas: { gold } })
  // D229: a command is the owner's sign of life for the quiet-owner sweep.
  await ctx.db.patch(angler._id, { lastCommandAt: at })
  return sequence
}

/** Apply a pure shop result to the angler, with a command log line. */
async function applyShop(ctx: MutationCtx, angler: Doc<'anglers'>, result: ShopResult, operation: string, summary: (next: AnglerState) => string): Promise<IntentResult> {
  if (!result.ok) throw appError('INVALID_STATE', REFUSAL[result.code] ?? 'That is not possible right now.')
  const sequence = await commandLog(ctx, angler, operation, summary(result.angler), -result.spent)
  await ctx.db.patch(angler._id, { ...fromAnglerState(result.angler), logSequence: sequence })
  // A better rod can earn a Rods tier.
  const { world, content } = await worldContentOf(ctx)
  await awardAfterAnglerIntent(ctx, angler, content, world?.currentTick ?? 0)
  return { changed: true, gold: result.angler.gold }
}

export function shopIntent(operation: string, apply: (content: IdleAnglerCatalog, angler: AnglerState, input: Record<string, unknown>) => ShopResult, summary: (next: AnglerState, content: IdleAnglerCatalog, input: Record<string, unknown>) => string) {
  return async (ctx: MutationCtx, operationId: string, input: Record<string, unknown>) =>
    await runIntent(ctx, operationId, operation, input, async (user) => {
      const angler = await playableAngler(ctx, user)
      const { content } = await worldContentOf(ctx)
      return await applyShop(ctx, angler, apply(content, toAnglerState(angler), input), operation, (next) => summary(next, content, input))
    })
}

export const intentResult = intentReturns({ operationId: v.string(), changed: v.boolean(), gold: v.optional(v.number()), count: v.optional(v.number()) })
export const strip = (r: (IntentResult & { operationId: string }) | IntentRefusal) =>
  isIntentRefusal(r) ? r : { operationId: r.operationId, changed: r.changed, ...(r.gold === undefined ? {} : { gold: r.gold }), ...(r.count === undefined ? {} : { count: r.count }) }

export const buyNextRod = mutation({
  args: { operationId: v.string() },
  returns: intentResult,
  handler: async (ctx, { operationId }) => strip(await shopIntent('idleAngler.buyRod', (c, a) => buyRod(c, a), (n, c) => `Bought the ${rodOf(c, n.rodTier).name}.`)(ctx, operationId, {})),
})

export const buyNextCooler = mutation({
  args: { operationId: v.string() },
  returns: intentResult,
  handler: async (ctx, { operationId }) => strip(await shopIntent('idleAngler.buyCooler', (c, a) => buyCooler(c, a), (n, c) => `Bought the ${coolerOf(c, n.coolerTier).name}.`)(ctx, operationId, {})),
})

export const buyAccessItem = mutation({
  args: { operationId: v.string(), access: accessId },
  returns: intentResult,
  handler: async (ctx, { operationId, access }) =>
    strip(await shopIntent('idleAngler.buyAccess', (c, a, i) => buyAccess(c, a, i.access as typeof access), (_n, c, i) => `Bought the ${c.access.find((x) => x.id === i.access)?.name ?? 'pass'}.`)(ctx, operationId, { access })),
})

export const buyBaitTubs = mutation({
  args: { operationId: v.string(), bait: baitClass, tubs: v.number() },
  returns: intentResult,
  handler: async (ctx, { operationId, bait, tubs }) =>
    strip(await shopIntent('idleAngler.buyBait', (c, a, i) => buyBait(c, a, i.bait as typeof bait, i.tubs as number), (_n, c, i) => `Bought ${i.tubs} ${(i.tubs as number) === 1 ? 'tub' : 'tubs'} of ${baitOf(c, i.bait as typeof bait).name.toLowerCase()}.`)(ctx, operationId, { bait, tubs })),
})

export const chooseBait = mutation({
  args: { operationId: v.string(), bait: baitClass },
  returns: intentResult,
  handler: async (ctx, { operationId, bait }) =>
    strip(await shopIntent('idleAngler.setBait', (c, a, i) => setBait(c, a, i.bait as typeof bait), (_n, c, i) => `Put ${baitOf(c, i.bait as typeof bait).name.toLowerCase()} on the hook.`)(ctx, operationId, { bait })),
})

export const travelTo = mutation({
  args: { operationId: v.string(), waterId },
  returns: intentResult,
  handler: async (ctx, { operationId, waterId: to }) =>
    strip(await shopIntent('idleAngler.travel', (c, a, i) => travel(c, a, i.waterId as WaterId, Date.now()), (_n, c, i) => `Packing up for ${waterOf(c, i.waterId as string).the}.`)(ctx, operationId, { waterId: to })),
})

/** Sell chosen fish from the cooler. Selection is explicit; there is no auto-sell. */
export const sellCatches = mutation({
  args: { operationId: v.string(), catchIds: v.array(v.id('catches')) },
  returns: intentResult,
  handler: async (ctx, { operationId, catchIds }) => {
    if (catchIds.length === 0 || catchIds.length > MAX_SELL || new Set(catchIds).size !== catchIds.length) throw appError('INVALID_INPUT', `Choose between 1 and ${MAX_SELL} fish.`)
    return strip(
      await runIntent(ctx, operationId, 'idleAngler.sell', { catchIds }, async (user) => {
        const angler = await playableAngler(ctx, user)
        const rows = []
        for (const id of catchIds) {
          const row = await ctx.db.get(id)
          if (row === null || row.anglerId !== angler._id) throw appError('INVALID_STATE', 'One of those fish is no longer in your cooler.')
          if (row.held) throw appError('INVALID_STATE', HELD_REFUSAL)
          rows.push(row)
        }
        const next = sell(toAnglerState(angler), rows.map((r) => r.value))
        for (const row of rows) await ctx.db.delete(row._id)
        const earned = next.gold - angler.gold
        const sequence = await commandLog(ctx, angler, 'idleAngler.sell', `Sold ${rows.length} fish for ${earned} coins.`, earned)
        await ctx.db.patch(angler._id, { gold: next.gold, counters: next.counters, logSequence: sequence })
        // Sales and coins earned are achievement families.
        const { world, content } = await worldContentOf(ctx)
        await awardAfterAnglerIntent(ctx, angler, content, world?.currentTick ?? 0)
        return { changed: true, gold: next.gold, count: rows.length }
      }),
    )
  },
})

export const pause = mutation({
  args: { operationId: v.string() },
  returns: intentResult,
  handler: async (ctx, { operationId }) =>
    strip(
      await runIntent(ctx, operationId, 'idleAngler.pause', {}, async (user) => {
        const angler = await playableAngler(ctx, user)
        if (angler.status === 'paused') return { changed: false }
        const sequence = await commandLog(ctx, angler, 'idleAngler.pause', 'Rod on the rest. Fishing paused.')
        await ctx.db.patch(angler._id, { status: 'paused', logSequence: sequence })
        return { changed: true }
      }),
    ),
})

export const resume = mutation({
  args: { operationId: v.string() },
  returns: intentResult,
  handler: async (ctx, { operationId }) =>
    strip(
      await runIntent(ctx, operationId, 'idleAngler.resume', {}, async (user) => {
        const angler = await playableAngler(ctx, user)
        if (angler.status === 'fishing') return { changed: false }
        const world = await readEngineWorld(ctx, IDLE_ANGLER_RUNTIME)
        const sequence = await commandLog(ctx, angler, 'idleAngler.resume', 'Line back in the water.')
        // No catch-up: the next tick is the first that counts.
        await ctx.db.patch(angler._id, { status: 'fishing', pausedReason: undefined, logSequence: sequence, lastTick: Math.max(angler.lastTick, world?.currentTick ?? 0) })
        return { changed: true }
      }),
    ),
})

export const setPublicProfile = mutation({
  args: { operationId: v.string(), visible: v.boolean() },
  returns: intentResult,
  handler: async (ctx, { operationId, visible }) =>
    strip(
      await runIntent(ctx, operationId, 'idleAngler.setPublicProfile', { visible }, async (user) => {
        const angler = await playableAngler(ctx, user)
        if (pagePublic(angler) === visible) return { changed: false }
        await ctx.db.patch(angler._id, { publicProfile: visible })
        await syncAnglerPublic(ctx, angler, visible)
        return { changed: true }
      }),
    ),
})

/**
 * The signed-in owner's dock: angler, cooler, bait, shop, forecast, recent stories and the device's twelve-hour
 * recap. Fixed bounded reads (the angler, at most 32 catches, the mounted fish, 60 logs, the world). Null when signed out or before
 * the angler exists.
 */
export const dock = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const user = await currentUser(ctx)
    const profile = user ? await idleAnglerProfile(ctx, user._id) : null
    const angler = await currentAngler(ctx, user)
    if (user === null || angler === null) return { gameState: profile?.state ?? null, angler: null }
    const { world, content } = await pinnedContentOf(ctx)
    const now = Date.now()
    const state = toAnglerState(angler)
    const logged = speciesLogged(content, angler.logbook)
    const catches = await ctx.db.query('catches').withIndex('by_anglerId', (q) => q.eq('anglerId', angler._id)).take(32)
    // D167: the mounted fish, so the cooler offers Mount only while a peg is free. At most MOUNTED_MAX, read from v2 on.
    // D245: the rows themselves, so each trophy-sized cooler fish can be weighed against the heaviest of its kind on the wall.
    const mounted = content.trophies ? await ctx.db.query('iaTrophies').withIndex('by_anglerId_and_kind', (q) => q.eq('anglerId', angler._id).eq('kind', 'fish')).take(MOUNTED_MAX) : []
    // The recap reads as many stories as the device's (MAX_RECAP_STORIES); the Latest list shows the newest 20.
    const recentLogs = await ctx.db.query('iaTickLogs').withIndex('by_anglerId_and_at_and_sequence', (q) => q.eq('anglerId', angler._id)).order('desc').take(MAX_RECAP_STORIES)
    const logs = recentLogs.slice(0, 20)
    const window = recentLogs.filter((l) => l.source === 'tick' && now - l.at <= RECAP_MS)
    const landed = window.filter((l) => l.kind === 'catch' || l.kind === 'release')
    const away = window.filter((l) => l.kind === 'got_away')
    const heaviest = (rows: typeof window) => rows.reduce<(typeof window)[number] | null>((top, l) => (l.detail.grams !== undefined && (top === null || l.detail.grams > (top.detail.grams ?? 0)) ? l : top), null)
    const best = heaviest(landed)
    const cooler = coolerOf(content, angler.coolerTier)
    const rod = rodOf(content, angler.rodTier)
    const slot = IDLE_ANGLER_SCHEDULE.wallSlotFor(now)
    const presence = await waterCounts(ctx, angler)
    const waters = content.waters.map((w) => {
      const weatherNow = world ? forecastFor(world.worldSeed, content, w.id, slot) : 'clear'
      const conditions = conditionsAt({ tickAt: slot, ...(user.trmnlUtcOffset === undefined ? {} : { utcOffsetSeconds: user.trmnlUtcOffset }), weather: weatherNow, content })
      return {
        id: w.id,
        name: w.name,
        // Logbook gate (titles.ts): species of the previous water needed, and how many are logged.
        // The gate names up to two species still to log at that water (epics aside), so the player knows what to fish for, not just how many.
        opensAfter: w.opensAfter ? { waterId: w.opensAfter.water, waterName: waterOf(content, w.opensAfter.water).name, species: w.opensAfter.species, logged: speciesLogged(content, angler.logbook, w.opensAfter.water), missing: content.species.filter((s) => s.water === w.opensAfter!.water && s.rarity !== 'epic' && angler.logbook[s.id] === undefined).slice(0, 2).map((s) => s.id) } : null,
        access: w.access ?? null,
        open: canFish(content, state, w.id, now),
        // D162: a charter water needs a ticket, and a seasonal water is closed out of season.
        charter: w.charter === true,
        closed: w.openIn !== undefined && !canFish(content, state, w.id, now) && canFish(content, { ...state, charterCasts: 1 }, w.id),
        weather: weatherNow,
        band: conditions.band,
        // The chance a cast here bites right now, with the bait on the hook (or a bare hook if this water does not use it).
        bitePercent: Math.round(bitePermille(content, w, angler.rodTier, activeBait(state, w), conditions) / 10),
        baits: w.baits,
        weatherUntil: (forecastBlock(slot) + 1) * 6 * 3_600_000,
        rank: rankAt(content, angler.logbook, w.id),
        // D220: how many other anglers the last tick found fishing here.
        others: presence[w.id] ?? 0,
      }
    })
    const next = { rod: nextRod(content, state) ?? null, cooler: nextCooler(content, state) ?? null }
    const onSale = new Set(nextAccess(content, state).map((a) => a.id))
    return {
      gameState: profile?.state ?? 'active',
      angler: {
        alias: user.publicAlias,
        activationState: angler.activationState,
        status: angler.status,
        title: titleFor(logged).name,
        nextTitle: nextTitle(logged),
        gold: angler.gold,
        waterId: angler.waterId,
        travelTo: angler.travelTo ?? null,
        rod: { tier: rod.tier, name: rod.name, limitGrams: rod.limitGrams },
        cooler: { tier: cooler.tier, name: cooler.name, capacity: cooler.capacity, used: catches.length },
        baitOnHook: angler.baitOnHook ?? null,
        bait: content.baits.map((b) => ({ class: b.class, name: b.name, units: angler.bait[b.class] ?? 0, tubSize: b.castsPerTub, price: b.price, tubsThatFit: tubsThatFit(content, state, b.class) })),
        access: angler.access,
        counters: angler.counters,
        publicProfile: pagePublic(angler),
        speciesLogged: logged,
        speciesTotal: content.species.length,
      },
      catches: catches
        // `record`: this fish is the species' heaviest in the logbook, so selling it sells the personal best.
        .map((c) => ({ id: c._id, speciesId: c.speciesId, name: content.species.find((s) => s.id === c.speciesId)?.name ?? c.speciesId, grams: c.grams, value: c.value, caughtTick: c.caughtTick, record: angler.logbook[c.speciesId]?.bestGrams === c.grams, held: c.held === true }))
        .sort((a, b) => b.caughtTick - a.caughtTick),
      waters,
      shop: {
        rod: next.rod && { name: next.rod.name, price: next.rod.price, limitGrams: next.rod.limitGrams, biteBonusPercent: next.rod.biteBonusPercent },
        cooler: next.cooler && { name: next.cooler.name, price: next.cooler.price, capacity: next.cooler.capacity },
        // Issue #7: owned passes and the ones on sale now; later passes stay hidden, names and prices both.
        access: content.access.filter((a) => angler.access.includes(a.id) || onSale.has(a.id)).map((a) => ({ id: a.id, name: a.name, price: a.price, water: a.water, owned: angler.access.includes(a.id) })),
        moreAccess: content.access.some((a) => !angler.access.includes(a.id) && !onSale.has(a.id)),
      },
      logs: logs.map((l) => ({ id: l._id, at: l.at, kind: l.kind, summary: l.summary, gold: l.deltas.gold })),
      // The device's twelve-hour recap (payload.ts), with fish that broke free for the rod nudge.
      recap: {
        landed: landed.length,
        released: landed.filter((l) => l.kind === 'release').length,
        records: landed.filter((l) => l.detail.record === true).length,
        firsts: landed.filter((l) => l.detail.firstOfSpecies === true).length,
        best: best?.detail.speciesId && best.detail.grams !== undefined ? { speciesId: best.detail.speciesId, grams: best.detail.grams } : null,
        gotAway: away.length,
        awayGrams: away.flatMap((l) => (l.detail.grams === undefined ? [] : [l.detail.grams])),
      },
      nextTickAt: IDLE_ANGLER_SCHEDULE.nextSlotAfter(now),
      worldTick: angler.lastTick,
      // D162: content v2's goal, slate, season and wall; absent under v1.
      full: fullDock(content, angler, catches, mounted, now, user.trmnlUtcOffset) ?? null,
      // D240: this weekend's Open at the angler's water, named from Monday so there is time to set up for it.
      open: await anglerOpen(ctx, content, angler, now),
    }
  },
})

/** The angler's logbook: every species, with counts and records for the ones caught; unseen species carry no details. */
/** D204 (content v6): the angler's rank at a water and the next one, or null on a catalog without water ranks. */
function rankAt(content: IdleAnglerCatalog, logbook: AnglerState['logbook'], waterId: WaterId) {
  if (!content.waterRanks) return null
  const r = waterRankFor(content, logbook, waterId)
  return { id: r.rank.id, logged: r.logged, total: r.total, next: r.next ? { id: r.next.rank.id, species: r.next.species } : null }
}

export const logbook = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const user = await currentUser(ctx)
    const angler = await currentAngler(ctx, user)
    if (angler === null) return null
    const { content } = await pinnedContentOf(ctx)
    // Issue #6: once the wall is open, each logged species shows the weight a fish needs to be mounted.
    const trophyRule = content.trophies && unlocked(content, toAnglerState(angler), 'trophies') ? content.trophies : null
    return content.waters.map((w) => ({
      water: { id: w.id, name: w.name },
      // D240: the water the angler fishes (or is heading to) opens expanded; the rest start collapsed.
      here: w.id === angler.waterId || w.id === angler.travelTo,
      rank: rankAt(content, angler.logbook, w.id),
      // Issue #10: rarest last, whatever order the catalog appended its season visitors in.
      species: sortByRarity(content.species.filter((s) => s.water === w.id)).map((s) => {
        const entry = angler.logbook[s.id]
        return entry
          ? { id: s.id, seen: true as const, name: s.name, rarity: s.rarity, count: entry.count, bestGrams: entry.bestGrams, maxGrams: s.maxGrams, trophyGrams: trophyRule ? Math.ceil((s.maxGrams * trophyRule.minPercent) / 100) : null, baits: s.baits, times: s.times ?? null, weather: s.weather ?? null, seasons: s.seasons ?? null }
          // An uncaught fish hints its bait, except the epics, which stay a puzzle.
          : { id: s.id, seen: false as const, rarity: s.rarity, baits: s.rarity === 'epic' ? null : s.baits }
      }),
    }))
  },
})
