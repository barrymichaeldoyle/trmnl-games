import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { blend, inkAt, inkMix, SIX_INK_PALETTE, SixInk, sixInkPng } from '@trmnl-games/engine/art/sixInk'
import { FRAME_STYLE } from '@trmnl-games/engine/frame'
import { parseScenePath, renderBadgePng, renderScenePng } from '@trmnl-games/desk-crawler/art/route'
import { MEDIUM_SCALE, STAGE_HEIGHT, STAGE_WIDTH } from '@trmnl-games/desk-crawler/art/scene'
import { scenePath } from '@trmnl-games/desk-crawler/art/sceneKey'
import { screenMarkup } from '@trmnl-games/desk-crawler/templates/screen'
import { frameBands } from '@trmnl-games/idle-angler/art/frameBands'
import { parseScenePath as parseIaScenePath, renderIdleAnglerArt, sceneBase } from '@trmnl-games/idle-angler/art/route'
import type { SceneKey } from '@trmnl-games/idle-angler/art/scene'
import { screenMarkup as iaMarkup } from '@trmnl-games/idle-angler/templates/screen'

/** An 8-bit indexed PNG's palette and pixels. */
function decode(png: Uint8Array) {
  const view = new DataView(png.buffer, png.byteOffset)
  const chunks = new Map<string, Uint8Array>()
  for (let at = 8; at < png.length; ) {
    const length = view.getUint32(at)
    chunks.set(String.fromCharCode(...png.slice(at + 4, at + 8)), png.slice(at + 8, at + 8 + length))
    at += 12 + length
  }
  const [width, height] = [view.getUint32(16), view.getUint32(20)]
  expect(png[24]).toBe(8)
  const raw = inflateSync(chunks.get('IDAT')!)
  const pixels = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) pixels.set(raw.subarray(y * (width + 1) + 1, (y + 1) * (width + 1)), y * width)
  return { width, height, palette: chunks.get('PLTE')!, pixels }
}

describe('six-ink art for the TRMNL Frame (D260)', () => {
  it('prints an ink as itself and a soft tone as a blend', () => {
    expect(inkMix('#000000')).toEqual([SixInk.Black, SixInk.Black, SixInk.Black, SixInk.Black])
    expect(inkMix('#ffffff')).toEqual([SixInk.White, SixInk.White, SixInk.White, SixInk.White])
    expect(new Set(inkMix('#d4473f'))).toContain(SixInk.Red) // the stapler mimic stays red
    expect(new Set(inkMix('#5fb35a'))).toContain(SixInk.Green) // the cable serpent stays green
    expect(new Set(inkMix('#4f98c8'))).toContain(SixInk.Blue) // river water stays blue
  })

  it('spreads a half blend as a checker on the 2x2 block', () => {
    const half = blend('BBWW')
    expect([inkAt(half, 0, 0), inkAt(half, 1, 1)]).toEqual([SixInk.Blue, SixInk.Blue])
    expect([inkAt(half, 1, 0), inkAt(half, 0, 1)]).toEqual([SixInk.White, SixInk.White])
    expect(() => blend('BBW')).toThrow()
  })

  it('writes only the six inks, in the palette TRMNL maps to the panel', () => {
    const png = decode(sixInkPng([['#d4473f', null], ['#4f98c8', '#000000']], 3))
    expect([...png.palette]).toEqual(SIX_INK_PALETTE.flat())
    expect([png.width, png.height]).toEqual([6, 6])
    expect(Math.max(...png.pixels)).toBeLessThan(6)
    expect(png.pixels[3]).toBe(SixInk.White) // the clear cell is paper
    expect(png.pixels[35]).toBe(SixInk.Black)
  })

  it("serves Desk Crawler's scenes with a -6a suffix on current paths only", () => {
    const path = scenePath('server_room', 'fight', { kind: 'monster', id: 'cable_serpent', elite: false }, MEDIUM_SCALE)
    const frame = path.replace('.png', '-6a.png')
    expect(parseScenePath(frame)).toMatchObject({ sixInk: true, bwry: false })
    expect(parseScenePath(path)?.sixInk).toBe(false)
    expect(parseScenePath('/art/scene/v4/office_cubicles/night/idle/none/5-6a.png')).toBeNull()
    const png = decode(renderScenePng(frame)!)
    expect([png.width, png.height]).toEqual([STAGE_WIDTH * MEDIUM_SCALE, STAGE_HEIGHT * MEDIUM_SCALE])
    const inks = new Set(png.pixels)
    for (const ink of [SixInk.Black, SixInk.White, SixInk.Red, SixInk.Green, SixInk.Blue]) expect(inks).toContain(ink)
  })

  it("serves Idle Angler's scenes with a -6a suffix over the Frame's own sky and water", () => {
    const key: SceneKey = { water: 'river_bend', band: 'day', weather: 'clear', pose: 'waiting', fish: null, season: 'summer' }
    const frame = `${sceneBase(key)}/252/5-6a.png`
    expect(parseIaScenePath(frame)).toMatchObject({ width: 252, scale: 5, sixInk: true })
    expect(parseIaScenePath(`${sceneBase(key)}/252/5.png`)?.sixInk).toBe(false)
    const art = renderIdleAnglerArt(frame, 'https://example.test')!
    expect(art.immutable).toBe(true)
    const png = decode(art.png)
    expect([png.width, png.height]).toEqual([252 * 5, 40 * 5])
    // The top of a clear day sky is half blue, half paper.
    expect(new Set([png.pixels[0], png.pixels[1]])).toEqual(new Set([SixInk.Blue, SixInk.White]))
  })

  it('draws a blend for every one of the stage’s rows, navy at night rather than black', () => {
    for (const band of ['dawn', 'day', 'dusk', 'night'] as const)
      for (const weather of ['clear', 'fog'] as const)
        for (const water of ['millpond', 'river_bend', 'harbour_pier', 'heron_lake', 'deep_sea', 'frozen_tarn'] as const) expect(frameBands({ water, band, weather })).toHaveLength(40)
    expect(frameBands({ water: 'deep_sea', band: 'night', weather: 'clear' })[0]).toContain(SixInk.Blue)
  })

  it('swaps in the six-ink scene in the full view alone, with pixelated scaling', () => {
    expect(FRAME_STYLE).toContain('image-rendering:pixelated')
    for (const markup of [screenMarkup, iaMarkup]) {
      expect(markup.markup).toContain('data-frame-art="true"')
      expect(markup.markup).toContain('-6a.png')
      // Mashup views carry no FRAME_STYLE, so their Frame-only marks stay hidden and their six-ink art is never fetched (D261).
      for (const view of [markup.markup_half_horizontal, markup.markup_half_vertical, markup.markup_quadrant]) {
        expect(view).not.toContain('image-rendering:pixelated')
        for (const tag of view.match(/<img\b[^>]*-6a\.png[^>]*>/g) ?? []) expect(tag).toMatch(/class="[^"]*\bhidden\b[^"]*" data-frame-art="true" data-src=/)
      }
    }
  })
})

