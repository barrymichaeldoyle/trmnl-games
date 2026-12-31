import type { ConvexQueryClient } from '@convex-dev/react-query'

type VisibilitySource = Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>
type Subscriptions = Pick<ConvexQueryClient, 'subscriptions' | 'onUpdateQueryKeyHash'>

/** How long a tab stays hidden before it stops listening: a glance at another tab changes nothing. */
export const HIDDEN_MS = 2 * 60_000

/**
 * D274: a tab nobody is looking at stops its live queries, which otherwise all run again on every tick for as long as it
 * stays open. The page keeps what it last showed; when it is looked at again each query is asked afresh, and the
 * answer replaces the old one as any live update does.
 */
export function restHiddenTab(client: Subscriptions, source: VisibilitySource = document): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  /** Queries stopped here, by hash, each with the entry it was stopped on: one dropped and asked again since has a new entry. */
  const resting = new Map<string, Subscriptions['subscriptions'][string]>()

  const rest = () => {
    timer = undefined
    for (const [hash, subscription] of Object.entries(client.subscriptions)) {
      subscription.unsubscribe()
      // The query client calls this when it drops a query, which may happen while it rests.
      subscription.unsubscribe = () => {}
      resting.set(hash, subscription)
    }
  }
  const wake = () => {
    for (const [hash, subscription] of resting) {
      if (client.subscriptions[hash] === subscription) subscription.unsubscribe = subscription.watch.onUpdate(() => client.onUpdateQueryKeyHash(hash))
    }
    resting.clear()
  }
  const onChange = () => {
    clearTimeout(timer)
    timer = undefined
    if (source.visibilityState === 'visible') wake()
    else timer = setTimeout(rest, HIDDEN_MS)
  }
  source.addEventListener('visibilitychange', onChange)
  onChange()
  return () => {
    clearTimeout(timer)
    source.removeEventListener('visibilitychange', onChange)
    wake()
  }
}
