import { blend, type InkMix } from '@trmnl-games/engine/art/sixInk'
import type { TimeBand, WaterId, Weather } from '../sim/types'
import type { SceneKey } from './scene'

/**
 * The TRMNL Frame's sky and water (D260), drawn as ink blends rather than matched from the companion's bands: the
 * Frame's muted inks print a soft day sky nearest as bare paper and a sunset as solid red. Each band keeps the
 * companion's steps (`sceneSteps`: sky rows 10, 6, 3, 2 paling toward the horizon; water rows 3, 5, 5, 6 deepening
 * toward the viewer), one blend per step. Letters are inks, most common first: K black, W paper, R red, Y yellow,
 * G green, B blue.
 */
const covered = (weather: Weather) => weather === 'overcast' || weather === 'rain' || weather === 'fog'

const SKY: Record<TimeBand, readonly [clear: readonly string[], covered: readonly string[]]> = {
  dawn: [['WWWB', 'WWWY', 'WWYY', 'WWYR'], ['WWWK', 'WWWK', 'WWWY', 'WWWY']],
  day: [['BBWW', 'WWWB', 'WWWB', 'WWWW'], ['WWWK', 'WWWK', 'WWWB', 'WWWW']],
  dusk: [['WWBR', 'WWRY', 'WWRY', 'YYRW'], ['WWKR', 'WWKR', 'WWWR', 'WWRY']],
  night: [['BBKK', 'BBKK', 'BBBK', 'BBBK'], ['KKKB', 'BBKK', 'BBKK', 'BBKK']],
}

/** Each water's day blend from the horizon down; dawn pales it, dusk warms it and night darkens it. */
const WATER: Record<WaterId, readonly string[]> = {
  millpond: ['WWGB', 'BBGW', 'BBGW', 'BBGK'],
  river_bend: ['WWWB', 'BBWW', 'BBWW', 'BBWK'],
  harbour_pier: ['BBWW', 'BBBW', 'BBBW', 'BBBK'],
  heron_lake: ['WWGB', 'GGBW', 'GGBW', 'GGBK'],
  deep_sea: ['BBWW', 'BBBW', 'BBBK', 'BBKK'],
  frozen_tarn: ['WWWW', 'WWWB', 'WWWB', 'WWBB'],
}
const NIGHT_WATER: Record<WaterId, readonly string[]> = {
  millpond: ['BBBK', 'BBKG', 'KKBB', 'KKKB'],
  river_bend: ['BBBK', 'BBKK', 'KKBB', 'KKKB'],
  harbour_pier: ['BBBK', 'BBKK', 'KKBB', 'KKKB'],
  heron_lake: ['BBGK', 'BBKG', 'KKBB', 'KKKB'],
  deep_sea: ['BBKK', 'KKBB', 'KKKB', 'KKKB'],
  frozen_tarn: ['WWBB', 'BBWK', 'BBKK', 'KKBB'],
}

/** Dawn lifts a step's black to paper; dusk turns one paper cell red, the sunset on the water. */
const lighter = (letters: string) => letters.replace('K', 'W')
const warmer = (letters: string) => letters.replace('W', 'R')

const sorted = (letters: string) => {
  const counts = new Map<string, number>()
  for (const letter of letters) counts.set(letter, (counts.get(letter) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([letter, n]) => letter.repeat(n)).join('')
}

const SKY_ROWS = [10, 6, 3, 2] as const
const WATER_ROWS = [3, 5, 5, 6] as const

/** The Frame blend behind each of the stage's 40 rows for a scene. */
export function frameBands(key: Pick<SceneKey, 'water' | 'band' | 'weather'>): InkMix[] {
  const sky = SKY[key.band][covered(key.weather) ? 1 : 0]
  const water = key.band === 'night' ? NIGHT_WATER[key.water] : WATER[key.water].map((letters) => (key.band === 'dawn' ? lighter(letters) : key.band === 'dusk' ? warmer(letters) : letters))
  const rows: InkMix[] = []
  SKY_ROWS.forEach((n, i) => rows.push(...Array<InkMix>(n).fill(blend(sorted(sky[i]!)))))
  WATER_ROWS.forEach((n, i) => rows.push(...Array<InkMix>(n).fill(blend(sorted(water[i]!)))))
  return rows
}
