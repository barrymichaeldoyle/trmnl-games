/**
 * The games a dev-log change can belong to (D225). A change without a `game` is for every player: the site, the
 * companion shell, both games. Kept apart from the changelog files because /whats-new's `validateSearch` reads it, and
 * a route's options outside `component` ship in every page's main script (D212): importing the tags from the changelog
 * there carried the whole dev log into every page.
 */
export type GameTag = 'desk-crawler' | 'idle-angler'
export const GAME_TAGS: readonly GameTag[] = ['desk-crawler', 'idle-angler']
export const GAME_TAG_NAMES: Readonly<Record<GameTag, string>> = { 'desk-crawler': 'Desk Crawler', 'idle-angler': 'Idle Angler' }
