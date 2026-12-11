/**
 * D261: a device downloads only the device-specific art it shows. The templates carry every device's art side by side
 * (the OG's and the X's sizes, grey and four-ink, the Frame's six inks) and let the screen's classes hide the rest, but
 * a browser fetches a hidden image all the same, so each render pulled four or five scenes to show one. TRMNL's
 * request names one representative device, not every screen showing the instance, so the server cannot choose; the
 * page can.
 *
 * `shownArtOnly` moves `src` to `data-src` on each image whose own classes pick a device (`lg:`, `1bit:`-style
 * variants, `data-frame-*`) and ends the view with a script that, while the page is still parsing, gives `src` back to
 * those the device displays. Only the image itself and its orientation block are asked: the story fitters hide and
 * restore whole blocks, rewriting their device classes, after the page loads, so a block's state at parse time says
 * nothing about what ends up shown. The framework never changes the screen's classes, its stylesheet has loaded before
 * any script runs, and an image given its `src` during parsing still holds up the load event TRMNL waits for.
 */
export const SHOW_ART = `<script>
(() => {
  const view = document.currentScript.closest('.view') || document;
  const hidden = (el) => !!el && getComputedStyle(el).display === 'none';
  view.querySelectorAll('img[data-src]').forEach((img) => {
    if (!hidden(img) && !hidden(img.closest('.portrait\\\\:hidden, .landscape\\\\:hidden'))) img.src = img.dataset.src;
  });
})();
</script>`

/** An image whose own classes or marks show it on some devices only. */
const DEVICE_ONLY = /\sclass="[^"]*\b(?:sm|md|lg|1bit|2bit|4bit):(?:hidden|block|flex|inline)|\sdata-frame-(?:art|hide)=/

/** One view's markup with its device-only images deferred to `SHOW_ART`, which it ends with. */
export const shownArtOnly = (markup: string) =>
  markup.replace(/<img\b[^>]*>/g, (tag) => (DEVICE_ONLY.test(tag) ? tag.replace(/\ssrc="/, ' data-src="') : tag)) + SHOW_ART
