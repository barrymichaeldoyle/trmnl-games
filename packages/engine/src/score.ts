/**
 * Pure recent-XP score projection: XP is credited by the hour (ranking.md, D31) and stored by the day (D276).
 * Times are UTC epoch milliseconds supplied by the caller; nothing reads a clock.
 *
 * D202: the two recent boards are calendar periods in UTC, Today (from 00:00) and This week (from Monday 00:00), as
 * Idle Angler's and Paper Lives' weekly boards and the keepsakes are. The stored names `xp24h`/`xp7d` (and the board
 * keys `recent_24h`/`recent_7d`) keep their old spelling; they now hold today's and this week's XP.
 */
export const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

/** XP earned from `hourStart` on: one hour when a tick folds it, a whole UTC day once a publication has stored it. */
export interface ScoreBucket {
  readonly hourStart: number
  readonly xp: number
}

export interface ScoreAccumulator {
  readonly scoreHour?: number
  readonly scoreHourXp: number
}

export const hourStart = (timestamp: number): number => Math.floor(timestamp / HOUR_MS) * HOUR_MS
/** 00:00 UTC of the timestamp's day. */
export const dayStart = (timestamp: number): number => Math.floor(timestamp / DAY_MS) * DAY_MS
/** Monday 00:00 UTC of the timestamp's week. */
export const weekStart = (timestamp: number): number => dayStart(timestamp) - ((new Date(timestamp).getUTCDay() + 6) % 7) * DAY_MS

/** Add positive XP to a bucket list, merging into an existing hour. Keeps ascending order. */
export function addToBuckets(buckets: readonly ScoreBucket[], hour: number, xp: number): ScoreBucket[] {
  if (xp <= 0) return [...buckets]
  const existing = buckets.find((bucket) => bucket.hourStart === hour)
  const next = existing
    ? buckets.map((bucket) => (bucket.hourStart === hour ? { hourStart: hour, xp: bucket.xp + xp } : bucket))
    : [...buckets, { hourStart: hour, xp }]
  return next.sort((a, b) => a.hourStart - b.hourStart)
}

/**
 * Per-tick credit. If the accumulator holds an older hour (a publication was
 * missed), return it as `fold` so the caller folds it before crediting.
 */
export function creditTick(
  accumulator: ScoreAccumulator,
  scoreAt: number,
  xpEarned: number,
): { accumulator: ScoreAccumulator; fold?: ScoreBucket } {
  const hour = hourStart(scoreAt)
  const stale = accumulator.scoreHour !== undefined && accumulator.scoreHour !== hour && accumulator.scoreHourXp > 0
  const base = stale || accumulator.scoreHour !== hour ? 0 : accumulator.scoreHourXp
  const next: ScoreAccumulator = xpEarned > 0 || base > 0 ? { scoreHour: hour, scoreHourXp: base + xpEarned } : { scoreHourXp: 0 }
  return stale ? { accumulator: next, fold: { hourStart: accumulator.scoreHour!, xp: accumulator.scoreHourXp } } : { accumulator: next }
}

export interface PublicationScore {
  readonly buckets: ScoreBucket[]
  readonly xp24h: number
  readonly xp7d: number
  readonly accumulator: ScoreAccumulator
}

/**
 * At a publication run: fold the accumulator, add this week's buckets up by UTC day, and total today and the week up to
 * scoreHour (D202). Both boards start at a midnight, so days hold all they need: at most seven buckets instead of 168
 * hourly ones (D276). Hourly buckets stored before that add up the same way.
 */
export function projectAtPublication(
  buckets: readonly ScoreBucket[],
  accumulator: ScoreAccumulator,
  scoreAt: number,
): PublicationScore {
  const scoreHour = hourStart(scoreAt)
  const folded = accumulator.scoreHour === undefined ? [...buckets] : [...buckets, { hourStart: accumulator.scoreHour, xp: accumulator.scoreHourXp }]
  const days = folded
    .filter((bucket) => bucket.hourStart >= weekStart(scoreHour) && bucket.hourStart <= scoreHour)
    .reduce<ScoreBucket[]>((sums, bucket) => addToBuckets(sums, dayStart(bucket.hourStart), bucket.xp), [])
  const today = days.find((bucket) => bucket.hourStart === dayStart(scoreHour))
  return { buckets: days, xp24h: today?.xp ?? 0, xp7d: days.reduce((total, bucket) => total + bucket.xp, 0), accumulator: { scoreHourXp: 0 } }
}
