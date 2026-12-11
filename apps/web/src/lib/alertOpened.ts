import { useLocation } from '@tanstack/react-router'
import { useEffect } from 'react'
import { captureAnalytics } from './analytics'

// Apart from the Alerts card (routes/app/desk-crawler/-alerts.tsx) because every game's shell calls this hook, and the
// card's module carries Desk Crawler's More copy in every language (D264).
const OPENED_KINDS = new Set(['asleep', 'merchant', 'cooler_full', 'bait_out', 'major_decision', 'life_ended', 'new_arrival', 'beds_ripe', 'new_seed'])

/** `alert opened` with the kind from the alert's link parameter, once, then the parameter leaves the address bar. */
export function useAlertOpened(ready: boolean) {
  const location = useLocation()
  useEffect(() => {
    if (!ready) return
    const params = new URLSearchParams(window.location.search)
    const kind = params.get('alert')
    // D115: Idle Angler's alert links carry cooler_full and bait_out; D159: Paper Lives' carry its three.
    if (kind === null || !OPENED_KINDS.has(kind)) return
    captureAnalytics('alert opened', { kind })
    params.delete('alert')
    const query = params.toString()
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
  }, [location.pathname, ready])
}
