import { clerkMiddleware } from '@clerk/tanstack-react-start/server'
import { captureException } from '@sentry/cloudflare'
import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'
import { refuseForeignFrames } from './server/frameGuard'
import { privateFlowResponse } from './server/privateFlowResponse'
import { permanentSlashRedirect } from './server/slashRedirect'
import { profileRateLimit, type RateLimiter } from './server/profileLimit'
import { unknownServerFnResponse } from './server/unknownServerFn'

/** Permanent trailing-slash redirects, private headers on credential handoffs, and no framing by other sites. */
const shapeResponse = createMiddleware().server(async ({ request, next }) => {
  const result = await next()
  return { ...result, response: refuseForeignFrames(privateFlowResponse(request, permanentSlashRedirect(request, result.response))) }
})

/** Per-IP budget for public hero pages (D109); the binding exists only in the deployed Worker. */
const limitProfiles = createMiddleware().server(async ({ request, next }) => {
  const { env } = await import('cloudflare:workers')
  return (await profileRateLimit(request, env.PROFILE_LIMITER as RateLimiter | undefined)) ?? next()
})

/**
 * Report an uncaught request or server-function error to Sentry (D113), then rethrow it unchanged. The `.server()`
 * bodies never reach the browser bundle, so the Sentry SDK only loads there after Allow analytics (lib/errorReporting).
 */
function reportAndRethrow(error: unknown, type: string): never {
  captureException(error, { mechanism: { type, handled: false } })
  throw error
}
const reportRequestErrors = createMiddleware().server(async ({ request, next }) => {
  try { return await next() } catch (error) {
    return unknownServerFnResponse(request, error) ?? reportAndRethrow(error, 'auto.middleware.tanstackstart.request')
  }
})
const reportFunctionErrors = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  try { return await next() } catch (error) { reportAndRethrow(error, 'auto.middleware.tanstackstart.server_function') }
})

/**
 * Server functions answer only our own pages. Start adds this check itself only for an app without a `startInstance`.
 * A call that names no origin passes: Safari before 16.4 sends nothing on a GET from our no-referrer install pages,
 * while every browser names the origin of a cross-site POST, and only POST functions change anything.
 */
const refuseCrossSiteCalls = createCsrfMiddleware({
  filter: ({ handlerType }) => handlerType === 'serverFn',
  allowRequestsWithoutOriginCheck: true,
})

// The reporters come first so they see every error the later middleware and handlers throw.
export const startInstance = createStart(() => ({
  requestMiddleware: [reportRequestErrors, refuseCrossSiteCalls, limitProfiles, shapeResponse, clerkMiddleware()],
  functionMiddleware: [reportFunctionErrors],
}))
