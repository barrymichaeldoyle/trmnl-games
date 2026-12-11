import { encodePngIndexed } from './png'

/**
 * The TRMNL Frame's six inks (palette `color-6a`, D260), in the index order of the PNGs we send. TRMNL maps each pure
 * value to an ink; the panel prints them muted, so colours are matched against the printed tones below.
 */
export const SIX_INK_PALETTE = [[0, 0, 0], [255, 255, 255], [255, 0, 0], [255, 255, 0], [0, 255, 0], [0, 0, 255]] as const
export const SixInk = { Black: 0, White: 1, Red: 2, Yellow: 3, Green: 4, Blue: 5 } as const
export type SixInk = (typeof SixInk)[keyof typeof SixInk]

/**
 * The inks as the framework's preview shows the printed panel (`screen--preview-colors screen--color-6a`), with the
 * paper lifted to white so a colour painted for a screen keeps its lightness when it is matched.
 */
const PRINTED: ReadonlyArray<readonly [number, number, number]> = [[0x00, 0x00, 0x00], [0xdb, 0xdb, 0xdb], [0xa0, 0x20, 0x20], [0xf0, 0xe0, 0x50], [0x60, 0x80, 0x50], [0x50, 0x80, 0xb8]].map(
  (rgb) => rgb.map((c) => Math.min(255, (c * 255) / 0xdb)) as unknown as readonly [number, number, number],
)

const linear = (c: number) => {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

/** OKLab from linear RGB: a perceptual space, so the nearest mix is the one that looks nearest. */
function oklab([r, g, b]: readonly [number, number, number]): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

/**
 * One way to print a colour: the ink on each cell of a 2x2 block, by the cell's rank in `RANK`. Any four inks may share
 * a block, so a pale teal can be paper, green and blue, which no single ink or pair of inks comes near.
 */
export type InkMix = readonly [SixInk, SixInk, SixInk, SixInk]

const LINEAR_INKS = PRINTED.map((rgb) => rgb.map(linear) as unknown as readonly [number, number, number])
const MIXES: ReadonlyArray<{ mix: InkMix; lab: [number, number, number] }> = (() => {
  const out: Array<{ mix: InkMix; lab: [number, number, number] }> = []
  for (let a = 0; a < 6; a += 1)
    for (let b = a; b < 6; b += 1)
      for (let c = b; c < 6; c += 1)
        for (let d = c; d < 6; d += 1) {
          const inks = [a, b, c, d] as SixInk[]
          // The commonest ink takes the diagonal (ranks 0 and 1), so a half mix is a checker, never stripes.
          const counts = new Map<SixInk, number>()
          for (const ink of inks) counts.set(ink, (counts.get(ink) ?? 0) + 1)
          const ordered = [...counts.entries()].sort((x, y) => y[1] - x[1] || x[0] - y[0]).flatMap(([ink, n]) => Array<SixInk>(n).fill(ink))
          const mean = [0, 1, 2].map((i) => inks.reduce<number>((sum, ink) => sum + LINEAR_INKS[ink]![i]!, 0) / 4) as unknown as [number, number, number]
          out.push({ mix: ordered as unknown as InkMix, lab: oklab(mean) })
        }
  return out
})()

const cache = new Map<string, InkMix>()

/** The 2x2 blend of inks that prints nearest a `#rrggbb` colour, matched against the printed inks in OKLab. */
export function inkMix(hex: string): InkMix {
  const key = hex
  const known = cache.get(key)
  if (known) return known
  const target = oklab([1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16))) as unknown as [number, number, number])
  let best = MIXES[0]!
  let bestDistance = Infinity
  for (const candidate of MIXES) {
    const distance = (candidate.lab[0] - target[0]) ** 2 + (candidate.lab[1] - target[1]) ** 2 + (candidate.lab[2] - target[2]) ** 2
    if (distance < bestDistance) {
      best = candidate
      bestDistance = distance
    }
  }
  cache.set(key, best.mix)
  return best.mix
}

/** A 2x2 ordered pattern: ranks 0 and 1 are one diagonal, 2 and 3 the other. */
const RANK = [
  [0, 2],
  [3, 1],
] as const
/**
 * A hand-picked blend from ink letters, most common first: `blend('WWWB')` is paper with a quarter blue. Backdrops
 * that cover much of a picture (a sky, the water) are drawn this way rather than matched, since the nearest match to a
 * soft sky is plain paper and to a sunset a solid ink.
 */
export function blend(letters: string): InkMix {
  const ink: Record<string, SixInk> = { K: SixInk.Black, W: SixInk.White, R: SixInk.Red, Y: SixInk.Yellow, G: SixInk.Green, B: SixInk.Blue }
  if (!/^[KWRYGB]{4}$/.test(letters)) throw new Error(`blend needs four ink letters, got ${letters}`)
  return [...letters].map((letter) => ink[letter]!) as unknown as InkMix
}
export const PAPER = blend('WWWW')

export const inkAt = (mix: InkMix, x: number, y: number): SixInk => mix[RANK[y & 1]![x & 1]!]

/**
 * A painted grid (`#rrggbb` per art cell, null where the caller's `clear` blend shows) as a six-ink PNG at a
 * whole-number scale. Mixes are patterned per output pixel, the finest the panel can print, so a mixed cell reads
 * as one tone rather than a coarse checker of art pixels. `chosen` overrides the nearest blend for tones drawn by hand.
 */
export function sixInkPng(grid: ReadonlyArray<ReadonlyArray<string | null>>, scale: number, clear: (x: number, y: number) => InkMix = () => PAPER, chosen: Readonly<Record<string, InkMix>> = {}): Uint8Array {
  const height = grid.length
  const width = grid[0]?.length ?? 0
  const outWidth = width * scale
  const index = new Uint8Array(outWidth * height * scale)
  for (let y = 0; y < height; y += 1) {
    const row = grid[y]!
    for (let x = 0; x < width; x += 1) {
      const painted = row[x]
      const mix = painted ? (chosen[painted.toLowerCase()] ?? inkMix(painted)) : clear(x, y)
      for (let dy = 0; dy < scale; dy += 1) {
        const py = y * scale + dy
        for (let dx = 0; dx < scale; dx += 1) {
          const px = x * scale + dx
          index[py * outWidth + px] = inkAt(mix, px, py)
        }
      }
    }
  }
  return encodePngIndexed(outWidth, height * scale, index, SIX_INK_PALETTE)
}
