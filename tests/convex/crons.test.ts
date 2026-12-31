// @vitest-environment edge-runtime
import { describe, expect, it } from 'vitest'
import crons from '../../apps/backend/convex/crons'

/** Other tests call these functions directly, so only this one notices a job that is no longer scheduled. */
describe('scheduled jobs', () => {
  it('starts and watches both games', () => {
    const scheduled = Object.values(crons.crons).map((job) => job.name)
    for (const name of ['sim/runs/tick:startTick', 'sim/runs/tick:watchdog', 'idleAngler/tick:startTick', 'idleAngler/tick:watchdog']) expect(scheduled).toContain(name)
  })

  it('keeps every daily and weekly job', () => {
    expect(Object.keys(crons.crons).sort()).toEqual(['engagement snapshot', 'hero reminders', 'idle angler opens', 'idle angler tick', 'idle angler watchdog', 'platform tally', 'quiet owners', 'retention cleanup', 'tick watchdog', 'world tick'])
  })
})
