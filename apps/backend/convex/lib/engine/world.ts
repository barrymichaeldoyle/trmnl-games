import type { Doc } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { typedTables, type EngineRuntime } from './runtime'

/** The game's world singleton, or null before its first tick. */
export async function readEngineWorld(ctx: QueryCtx, runtime: EngineRuntime<unknown>): Promise<Doc<'worldState'> | null> {
  return await ctx.db
    .query(typedTables(runtime).world)
    .withIndex('by_key', (q) => q.eq('key', 'world'))
    .unique()
}

/** What a live query needs of the world when it does not show the tick itself (D278). */
export type WorldPins = Pick<Doc<'worldState'>, 'activeContentVersion' | 'worldSeed' | 'publishedPublicationId'>

const pinsRow = async (ctx: QueryCtx, runtime: EngineRuntime<unknown>) => await ctx.db.query('worldPins').withIndex('by_game', (q) => q.eq('game', runtime.slug)).unique()

/** The world's pins, from the world itself until the first tick has copied them. */
export async function readWorldPins(ctx: QueryCtx, runtime: EngineRuntime<unknown>): Promise<WorldPins | null> {
  return ((await pinsRow(ctx, runtime)) as WorldPins | null) ?? (await readEngineWorld(ctx, runtime))
}

/** Copy the world's pins, writing only a difference. Call with the world as the transaction leaves it. */
export async function syncWorldPins(ctx: MutationCtx, runtime: EngineRuntime<unknown>, world: WorldPins): Promise<void> {
  const { activeContentVersion, worldSeed, publishedPublicationId } = world
  const row = await pinsRow(ctx, runtime)
  if (row === null) await ctx.db.insert('worldPins', { game: runtime.slug, activeContentVersion, worldSeed, ...(publishedPublicationId === undefined ? {} : { publishedPublicationId }) })
  else if (row.activeContentVersion !== activeContentVersion || row.worldSeed !== worldSeed || row.publishedPublicationId !== publishedPublicationId) await ctx.db.patch(row._id, { activeContentVersion, worldSeed, publishedPublicationId })
}

/** Idempotently create the world singleton. The seed is server-only and never returned by public functions. */
export async function getOrCreateEngineWorld(ctx: MutationCtx, runtime: EngineRuntime<unknown>): Promise<Doc<'worldState'>> {
  const existing = await readEngineWorld(ctx, runtime)
  if (existing) return existing
  const seed = Array.from({ length: 4 }, () => Math.floor(Math.random() * 2 ** 32).toString(16).padStart(8, '0')).join('')
  const id = await ctx.db.insert(typedTables(runtime).world, {
    key: 'world',
    currentTick: 0,
    activeContentVersion: runtime.initialContentVersion,
    activeSimulationVersion: runtime.simulationVersion,
    worldSeed: seed,
    ticksPaused: false,
    maintenanceMode: false,
    createdAt: Date.now(),
    schemaVersion: 1,
  })
  return (await ctx.db.get(id))!
}

/** Switch the catalog the next run pins; refused while a run is active, so no run mixes catalogs. */
export async function setEngineContentVersion(ctx: MutationCtx, runtime: EngineRuntime<unknown>, contentVersion: string): Promise<{ from: string; to: string }> {
  if (runtime.content(contentVersion) === undefined) throw new Error(`content version ${contentVersion} is not available`)
  const world = await getOrCreateEngineWorld(ctx, runtime)
  if (world.activeRunId !== undefined) throw new Error('a run is active; retry after it completes')
  await ctx.db.patch(world._id, { activeContentVersion: contentVersion })
  await syncWorldPins(ctx, runtime, { ...world, activeContentVersion: contentVersion })
  return { from: world.activeContentVersion, to: contentVersion }
}
