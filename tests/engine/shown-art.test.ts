import { describe, expect, it } from 'vitest'
import { screenMarkup as deskCrawler } from '@trmnl-games/desk-crawler/templates/screen'
import { screenMarkup as idleAngler } from '@trmnl-games/idle-angler/templates/screen'
import { SHOW_ART, shownArtOnly } from '@trmnl-games/engine/shownArt'

describe('shown art only (D261)', () => {
  it('defers only the images whose own classes pick a device, then ends the view with the script', () => {
    const markup = '<div class="lg:hidden"><img class="image lg:hidden" src="{{ a | replace: ".png", "-bwry.png" }}" alt=""><img class="image hidden 1bit:block" src="b"><img class="image" src="c"><img class="image hidden" data-frame-art="true" src="d"></div>'
    expect(shownArtOnly(markup)).toBe(
      `<div class="lg:hidden"><img class="image lg:hidden" data-src="{{ a | replace: ".png", "-bwry.png" }}" alt=""><img class="image hidden 1bit:block" data-src="b"><img class="image" src="c"><img class="image hidden" data-frame-art="true" data-src="d"></div>${SHOW_ART}`,
    )
  })

  it('defers every scene variant in both live games, and every view ends with the script', () => {
    for (const [game, markups] of Object.entries({ deskCrawler, idleAngler })) {
      for (const [layout, markup] of Object.entries(markups)) {
        expect(markup.endsWith(SHOW_ART), `${game} ${layout}`).toBe(true)
        const variants = (markup.match(/<img\b[^>]*>/g) ?? []).filter((tag) => /(?:sm|md|lg|\dbit):(?:hidden|block)|data-frame-/.test(tag))
        expect(variants.length, `${game} ${layout}`).toBeGreaterThan(1)
        for (const tag of variants) expect(tag, `${game} ${layout}`).toMatch(/\sdata-src="/)
        for (const tag of variants) expect(tag, `${game} ${layout}`).not.toMatch(/\ssrc="/)
      }
    }
  })
})
