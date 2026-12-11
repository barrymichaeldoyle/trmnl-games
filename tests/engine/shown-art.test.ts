import { describe, expect, it } from 'vitest'
import { screenMarkup as deskCrawler } from '@trmnl-games/desk-crawler/templates/screen'
import { screenMarkup as idleAngler } from '@trmnl-games/idle-angler/templates/screen'
import { SHOW_ART, shownArtOnly } from '@trmnl-games/engine/shownArt'

describe('shown art only (D261)', () => {
  it('defers every image to the script that ends the view', () => {
    expect(shownArtOnly('<div class="lg:hidden"><img class="image lg:hidden" src="{{ a | replace: ".png", "-bwry.png" }}" alt=""><img src="b"></div>')).toBe(
      `<div class="lg:hidden"><img class="image lg:hidden" data-src="{{ a | replace: ".png", "-bwry.png" }}" alt=""><img data-src="b"></div>${SHOW_ART}`,
    )
  })

  it('leaves no image in either live game with a src the browser would fetch before the script picks', () => {
    for (const [game, markups] of Object.entries({ deskCrawler, idleAngler })) {
      for (const [layout, markup] of Object.entries(markups)) {
        const images = markup.match(/<img\b[^>]*>/g) ?? []
        expect(images.length, `${game} ${layout}`).toBeGreaterThan(0)
        for (const image of images) expect(image, `${game} ${layout}`).not.toMatch(/\ssrc=/)
        expect(markup.endsWith(SHOW_ART), `${game} ${layout}`).toBe(true)
      }
    }
  })

  it('asks only device classes, never the fitters’ plain hidden or their give-way blocks', () => {
    expect(SHOW_ART).toContain("img.dataset.src.startsWith('data:')")
    expect(SHOW_ART).toContain("!el.hasAttribute('data-give-way')")
    expect(SHOW_ART).toContain('(?:sm|md|lg|portrait|landscape|1bit|2bit|4bit):')
  })
})
