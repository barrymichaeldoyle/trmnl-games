import type { CareerRung, ContentCatalog } from '../sim/core/types'
import { contentV30 } from './v30'

/*
 * Content catalog v31 (D251): the long game. Levels slow down from level 10,
 * reinforcement goes to +6, and the career ladder runs on to level 50.
 *
 * On 2026-11-27, 45 days after launch, 28 production heroes were level 24 to
 * 38, all with owners still using the companion, and gaining about four levels
 * a week on the Boiler Room. Eight had finished the 36-goal ladder and ten
 * stood on its last goal; nearly all wore tier-4 gear at +1 to +3, the cap;
 * several held 8,000 to 13,000 gold with nothing left to buy. New goals and
 * achievements per owner had thinned from about 64 in a hero's first week to
 * 15 in its sixth. Nobody above level 13 had left, but the top players had
 * about a fortnight of reachable goals left.
 *
 * Three changes, none needing art:
 *
 * 1. The level curve (`levelCurve`). A level takes the shared curve's XP times
 *    a share that climbs in a straight line from 100% at level 10 to 200% at
 *    level 20 and 300% at level 30, then holds. Levels 1 to 10 are untouched,
 *    which is where a new player decides whether to stay. A floor now opens
 *    about once a week between levels 8 and 20 instead of every four to five
 *    days, and a four-level band past level 30 lasts three times as long, so a
 *    future floor is worth building. XP earned is unchanged (it is the ranking
 *    score); only the XP a level needs rises. The world switch gives every
 *    hero the same share of its level under the new curve (`rescaleXp`), so no
 *    progress bar steps back and no level is lost.
 * 2. Reinforcement to +6. Three more steps at 12,000, 18,000 and 26,000 gold,
 *    with material costs that finally draw on the pile (a day-90 hero holds
 *    about 900 Scrap, 320 Parts and 136 Components against the 54 / 16 / 3 a
 *    full slot used to take). +1 to +3 keep their prices.
 * 3. Fifteen career goals. Three a hero past level 24 reaches by playing come
 *    before "Reinforce an item to +3", so the heroes standing on that goal and
 *    those who finished the ladder meet them first (D135's insert rule, D228);
 *    the rest follow it, with level goals and gold sinks taking turns so that a
 *    long sink never hides more than a goal or two behind it (D227).
 *
 * Everything else is v30.
 *
 * Authored names and story text are reserved content (LICENSE exclusions), not MIT code.
 */

const level = (atLeast: number, gold: number, blurb: string): CareerRung => ({ id: `level_${atLeast}`, title: `Reach level ${atLeast}`, blurb, predicate: { kind: 'level', atLeast }, gold })
const reinforce = (to: number, gold: number, blurb: string): CareerRung => ({ id: `reinforce_${to}`, title: `Reinforce an item to +${to}`, blurb, predicate: { kind: 'counter', counter: 'topReinforcement', atLeast: to }, gold, companion: true })

/* Reached by playing, so they come before the +3 goal: a hero waiting on it sees them first. */
const before: readonly CareerRung[] = [
  level(28, 250, 'Levels come slower down here. Each one still adds HP and attack.'),
  { id: 'tasks_100', title: 'Finish 100 to-do tasks', blurb: 'A hundred stand-ups survived. The list never gets shorter.', predicate: { kind: 'counter', counter: 'tasksCompleted', atLeast: 100 }, gold: 200 },
  level(32, 300, 'The Boiler Room regulars have started to recognise you.'),
]

/* After the +3 goal: level goals and gold sinks take turns. */
const after: readonly CareerRung[] = [
  { id: 'elites_25', title: 'Beat 25 elites', blurb: 'About one fight in thirty is an elite. Twenty-five of them is a career.', predicate: { kind: 'counter', counter: 'eliteWins', atLeast: 25 }, gold: 250 },
  level(36, 350, 'Thirty-six levels. Nobody upstairs would know you now.'),
  reinforce(4, 400, 'The workbench goes past +3 now. Each step costs more gold and more materials.'),
  { id: 'steamer_trunk', title: 'Buy the Steamer Trunk', blurb: 'The Bag page sells it for 10,000 gold. It holds 28.', predicate: { kind: 'bag', atLeast: 28 }, gold: 300, companion: true },
  level(40, 400, 'Forty levels in. The caretaker has stopped asking for your pass.'),
  { id: 'standoffs_3', title: 'Beat 3 elites that dug in', blurb: 'A dug-in elite takes a few adventures to beat and leaves a rare find or better.', predicate: { kind: 'counter', counter: 'standoffsWon', atLeast: 3 }, gold: 300 },
  reinforce(5, 500, 'One step from the top. Save up: this one costs 18,000 gold.'),
  level(45, 450, 'Forty-five. You have been down here longer than some of the pipes.'),
  { id: 'tasks_250', title: 'Finish 250 to-do tasks', blurb: 'Two hundred and fifty tasks done. Somebody should tell HR.', predicate: { kind: 'counter', counter: 'tasksCompleted', atLeast: 250 }, gold: 300 },
  { id: 'stationery_cupboard', title: 'Buy the Stationery Cupboard', blurb: 'The biggest bag there is: 32 slots for 20,000 gold.', predicate: { kind: 'bag', atLeast: 32 }, gold: 500, companion: true },
  reinforce(6, 750, 'The last step on the workbench. Nothing in the building is better made.'),
  level(50, 1000, 'Fifty levels. Long service, by any measure.'),
]

const MOVED = 'reinforce_3'
const rungs = contentV30.career!.rungs.flatMap((rung) => (rung.id === MOVED ? [...before, rung, ...after] : [rung]))
if (rungs.length !== contentV30.career!.rungs.length + before.length + after.length) throw new Error(`career rung ${MOVED} is missing`)

export const contentV31: ContentCatalog = {
  ...contentV30,
  contentVersion: 'v31',
  levelCurve: {
    ramps: [
      { from: 10, to: 20, pct: 200 },
      { from: 20, to: 30, pct: 300 },
    ],
  },
  workbench: {
    ...contentV30.workbench!,
    steps: [
      ...contentV30.workbench!.steps,
      { kind: 'reinforce', to: 4, gold: 12000, materials: { scrap: 24, parts: 10, components: 4 } },
      { kind: 'reinforce', to: 5, gold: 18000, materials: { scrap: 32, parts: 14, components: 6 } },
      { kind: 'reinforce', to: 6, gold: 26000, materials: { scrap: 40, parts: 20, components: 8 } },
    ],
  },
  career: { rungs },
}
