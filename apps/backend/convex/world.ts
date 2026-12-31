import { ACTIVE_CONTENT, catalogs, type CatalogId } from '@trmnl-games/desk-crawler/content'
import { remapRung, rungSatisfied } from '@trmnl-games/desk-crawler/sim/core/career'
import { rescaleXp } from '@trmnl-games/desk-crawler/sim/core/stats'
import type { ContentCatalog } from '@trmnl-games/desk-crawler/sim/core/types'
import { v } from 'convex/values'
import type { Doc } from './_generated/dataModel'
import { internalMutation, type MutationCtx, type QueryCtx } from './_generated/server'
import { DESK_CRAWLER_RUNTIME } from './lib/engine/deskCrawler'
import { toHeroState } from './sim/runs/adapter'
import { getOrCreateEngineWorld, readEngineWorld, readWorldPins, setEngineContentVersion, type WorldPins } from './lib/engine/world'

export async function readWorld(ctx: QueryCtx): Promise<Doc<'worldState'> | null> {
  return await readEngineWorld(ctx, DESK_CRAWLER_RUNTIME)
}

/** Desk Crawler's catalog version and current publication, for queries that do not show the tick (D278). */
export async function readPins(ctx: QueryCtx): Promise<WorldPins | null> {
  return await readWorldPins(ctx, DESK_CRAWLER_RUNTIME)
}

/**
 * The catalog the next run pins. Intents and displays follow it, so bag rules
 * never differ between a companion command and the tick that follows.
 */
export function worldContent(world: Pick<Doc<'worldState'>, 'activeContentVersion'> | null): ContentCatalog {
  return (world && catalogs[world.activeContentVersion as CatalogId]) ?? catalogs[ACTIVE_CONTENT]
}

/** Idempotently create the world singleton. The seed is server-only and never returned by public functions. */
export async function getOrCreateWorld(ctx: MutationCtx): Promise<Doc<'worldState'>> {
  return await getOrCreateEngineWorld(ctx, DESK_CRAWLER_RUNTIME)
}

/**
 * Switch the content catalog the next run pins (operations.md "Content releases"). Refused while a run is
 * active, so no run mixes catalogs; runs already started keep the version they recorded. D135: career pointers are
 * indices into the ladder, so the same transaction moves every hero to the same rung by id under the new ladder.
 * D251: when the level curve differs, it also gives every hero the same share of its level under the new curve.
 */
export const setActiveContentVersion = internalMutation({
  args: { contentVersion: v.string() },
  returns: v.object({ from: v.string(), to: v.string(), heroesMoved: v.number(), heroesRescaled: v.number() }),
  handler: async (ctx, { contentVersion }) => {
    const switched = await setEngineContentVersion(ctx, DESK_CRAWLER_RUNTIME, contentVersion)
    const before = catalogs[switched.from as CatalogId]
    const content = catalogs[switched.to as CatalogId]
    const from = before?.career
    const to = content?.career
    const ladderChanged = from !== undefined && to !== undefined && from !== to
    // D251: a catalog with another level curve keeps every hero at the same share of its level.
    const curveChanged = before !== undefined && content !== undefined && before.levelCurve !== content.levelCurve
    let heroesMoved = 0
    let heroesRescaled = 0
    if (ladderChanged || curveChanged) {
      // A release operation, once per catalog switch: one pass over every hero, writing only those that change.
      for await (const hero of ctx.db.query('heroes')) {
        const patch: { career?: NonNullable<typeof hero.career>; xp?: number } = {}
        if (curveChanged) {
          const xp = rescaleXp(hero.level, hero.xp, before!, content!)
          if (xp !== hero.xp) patch.xp = xp
        }
        const career = hero.career
        if (ladderChanged && career !== undefined) {
          const heroState = toHeroState(hero)
          const rung = remapRung(from!, to!, career.rung, (entry) => !rungSatisfied(entry, heroState, content!))
          // A guarantee belongs to its rung, so it goes when the rung under the pointer changes, even at the same index.
          const same = from!.rungs[career.rung]?.id === to!.rungs[rung]?.id
          if (!(rung === career.rung && (same || career.armedAt === undefined))) {
            const { armedAt: _a, armedCount: _c, fired: _f, ...rest } = career
            patch.career = same ? { ...career, rung } : { ...rest, rung }
            heroesMoved += 1
          }
        }
        if (patch.xp !== undefined) heroesRescaled += 1
        if (patch.career !== undefined || patch.xp !== undefined) await ctx.db.patch(hero._id, patch)
      }
    }
    return { ...switched, heroesMoved, heroesRescaled }
  },
})
