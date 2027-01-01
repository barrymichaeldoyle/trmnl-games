import { useCallback, useRef } from 'react'

/** How long the page settles after a container mounts before its changes animate: late data and fonts are not news. */
const SETTLE_MS = 600
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

type Box = { x: number; y: number; w: number; h: number }

/** Where a child sits in its container, before any transform; the container itself may move freely. */
const boxOf = (el: HTMLElement, container: HTMLElement): Box => {
  const inside = el.offsetParent === container
  return { x: el.offsetLeft - (inside ? 0 : container.offsetLeft), y: el.offsetTop - (inside ? 0 : container.offsetTop), w: el.offsetWidth, h: el.offsetHeight }
}
/** Fixed notices and closed dialogs take no room in the flow. */
const inFlow = (el: Element): el is HTMLElement => el instanceof HTMLElement && el.tagName !== 'DIALOG' && getComputedStyle(el).position !== 'fixed'
/** A disclosure inside is sliding open by itself (styles.css), pushing its siblings along frame by frame. */
const slidingInside = (el: HTMLElement) => el.getAnimations({ subtree: true }).some((a) => a instanceof CSSTransition && (a.transitionProperty === 'block-size' || a.transitionProperty === 'height'))

/**
 * D286: the container's children glide to their new places when one of them appears, leaves or changes size, instead of
 * jumping there; one that appears fades in, and one that leaves fades out where it stood. Only transforms and opacity
 * animate, so nothing is laid out twice. It stays out of the way when motion is reduced, while the page is settling,
 * when the window is resized, when a navigation swaps the children, and when the change is above the viewport (the
 * browser's scroll anchoring already holds the page still there).
 */
function watch(container: HTMLElement): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let started = performance.now()
  const gliding = new WeakMap<HTMLElement, Animation>()
  let boxes = new Map<HTMLElement, Box>()
  let width = container.offsetWidth
  let path = window.location.pathname
  const sizes = new ResizeObserver(() => settle())

  const settle = () => {
    const before = boxes
    const now = new Map<HTMLElement, Box>()
    for (const el of container.children) if (inFlow(el)) now.set(el, boxOf(el, container))
    boxes = now
    for (const el of before.keys()) if (!now.has(el)) sizes.unobserve(el)
    for (const el of now.keys()) if (!before.has(el)) sizes.observe(el)
    const resized = container.offsetWidth !== width
    const navigated = window.location.pathname !== path
    width = container.offsetWidth
    path = window.location.pathname
    // The new page settles like a fresh one.
    if (navigated) started = performance.now()
    if (reduced.matches || resized || navigated || document.hidden || performance.now() - started < SETTLE_MS) return
    const kept = [...now.keys()].filter((el) => before.has(el))
    if (kept.length === 0) return
    const { top, left } = container.getBoundingClientRect()
    const seen = (box: Box) => top + box.y + box.h > 0 && top + box.y < window.innerHeight
    const gone = [...before.entries()].filter(([el]) => !now.has(el))
    const changed = kept.filter((el) => before.get(el)!.h !== now.get(el)!.h)
    if (changed.some(slidingInside)) return
    // The topmost thing that changed decides whether the browser has already held the page still.
    const causes = [...gone.map(([, box]) => box), ...changed.map((el) => before.get(el)!), ...[...now.entries()].filter(([el]) => !before.has(el)).map(([, box]) => box)]
    if (causes.length > 0 && !causes.some((box) => top + box.y + box.h > 0)) return
    for (const el of kept) {
      const was = before.get(el)!
      const is = now.get(el)!
      // One still on its way starts again from where it is drawn.
      const drawn = gliding.get(el)?.playState === 'running' ? new DOMMatrix(getComputedStyle(el).transform) : null
      const dx = was.x - is.x
      const dy = was.y - is.y
      if ((dx === 0 && dy === 0) || (!seen(was) && !seen(is))) continue
      gliding.get(el)?.cancel()
      gliding.set(el, el.animate([{ transform: `translate(${dx + (drawn?.m41 ?? 0)}px, ${dy + (drawn?.m42 ?? 0)}px)` }, { transform: 'none' }], { duration: 280, easing: EASE }))
    }
    for (const [el, box] of now) if (!before.has(el) && seen(box)) el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE })
    for (const [el, box] of gone) if (seen(box)) fadeOut(el, { ...box, x: left + box.x, y: top + box.y })
  }

  const children = new MutationObserver(settle)
  children.observe(container, { childList: true })
  settle()
  return () => { children.disconnect(); sizes.disconnect() }
}

/** A copy of the removed element, outside React's tree and hidden from assistive tech, fading where it stood. */
function fadeOut(el: HTMLElement, box: Box) {
  const ghost = el.cloneNode(true) as HTMLElement
  for (const node of [ghost, ...ghost.querySelectorAll('[id]')]) node.removeAttribute('id')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  Object.assign(ghost.style, { position: 'fixed', margin: '0', listStyle: 'none', left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px`, pointerEvents: 'none', zIndex: '1' })
  document.body.append(ghost)
  const done = () => ghost.remove()
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' }).finished.then(done, done)
}

/** Put the returned ref on a flex or grid container whose children come, go or change size. */
export function useGlide<T extends HTMLElement>(): (node: T | null) => void {
  const stop = useRef<(() => void) | null>(null)
  return useCallback((node: T | null) => {
    stop.current?.()
    stop.current = node && typeof ResizeObserver !== 'undefined' && typeof node.animate === 'function' ? watch(node) : null
  }, [])
}