describe('the rest of the TRMNL Frame in colour (D262)', () => {
  const inksIn = (png: Uint8Array | null | undefined) => new Set(decode(png!).pixels)

  it('prints badges with paper discs, black art and hand-drawn rings, at twice the device scale', () => {
    const gold = renderBadgePng('/art/badge/v1/elites/3/2-6a.png')
    const { width } = decode(gold!)
    expect(width).toBe(80)
    expect(inksIn(gold)).toEqual(new Set([SixInk.White, SixInk.Yellow, SixInk.Black]))
    const silver = renderIdleAnglerArt('/art/ia/badge/v2/catches/2/2-6a.png', 'https://x.test')!.png
    expect(inksIn(silver)).toEqual(new Set([SixInk.White, SixInk.Black]))
    expect(renderBadgePng('/art/badge/v1/elites/3/2-bwry.png')).toBeNull()
  })

  it('prints a fish in its own colours with a black outline', () => {
    const fish = renderIdleAnglerArt('/art/ia/fish/v1/perch/6-6a.png', 'https://x.test')!.png
    const inks = inksIn(fish)
    expect(inks).toContain(SixInk.Black)
    expect(inks).toContain(SixInk.Green)
  })

  it('colours accents on the Frame alone, in the framework’s own ink variables', () => {
    for (const ink of ['red', 'yellow', 'green', 'blue']) {
      expect(FRAME_STYLE).toContain(`.trmnl .screen--frame [data-frame-ink~="text-${ink}"]{--tn-text-color:var(--theme-text-${ink}-color, var(--text-${ink}-color))`)
      expect(FRAME_STYLE).toContain(`.trmnl .screen--frame [data-frame-ink~="bg-${ink}"]`)
    }
    expect(screenMarkup.markup).toContain('data-frame-ink="text-blue"')
    expect(screenMarkup.markup).toContain('data-frame-ink="text-green"')
    expect(screenMarkup.markup).toContain('/2-6a.png')
    for (const ink of ['bg-blue', 'bg-red', 'bg-green']) expect(iaMarkup.markup).toContain(`data-frame-ink="${ink}"`)
    expect(iaMarkup.markup).toContain('m_gem_epic_frame')
  })
})
