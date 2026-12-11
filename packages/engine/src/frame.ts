/**
 * The TRMNL Frame is a 31.5-inch, 2560x1440 panel that the framework lays out at 1x (`screen--frame screen--md`,
 * pixel ratio 1), so a template drew its OG sizes in a quarter of the screen, with the rest left empty. This rule lays the
 * Frame's screen out at half size (1280x720, or 720x1280 in portrait) and draws it at 2x, the way the framework draws
 * the X's 1040x780 at 1.8x. Twice is a whole number, so 1-bit art and the pixel fonts stay crisp, and images scale
 * pixelated, since smoothing would grey every edge and blur the six-ink art's one-pixel checker. The Frame is `md`,
 * so the OG's arrangements apply, with more stories in the extra room.
 *
 * Only the full view carries it: in a mashup the screen is shared with other plugins, and the rule would resize them too.
 * It also swaps in the Frame's six-ink art (`frameArt`, D260).
 */
export const FRAME_SCALE = 2

const SIZE = (px: number) => `calc(${px}px / ${FRAME_SCALE})`

export const FRAME_STYLE =
  `<style>.trmnl .screen.screen--frame{--screen-w:${SIZE(2560)};--screen-h:${SIZE(1440)};--screen-w-original:${SIZE(2560)};--screen-h-original:${SIZE(1440)};` +
  `--pixel-ratio:${FRAME_SCALE};--dither-pixel-ratio:${FRAME_SCALE}}` +
  `.trmnl .screen.screen--frame.screen--portrait{--screen-w:${SIZE(1440)};--screen-h:${SIZE(2560)}}` +
  `.trmnl .screen--frame img{image-rendering:pixelated}` +
  `.trmnl .screen--frame [data-frame-art]{display:block !important}.trmnl .screen--frame [data-frame-hide]{display:none !important}</style>`

/**
 * D260: the Frame's six-ink art. An image marked `frameArt` shows on the Frame alone and one marked `FRAME_HIDE` everywhere
 * but; both need `FRAME_STYLE` in the same view, so only the full view uses them. Elsewhere the Frame shows the
 * four-ink art its palette class picks, as before.
 */
export const FRAME_HIDE = ' data-frame-hide="true"'
export const frameArt = (src: string) => `<img class="image hidden" data-frame-art="true" src="${src}" alt="">`
