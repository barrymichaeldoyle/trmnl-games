import { inked, type Sprite } from './canvas'

/** The tones a 1-bit sprite is painted in: `ink` for ink cells, `paper` for white ones, `shade` alternating on the checker. */
export interface PaintTones {
  readonly ink?: string
  readonly paper?: string
  readonly shade?: readonly [string, string]
}

/**
 * Sprite layers, bottom to top, painted the way the companion paints them (`PaintedSprite`, `BadgeArt`): ink cells take
 * `ink`, paper cells `paper`, shaded cells alternate the two `shade` tones on the device's checker. Cells no layer paints
 * stay null. The TRMNL Frame prints the result in its six inks (D262, `sixInkPng`).
 */
export function paintLayers(layers: ReadonlyArray<{ readonly sprite: Sprite; readonly tones: PaintTones }>): Array<Array<string | null>> {
  const width = layers[0]?.sprite.width ?? 0
  const height = layers[0]?.sprite.height ?? 0
  const grid = Array.from({ length: height }, () => new Array<string | null>(width).fill(null))
  for (const { sprite, tones } of layers) {
    sprite.rows.forEach((row, y) => {
      ;[...row].forEach((ch, x) => {
        const black = inked(ch, x, y)
        if (black === null) return
        const colour = ch === '#' ? tones.ink : ch === 'w' ? tones.paper : tones.shade ? tones.shade[black ? 0 : 1] : black ? tones.ink : tones.paper
        if (colour) grid[y]![x] = colour
      })
    })
  }
  return grid
}

/** A painted grid with some tones swapped: the Frame prints the companion's near-white disc as paper and its near-black ink as black (D262). */
export const recolour = (grid: ReadonlyArray<ReadonlyArray<string | null>>, swaps: Readonly<Record<string, string>>): Array<Array<string | null>> =>
  grid.map((row) => row.map((colour) => (colour === null ? null : (swaps[colour.toLowerCase()] ?? colour))))
