import { describe, expect, it } from 'vitest'
import { unknownServerFnResponse } from '../../apps/web/src/server/unknownServerFn'

const request = (path: string) => new Request(`https://trmnlgames.com${path}`)
const notFound = (id: string) => new Error(`Server function info not found for ${id}`)

describe('unknown server function ids (TRMNL-GAMES-B)', () => {
  it('answers a made-up id with a 404', () => {
    const response = unknownServerFnResponse(request('/_serverFn/x?payload=1'), notFound('x'))
    expect(response?.status).toBe(404)
    expect(response?.headers.get('Cache-Control')).toBe('no-store')
  })

  it('leaves real faults to be reported', () => {
    const built = 'a'.repeat(64)
    expect(unknownServerFnResponse(request(`/_serverFn/${built}`), notFound(built))).toBeNull()
    expect(unknownServerFnResponse(request('/_serverFn/x'), new Error('Clerk is down'))).toBeNull()
    expect(unknownServerFnResponse(request('/desk-crawler'), notFound('x'))).toBeNull()
  })
})
