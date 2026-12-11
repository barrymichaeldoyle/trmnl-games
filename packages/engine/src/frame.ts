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

/** The Frame's accent inks (D262): green and blue join the red and yellow every ink panel already gets. */
const FRAME_INKS = ['red', 'yellow', 'green', 'blue'] as const
export type FrameInk = `${'text' | 'bg'}-${(typeof FRAME_INKS)[number]}`

/** The framework's own `text--<ink>` and `bg--<ink>` declarations (3.4.0), applied on the Frame alone. */
const inkRule = (ink: (typeof FRAME_INKS)[number]) =>
  `.trmnl .screen--frame [data-frame-ink~="text-${ink}"]{--tn-text-color:var(--theme-text-${ink}-color, var(--text-${ink}-color));--tn-text-image:var(--theme-text-${ink}-image, var(--text-${ink}-image, none));` +
  `--tn-text-clip:var(--theme-text-${ink}-clip, var(--text-${ink}-clip, border-box));--tn-text-under:var(--theme-text-${ink}-under, var(--text-${ink}-under, transparent));` +
  `color:var(--tn-text-color, inherit);background-color:var(--tn-text-under, transparent);background-image:var(--tn-text-image, none);background-size:var(--dither-bg-size, auto);` +
  `-webkit-background-clip:var(--tn-text-clip, border-box);background-clip:var(--tn-text-clip, border-box)}` +
  `.trmnl .screen--frame [data-frame-ink~="bg-${ink}"]{--tn-bg-color:var(--theme-bg-${ink}-color, var(--bg-${ink}-color, transparent));--tn-bg-image:var(--theme-bg-${ink}-image, var(--bg-${ink}-image, none));` +
  `background-color:var(--tn-bg-color, transparent);background-image:var(--tn-bg-image, none);background-size:var(--dither-bg-size, auto)}`

export const FRAME_STYLE =
  `<style>.trmnl .screen.screen--frame{--screen-w:${SIZE(2560)};--screen-h:${SIZE(1440)};--screen-w-original:${SIZE(2560)};--screen-h-original:${SIZE(1440)};` +
  `--pixel-ratio:${FRAME_SCALE};--dither-pixel-ratio:${FRAME_SCALE}}` +
  `.trmnl .screen.screen--frame.screen--portrait{--screen-w:${SIZE(1440)};--screen-h:${SIZE(2560)}}` +
  `.trmnl .screen--frame img{image-rendering:pixelated}` +
  `.trmnl .screen--frame [data-frame-art]{display:block !important}.trmnl .screen--frame [data-frame-hide]{display:none !important}` +
  FRAME_INKS.map(inkRule).join('') +
  `</style>`

/**
 * D260: the Frame's six-ink art. An image marked `frameArt` shows on the Frame alone and one marked `FRAME_HIDE` everywhere
 * but; both need `FRAME_STYLE` in the same view, so only the full view uses them. Elsewhere the Frame shows the
 * four-ink art its palette class picks, as before.
 */
export const FRAME_HIDE = ' data-frame-hide="true"'
export const frameArt = (src: string, classes = 'image') => `<img class="${classes} hidden" data-frame-art="true" src="${src}" alt="">`

/**
 * D262: an accent the Frame prints in colour while every other panel keeps its own look, e.g. `frameInk('bg-blue')` on
 * the angler's board row. Like the six-ink art, it needs `FRAME_STYLE` in the same view, so only full views have it.
 */
export const frameInk = (...inks: FrameInk[]) => ` data-frame-ink="${inks.join(' ')}"`
