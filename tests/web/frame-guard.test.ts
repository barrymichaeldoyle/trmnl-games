import { expect, it } from 'vitest'
import { refuseForeignFrames } from '../../apps/web/src/server/frameGuard'

it('lets only our own pages frame a response and keeps the rest of it', async () => {
  const response = refuseForeignFrames(new Response('page', { status: 404, headers: { 'Cache-Control': 'no-store' } }))
  expect(response.headers.get('Content-Security-Policy')).toBe("frame-ancestors 'self'")
  expect(response.headers.get('X-Frame-Options')).toBe('SAMEORIGIN')
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(response.status).toBe(404)
  expect(await response.text()).toBe('page')
  // A redirect from Response.redirect has immutable headers.
  expect(refuseForeignFrames(Response.redirect('https://trmnlgames.com/', 302)).headers.get('Location')).toBe('https://trmnlgames.com/')
})
