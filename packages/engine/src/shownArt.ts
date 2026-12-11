/**
 * D261: a device downloads only the art it shows. The templates carry every device's art side by side (the OG's and
 * the X's sizes and arrangements, both orientations, grey and four-ink, the Frame's six inks) and let the screen's
 * classes hide the rest, but a browser fetches a hidden image all the same. TRMNL's request names one representative
 * device, not every screen showing the instance, so the server cannot choose; the page can.
 *
 * `shownArtOnly` moves every image's `src` to `data-src` and ends the view with a script that, while the page is still
 * parsing, gives it back: at once for a data URI (a mark, which costs no download), and for network art unless the
 * image or a block around it is hidden by a device class (a breakpoint, orientation or bit-depth variant, or the
 * Frame's swap). Only device classes count, because the story fitters hide and show blocks with plain `hidden` after
 * the page loads; blocks they give way with (`data-give-way`) never count. The framework never changes the screen's
 * classes, its stylesheet has loaded before any script runs, and an image given its `src` during parsing still holds
 * up the load event TRMNL waits for.
 */
export const SHOW_ART = `<script>
(() => {
  const view = document.currentScript.closest('.view') || document;
  const device = /(?:^|\\s)(?:sm|md|lg|portrait|landscape|1bit|2bit|4bit):[a-z-]+/;
  const gated = (el) => !el.hasAttribute('data-give-way') && (el.hasAttribute('data-frame-art') || el.hasAttribute('data-frame-hide') || device.test(el.className));
  const hidden = (img) => { for (let el = img; el && el !== view; el = el.parentElement) if (gated(el) && getComputedStyle(el).display === 'none') return true; return false; };
  view.querySelectorAll('img[data-src]').forEach((img) => { if (img.dataset.src.startsWith('data:') || !hidden(img)) img.src = img.dataset.src; });
})();
</script>`

/** One view's markup with its images deferred to `SHOW_ART`, which it ends with. */
export const shownArtOnly = (markup: string) => markup.replace(/<img\b([^>]*?)\ssrc="/g, '<img$1 data-src="') + SHOW_ART
