import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// Start drops its default CSRF check when an app exports a `startInstance`, without any production warning.
it('checks server function calls for a cross-site origin', () => {
  const start = readFileSync(new URL('../../apps/web/src/start.ts', import.meta.url), 'utf8')
  expect(start).toMatch(/const refuseCrossSiteCalls = createCsrfMiddleware\(\{\s*filter: \(\{ handlerType \}\) => handlerType === 'serverFn',/)
  expect(start).toMatch(/requestMiddleware: \[[^\]]*\brefuseCrossSiteCalls\b/)
})
