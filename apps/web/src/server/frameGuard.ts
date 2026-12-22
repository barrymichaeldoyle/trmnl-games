/** Only our own pages may show a page in a frame, so another site cannot lay ours under a decoy and steal a click. */
export function refuseForeignFrames(response: Response): Response {
  const headers = new Headers(response.headers)
  headers.set('Content-Security-Policy', "frame-ancestors 'self'")
  headers.set('X-Frame-Options', 'SAMEORIGIN')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}
