import { ConvexQueryClient } from '@convex-dev/react-query'
import { QueryClient } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'
import { ConvexReactClient } from 'convex/react'
import { routeTree } from './routeTree.gen'
import { installDomMismatchGuard } from './lib/domMismatch'
import { reloadIfBehindDeploy } from './lib/deployWatch'
import { restHiddenTab } from './lib/hiddenTab'
import { reportError } from './lib/errorReporting'
import { RouteError } from './lib/routeError'
import { isStaleChunkError, recoverFromStaleChunks, reloadingForNewBuild } from './lib/staleChunks'
import { holdQueriesForAuth } from './lib/authHold'

/**
 * Called once per request on the server and once in the browser, so the Convex
 * client and any auth token set on it are request-scoped (architecture.md).
 */
export function getRouter() {
  const convexUrl = import.meta.env.VITE_CONVEX_URL
  if (!convexUrl) throw new Error('VITE_CONVEX_URL is not set')
  // A signed-in browser holds Convex queries until Clerk sends the first token: run signed out, they would answer for a
  // stranger (no hero, no admin listing) and replace the server render until sign-in caught up. __root releases the
  // hold if Clerk turns out to be signed out after all.
  const convex = new ConvexReactClient(convexUrl, { unsavedChangesWarning: false, expectAuth: holdQueriesForAuth() })
  const convexQueryClient = new ConvexQueryClient(convex)
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        throwOnError: true,
        queryKeyHashFn: convexQueryClient.hashFn(),
        queryFn: convexQueryClient.queryFn(),
      },
    },
  })
  convexQueryClient.connect(queryClient)

  const router = createRouter({
    routeTree,
    context: { queryClient, convexClient: convex, convexQueryClient },
    scrollRestoration: true,
    defaultPreload: 'intent',
    // D286: a change of page crossfades (styles.css); the first load, a hash or a search change does not.
    defaultViewTransition: { types: ({ fromLocation, pathChanged }) => (fromLocation && pathChanged ? ['page'] : false) },
    defaultErrorComponent: RouteError,
    // CatchBoundary keeps the component stack in onCatch and does not pass it to the error screen.
    defaultOnCatch: (error, errorInfo) => {
      if (reloadingForNewBuild() || isStaleChunkError(error)) return
      // An old bundle can crash on data the new backend changed: reload onto the deployed build rather than report it.
      void reloadIfBehindDeploy().then((reloading) => { if (!reloading) reportError(error, 'route', errorInfo.componentStack ?? undefined) })
    },
  })
  setupRouterSsrQueryIntegration({ router, queryClient })
  if (typeof window !== 'undefined') {
    recoverFromStaleChunks()
    installDomMismatchGuard()
    restHiddenTab(convexQueryClient)
  }
  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
