import { convexQuery } from '@convex-dev/react-query'
import { useQuery } from '@tanstack/react-query'
import { api } from '@trmnl-games/backend/api'
import { games } from '@trmnl-games/platform'
import { useConvexAuth } from 'convex/react'

// Apart from lib/idleAnglerPitch.tsx, which carries Idle Angler's content catalog for the pitch: the companion's
// shells read only these two (D264).

/** Idle Angler's TRMNL listing, or null while TRMNL reviews it (D210): every pitch reads this one value. */
export const IDLE_ANGLER_MARKETPLACE_URL = games['idle-angler'].marketplaceUrl as string | null

/** The signed-in viewer's angler, or null when they have none; undefined while it loads or when signed out. */
export function useMyAngler(enabled = true): { title: string; activationState: string; status: string } | null | undefined {
  const { isAuthenticated } = useConvexAuth()
  const { data } = useQuery({ ...convexQuery(api.idleAngler.anglers.dock, {}), enabled: enabled && isAuthenticated })
  return (data as { angler?: { title: string; activationState: string; status: string } | null } | undefined)?.angler
}
