import { checkCurrentHero, visitCountersOf } from '../../lib/gameProfile'
import { v } from 'convex/values'
import type { Doc } from '../../_generated/dataModel'
import { internalMutation, type MutationCtx } from '../../_generated/server'
import type { ContentCatalog, IncomingFound } from '@trmnl-games/desk-crawler/sim/core/types'
import { SimulationInvariantError } from '@trmnl-games/desk-crawler/sim/core/invariants'
import { simulateHero } from '@trmnl-games/desk-crawler/sim/core/simulate'
import { deriveStreamSeeds } from '@trmnl-games/desk-crawler/sim/seed'
import { applyResult, storedDetail, toHeroState, toInventory } from './adapter'
import { joinRaidPool, nextIncomingRaid, pickRaidTarget, raidRival, settleRaids, type PendingRaid, type RaidPick } from '../../lib/raids'
import { planRaid, type RaidPlan } from '@trmnl-games/desk-crawler/sim/core/raid'
import { meetingRival, nextIncomingMeeting, pickMeetingPartner, settleMeetings, syncPoolRow, type MeetingPick, type PendingMeeting } from '../../lib/meetings'
import { planMeeting, type MeetingPlan } from '@trmnl-games/desk-crawler/sim/core/meeting'
import { incomingFound, ownSpare, pickSpare, settleLostProperty, spareLabel, spareRival, type SparePick } from '../../lib/lostProperty'
import { planFind } from '@trmnl-games/desk-crawler/sim/core/lostProperty'
import { canMeet, canRaid, effectiveStance } from '@trmnl-games/desk-crawler/sim/core/career'
import { occasionAt, raidLaunchPct } from '@trmnl-games/desk-crawler/sim/core/occasions'
import { writeRankInput } from '../../leaderboard'
import { achievementState, awardAchievements, keepsakeTotal, tallyUnlocks } from '../../lib/achievements'
import { needsFullPass } from '@trmnl-games/desk-crawler/sim/core/achievements'
import { SLOT_MS, SLOT_OFFSET_MS, wallSlotFor } from '@trmnl-games/desk-crawler/sim/schedule'
import { queueAlerts } from '../../lib/alerts'
import { DESK_CRAWLER_RUNTIME } from '../../lib/engine/deskCrawler'
import { runBatch, startRun, watchdogStep, type PresenceTally, type SubjectStep } from '../../lib/engine/runner'
import { noteQuarantine } from '../../incidents'
import { accumulatorOf, addBucket, creditTick, FOLDED, foldScore } from '../../lib/engine/scores'
import { shouldPublish as engineShouldPublish } from '@trmnl-games/engine/schedule'
import { INVENTORY_READ } from '@trmnl-games/desk-crawler/sim/core/limits'
import { isBagFull } from '@trmnl-games/desk-crawler/sim/core/bag'

export { SLOT_MS, SLOT_OFFSET_MS, wallSlotFor }
export { PAGE_SIZE, STALL_MS, MAX_RECOVERY_ATTEMPTS } from '../../lib/engine/runner'

/**
 * Desk Crawler's tick (simulation.md). The run frame (guards, pages, progress,
 * publication, watchdog) is shared engine code in lib/engine/runner.ts; this
 * module registers Desk Crawler's functions and its per-hero step.
 */

/** D31: publish on the last slot of each UTC hour, or once after >60 minutes without a publication. */
export function shouldPublish(scoreAt: number, lastPublishedAt: number | undefined): boolean {
  return engineShouldPublish(scoreAt, lastPublishedAt)
}

export const startTick = internalMutation({
  args: {},
  returns: v.union(v.null(), v.id('simulationRuns')),
  handler: async (ctx) => await startRun(ctx, DESK_CRAWLER_RUNTIME),
})

export const simulateBatch = internalMutation({
  args: { runId: v.id('simulationRuns'), expectedSequence: v.number() },
  returns: v.null(),
  handler: async (ctx, { runId, expectedSequence }) => await runBatch(ctx, DESK_CRAWLER_RUNTIME, runId, expectedSequence, simulateHeroStep),
})

/**
 * One hero's share of a page: eligibility, dormant skip, quarantine, the pure core, then its writes and rank input.
 * Exported for `admin:catchUpHero`, which replays it for one released hero over the real runs it missed.
 */
