import { describe, expect, it } from 'vitest'
import { serverMessage, serverMessages } from '../../apps/web/src/i18n/serverMessages'

const slots = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()

/** D265: each language's server messages are a catalog keyed like the English table they are matched against. */
describe('server messages', () => {
  it('fills the same slots in every language as in English', () => {
    for (const [locale, copy] of Object.entries(serverMessages)) {
      for (const [id, english] of Object.entries(serverMessages.en)) expect(slots(copy[id as keyof typeof copy]), `${locale} ${id}`).toEqual(slots(english))
    }
  })

  it('translates a known message and leaves an unknown one in English', () => {
    expect(serverMessage('Sign in to continue.', 'fr')).toBe(serverMessages.fr.signInToContinue)
    expect(serverMessage('Sign in to continue.', 'en')).toBe('Sign in to continue.')
    expect(serverMessage('Something no catalog holds.', 'de')).toBe('Something no catalog holds.')
  })
})
