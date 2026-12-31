import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { HIDDEN_MS, restHiddenTab } from '../../apps/web/src/lib/hiddenTab'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

function tab() {
  const source = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState })
  const set = (state: DocumentVisibilityState) => {
    source.visibilityState = state
    source.dispatchEvent(new Event('visibilitychange'))
  }
  return { source, set }
}

/** A query client holding live queries, each counting its listeners. */
function client(...hashes: string[]) {
  const live = new Map<string, number>()
  const subscribe = (hash: string) => {
    live.set(hash, (live.get(hash) ?? 0) + 1)
    return () => { live.set(hash, live.get(hash)! - 1) }
  }
  const add = (hash: string) => ({ queryKey: ['convexQuery', hash, {}], watch: { onUpdate: () => subscribe(hash) }, unsubscribe: subscribe(hash) })
  const subscriptions = Object.fromEntries(hashes.map((hash) => [hash, add(hash)]))
  return { value: { subscriptions, onUpdateQueryKeyHash: vi.fn() } as never as Parameters<typeof restHiddenTab>[0], subscriptions, live, add }
}

it('stops live queries once a tab has been hidden a while, and starts them again when it is seen', () => {
  const { source, set } = tab()
  const { value, live } = client('hero', 'bag')
  restHiddenTab(value, source)
  set('hidden')
  vi.advanceTimersByTime(HIDDEN_MS - 1)
  expect([...live.values()]).toEqual([1, 1])
  vi.advanceTimersByTime(1)
  expect([...live.values()]).toEqual([0, 0])
  set('visible')
  expect([...live.values()]).toEqual([1, 1])
})

it('leaves a tab alone that comes back in time', () => {
  const { source, set } = tab()
  const { value, live } = client('hero')
  restHiddenTab(value, source)
  set('hidden')
  vi.advanceTimersByTime(HIDDEN_MS / 2)
  set('visible')
  vi.advanceTimersByTime(HIDDEN_MS * 2)
  expect(live.get('hero')).toBe(1)
})

it('does not bring back a query dropped while resting, nor double one asked again since', () => {
  const { source, set } = tab()
  const { value, subscriptions, live, add } = client('gone', 'again')
  restHiddenTab(value, source)
  set('hidden')
  vi.advanceTimersByTime(HIDDEN_MS)
  for (const hash of ['gone', 'again']) {
    subscriptions[hash]!.unsubscribe()
    delete subscriptions[hash]
  }
  subscriptions.again = add('again')
  set('visible')
  expect(live.get('gone')).toBe(0)
  expect(live.get('again')).toBe(1)
})
