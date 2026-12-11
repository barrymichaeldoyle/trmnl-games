import type { Locale } from '@trmnl-games/platform'
import { EARLIER_CHANGES } from './changelogEarlier'
import { changeKeysIn, RECENT_CHANGES, type ChangelogEntry, type GameTag } from './changelogRecent'

/**
 * The whole public dev log (D153), newest first: the newest entries (changelogRecent.ts, which the front page and the
 * companion read on their own) ahead of the rest (changelogEarlier.ts). The What's new page reads it all from here; the
 * companion's card imports it only for a player whose mark is older than the recent file (D264).
 */
export { changeDay, changeIn, changeIsFor, changeKey, type ChangelogEntry } from './changelogRecent'
export { GAME_TAGS, type GameTag } from './gameTags'

export const CHANGELOG: ReadonlyArray<ChangelogEntry> = [...RECENT_CHANGES, ...EARLIER_CHANGES]

/**
 * D154: every change with a key that sorts by when it was added: its day, then its place in that day counted from the
 * day's first change ("2026-10-14.03"). The companion's card shows the keys after the owner's `whatsNewSince`, for the
 * changes that concern its game (D225).
 */
export const changeKeys = (locale: Locale = 'en', game?: GameTag): Array<{ key: string; title: string }> => changeKeysIn(CHANGELOG, locale, game)