export async function simulateHeroStep(ctx: MutationCtx, hero: Doc<'heroes'>, { run, world, content, now, tally }: SubjectStep<ContentCatalog>): Promise<void> {
  // D174: the landing tally. Pending installs have not started. Parked heroes still count, and so do their wins.
  // This runs before the dormant skip, on the hero document the page already loaded.
  if (hero.activationState === 'active') {
    tally.counts.censusHeroes = (tally.counts.censusHeroes ?? 0) + 1
    tally.counts.censusMonsters = (tally.counts.censusMonsters ?? 0) + hero.counters.combatWins
    tally.counts.censusFinds = (tally.counts.censusFinds ?? 0) + hero.counters.itemsFound
    tally.counts.censusSold = (tally.counts.censusSold ?? 0) + (hero.counters.itemsSold ?? 0)
    tally.counts.censusSalvaged = (tally.counts.censusSalvaged ?? 0) + (hero.counters.itemsSalvaged ?? 0)
    tally.counts.censusPotions = (tally.counts.censusPotions ?? 0) + (hero.counters.potionsUsed ?? 0)
    tally.counts.censusUpgraded = (tally.counts.censusUpgraded ?? 0) + (hero.counters.gearUpgraded ?? 0)
    tally.counts.censusRaids = (tally.counts.censusRaids ?? 0) + (hero.counters.raidsWon ?? 0)
    tally.counts.censusTasks = (tally.counts.censusTasks ?? 0) + (hero.counters.tasksCompleted ?? 0)
  }
  const counts = tally.counts as Record<'eligible' | 'skippedDormant' | 'quarantined' | 'deaths' | 'levelUps' | 'heldFinds', number>
  if (!hero.isActive || hero.activationState !== 'active' || hero.eligibleFromTick > run.tick || hero.lastTick >= run.tick) return
  const owner = await ctx.db.get(hero.userId)
  if (owner === null || !(await checkCurrentHero(ctx, owner, hero))) return
  counts.eligible += 1

  // D32: paused heroes, and sleepers still blocked by a full bag or a held find, cannot change without an intent.
  // D179: a sleeper whose bag is already sorted wakes on this tick, so they are not dormant.
  let dormant = hero.status === 'paused' || (hero.status === 'sleeping' && hero.wakeAtTick === undefined)
  if (dormant && hero.status === 'sleeping' && hero.heldItemId === undefined && !run.publishes) {
    const held = await ctx.db.query('items').withIndex('by_heroId', (q) => q.eq('heroId', hero._id)).take(INVENTORY_READ)
    const ready = !isBagFull(
      { bagCapacity: hero.bagCapacity, heldItemId: hero.heldItemId, weaponId: hero.weaponId, armorId: hero.armorId },
      held.map((item) => ({ id: item._id, kind: item.kind })),
    )
    if (ready) dormant = false
  }
  // D216: who is on each floor, for the "who's here" lines. Travelling, knocked-out, dormant and quarantined heroes are elsewhere.
  // An admin catch-up passes no presence: it replays one hero, so it says nothing about who is where.
  const floors: Record<string, PresenceTally> | undefined = tally.presence
  if (floors !== undefined && !dormant && hero.simulationState !== 'quarantined' && hero.status !== 'travelling' && hero.status !== 'dead') {
    const floor = (floors[hero.biomeId] ??= { count: 0, members: [] })
    floor.count += 1
    floor.members.push({ userId: owner._id, heroId: hero._id, level: hero.level })
  }
  if (dormant && !run.publishes) {
    counts.skippedDormant += 1
    return
  }
  if (hero.simulationState === 'quarantined') {
    counts.quarantined += 1
    await ctx.db.patch(hero._id, { lastTick: run.tick, ...(run.publishes ? FOLDED : {}) })
    if (run.publishes) {
      const scores = await foldScore(ctx, DESK_CRAWLER_RUNTIME, hero._id, run, accumulatorOf(hero))
      await writeRankInput(ctx, run, hero, owner, scores)
      if (!run.carriesRarity) await tallyUnlocks(ctx, owner._id, tally)
    }
    return
  }

  const items = await ctx.db
    .query('items')
    .withIndex('by_heroId', (q) => q.eq('heroId', hero._id))
    .take(INVENTORY_READ)
  // D110: under a catalog with raids, the oldest raid waiting to land, and a target when the launch draw hits.
  const streams = deriveStreamSeeds(world.worldSeed, hero._id, run.tick, run.simulationVersion)
  let plan: RaidPlan | undefined
  let pick: RaidPick | undefined
  let pending: PendingRaid | undefined
  if (content.raids !== undefined) {
    // P35: the same level gate and the same stance the core uses, so the two never disagree about a launch.
    // D139: Friday the 13th doubles the launch share, read from the same wall slot and offset the core reads.
    const launchPct = raidLaunchPct(occasionAt(content, run.wallSlot, owner.trmnlUtcOffset))
    plan = canRaid(content, hero.level) ? planRaid(streams, effectiveStance(content, hero), content, launchPct) : undefined
    if (plan !== undefined) pick = await pickRaidTarget(ctx, hero, plan, run.tick, content)
    pending = await nextIncomingRaid(ctx, hero._id)
  }
  // D141: when no raid target was picked, a meeting partner on the hero's floor when the meeting draw hits.
  let meetingPlan: MeetingPlan | undefined
  let meetingPick: MeetingPick | undefined
  let pendingMeeting: PendingMeeting | undefined
  if (content.meetings !== undefined) {
    meetingPlan = pick === undefined && canMeet(content, hero.level) ? planMeeting(streams, content) : undefined
    if (meetingPlan !== undefined) meetingPick = await pickMeetingPartner(ctx, hero, meetingPlan, run.tick, content)
    pendingMeeting = await nextIncomingMeeting(ctx, hero._id)
  }
  // D145: the hero's own spare row (a found one is told this tick), and a lying spare on its floor when the look hits.
  let own: Doc<'lostProperty'> | null = null
  let found: IncomingFound | undefined
  let sparePick: SparePick | undefined
  if (content.lostProperty !== undefined) {
    own = await ownSpare(ctx, hero._id)
    found = await incomingFound(ctx, own)
    const findPlan = hero.status === 'exploring' ? planFind(streams, content) : undefined
    if (findPlan !== undefined) sparePick = await pickSpare(ctx, hero, owner._id, findPlan)
  }
  let result
  const recentLogs = await recentStories(ctx, hero._id)
  try {
    result = simulateHero({
      hero: toHeroState(hero),
      inventory: toInventory(items),
      tick: run.tick,
      content,
      simulationVersion: run.simulationVersion,
      streams,
      recentSummaries: recentLogs.map((log) => log.summary),
      ...(pick === undefined ? {} : { raidTarget: pick.target }),
      ...(pending === undefined ? {} : { incomingRaid: pending.incoming }),
      ...(meetingPick === undefined ? {} : { meetingPartner: meetingPick.partner }),
      ...(pendingMeeting === undefined ? {} : { incomingMeeting: pendingMeeting.incoming }),
      ...(sparePick === undefined ? {} : { lostSpare: sparePick.spare }),
      ...(found === undefined ? {} : { incomingFound: found }),
      // P31: the stand-up turns on the run's wall slot, never the clock, in the owner's last TRMNL offset.
      tickAt: run.wallSlot,
      ...(owner.trmnlUtcOffset === undefined ? {} : { utcOffsetSeconds: owner.trmnlUtcOffset }),
    })
  } catch (error) {
    // Only recognized pure-core failures are isolated; anything else rolls back the page.
    if (!(error instanceof SimulationInvariantError)) throw error
    counts.quarantined += 1
    await ctx.db.patch(hero._id, { simulationState: 'quarantined', quarantineReasonCode: error.code, lastTick: run.tick, ...(run.publishes ? FOLDED : {}) })
    if (run.publishes) {
      const scores = await foldScore(ctx, DESK_CRAWLER_RUNTIME, hero._id, run, accumulatorOf(hero))
      await writeRankInput(ctx, run, hero, owner, scores)
      if (!run.carriesRarity) await tallyUnlocks(ctx, owner._id, tally)
    }
    await ctx.db.insert('simulationFailures', {
      runId: run._id,
      heroId: hero._id,
      reasonCode: error.code,
      simulationVersion: run.simulationVersion,
      contentVersion: run.contentVersion,
      tick: run.tick,
      message: error.message.slice(0, 500),
      createdAt: now,
    })
    await noteQuarantine(ctx, run._id, now)
    return
  }

  const applied = await applyResult(ctx, hero, items, result, now, sparePick === undefined ? undefined : spareLabel(sparePick))
  if (content.raids !== undefined) await settleRaids(ctx, { hero, owner, result, plan, pick, pending, tick: run.tick })
  if (content.meetings !== undefined) await settleMeetings(ctx, { hero, owner, result, plan: meetingPlan, pick: meetingPick, pending: pendingMeeting, tick: run.tick })
  if (content.lostProperty !== undefined) await settleLostProperty(ctx, { hero, owner, result, pick: sparePick, own, contentVersion: content.contentVersion, tick: run.tick })
  // P33: an outbox row for a nap or an affordable bag or pouch, only when the owner turned that alert on.
  if (owner.alerts !== undefined) await queueAlerts(ctx, { owner, hero, result, tick: run.tick, now })
  const progressed = !['waiting_dead', 'waiting_travel', 'paused', 'sleeping'].includes(result.disposition)
  const markers: Partial<Doc<'heroes'>> = { lastTick: run.tick, ...(content.raids === undefined ? {} : await joinRaidPool(ctx, hero)) }
  // D141: the pool row follows the hero's floor, so meetings pick from the right one, and carries its own cooldown.
  if (content.meetings !== undefined) await syncPoolRow(ctx, markers.raidPoolId ?? hero.raidPoolId, result.nextHero.biomeId, result, run.tick)
  if (progressed) {
    markers.lastProgressTick = run.tick
    markers.lastAdvancedAt = now
  }
  let sequence = hero.logSequence
  if (result.event) {
    sequence += 1
    await ctx.db.insert('tickLogs', {
      heroId: hero._id,
      source: 'tick',
      tick: run.tick,
      runId: run._id,
      sequence,
      at: now,
      kind: result.event.kind,
      summary: result.event.summary,
      detail: storedDetail(result.event.detail, result.itemChanges, raidRival(result, pick, pending) ?? meetingRival(result, meetingPick, pendingMeeting) ?? spareRival(result, sparePick, own)),
      deltas: result.event.deltas,
    })
  }
  // P31/P35: tasks ticked off, the stand-up, then unlocks and the goal reached, logged after the tick's story.
  for (const extra of result.extraEvents ?? []) {
    sequence += 1
    await ctx.db.insert('tickLogs', { heroId: hero._id, source: 'tick', tick: run.tick, runId: run._id, sequence, at: now, kind: extra.kind, summary: extra.summary, detail: storedDetail(extra.detail), deltas: extra.deltas })
  }
  if (sequence !== hero.logSequence) markers.logSequence = sequence
  // Credit this tick's granted XP to the current-hour accumulator (D31).
  const credited = creditTick(accumulatorOf(hero), run.scoreAt, result.event?.deltas.xpEarned ?? 0)
  if (credited.fold) await addBucket(ctx, DESK_CRAWLER_RUNTIME, hero._id, credited.fold)
  // A publication folds the accumulator below, so it is stored empty.
  const { scoreHourXp, scoreHour } = run.publishes ? FOLDED : { scoreHour: undefined, ...credited.accumulator }
  markers.scoreHourXp = scoreHourXp
  markers.scoreHour = scoreHour
  // D274: a checkpoint from before the small one still holds every counter; it shrinks with this write.
  const visit = hero.companionVisitBaseline
  if (visit !== undefined && 'ticksExplored' in visit.counters) markers.companionVisitBaseline = { ...visit, counters: visitCountersOf(visit.counters) }
  // D275: the outcome and the markers in one write. Nothing before this in the step reads the hero back.
  await ctx.db.patch(hero._id, { ...applied, ...markers })
  const latest: Doc<'heroes'> = { ...hero, ...applied, ...markers }
  // D65: diff lifetime state for new achievements; a hero behind the catalog gets one full pass.
  if (result.event !== undefined || result.extraEvents !== undefined || needsFullPass(hero.achievementsVersion)) {
    const keepsakes = needsFullPass(hero.achievementsVersion) ? await keepsakeTotal(ctx, owner._id) : 0
    await awardAchievements(ctx, latest, achievementState(hero, keepsakes), achievementState(latest, keepsakes), content, now, run.tick)
  }
  if (run.publishes) {
    const scores = await foldScore(ctx, DESK_CRAWLER_RUNTIME, hero._id, run, credited.accumulator)
    await writeRankInput(ctx, run, latest, owner, scores)
    if (!run.carriesRarity) await tallyUnlocks(ctx, owner._id, tally)
  }

  counts.deaths += result.metrics.deaths
  counts.levelUps += result.metrics.levelUps
  counts.heldFinds += result.metrics.heldFinds
}

/**
 * The last two stories among a hero's newest four log lines. Achievements, P31 to-do lines, P35 career lines and
 * occasions are not stories, so they never steer the next variant. The newest two are usually both stories, so the
 * other two are read only when they are not (D275).
 */
async function recentStories(ctx: MutationCtx, heroId: Doc<'heroes'>['_id']): Promise<Array<Doc<'tickLogs'>>> {
  const newest = async (count: number) =>
    (await ctx.db.query('tickLogs').withIndex('by_heroId_and_at_and_sequence', (q) => q.eq('heroId', heroId)).order('desc').take(count))
      .filter((log) => log.kind !== 'achievement' && log.kind !== 'todo' && log.kind !== 'career' && log.kind !== 'occasion')
  const two = await newest(2)
  return two.length === 2 ? two : (await newest(4)).slice(0, 2)
}

/**
 * Every 5 minutes (simulation.md "Watchdog"): resume a stalled run only when its
 * scheduled continuation failed, was cancelled or vanished; never duplicate a
 * pending/running job; block after three automated attempts.
 */
export const watchdog = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => await watchdogStep(ctx, DESK_CRAWLER_RUNTIME),
})
