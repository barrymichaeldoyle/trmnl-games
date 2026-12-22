const SERVER_FN_PATH = /^\/_serverFn\/([^/]+)/
/** TanStack Start names each server function by a SHA-256 hash in a production build. */
const BUILT_ID = /^[0-9a-f]{64}$/

/**
 * TanStack Start throws for a server function id it does not know, which would answer a probe such as `/_serverFn/x`
 * with a 500 and a Sentry report. Returns a 404 to send instead, or null when the error is a real fault. An unknown id
 * with the shape of a built one stays a fault: a tab left open across a deploy may be calling a function that has gone.
 */
export function unknownServerFnResponse(request: Request, error: unknown): Response | null {
  const id = SERVER_FN_PATH.exec(new URL(request.url).pathname)?.[1]
  if (!id || BUILT_ID.test(id)) return null
  if (!(error instanceof Error) || !error.message.startsWith('Server function info not found for ')) return null
  return new Response('Not found', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}
