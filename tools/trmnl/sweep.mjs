/**
 * Headless sweep of the local TRMNL previews, the layout evidence behind docs/evidence/*-results.json. Run
 * `pnpm tsx tools/trmnl/preview.ts [--recap] --portrait` first; this serves `.previews` over localhost, loads every
 * `*--*.html` page in the pinned framework at its device's layout box with the Chromium that Playwright has cached
 * (`~/Library/Caches/ms-playwright`, installed by the Playwright MCP or `npx playwright install chromium`), waits for
 * the framework to settle, then records layout checks and optional screenshots. It approximates TRMNL's renderer;
 * real-device renders stay the acceptance gate.
 * Usage: pnpm sweep:trmnl <outJson> [--shots <dir>] [--filter <substring>] [--full-screen] [--no-title-bar] [--jobs <n>] [--fixed-wait]
 * (run from the repository root, or from a directory whose `.previews` holds the pages to sweep)
 * `--jobs` sets how many pages load at once, each in its own browser context (default: the cores less two, at most six).
 * Each page counts as settled once its fitted layout is unchanged across two frame pairs (at most two seconds);
 * `--fixed-wait` restores the old fixed 400 ms wait, to compare a run against it.
 * `--no-title-bar` hides every title bar the way a player's display setting does (its space stays, nothing draws), so
 * the fitter must bound the layout without one: on 2026-10-17 a hidden bar stopped it entirely (template v61).
 */
import { chromium } from 'playwright-core'
import { readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const [outJson] = process.argv.slice(2)
if (!outJson || outJson.startsWith('--')) throw new Error('Usage: pnpm sweep:trmnl <outJson> [--shots <dir>] [--filter <substring>]')
const shotsIndex = process.argv.indexOf('--shots')
const shotsDir = shotsIndex >= 0 ? process.argv[shotsIndex + 1] : null
const fullScreen = process.argv.includes('--full-screen')
const noTitleBar = process.argv.includes('--no-title-bar')
const filterIndex = process.argv.indexOf('--filter')
const filter = filterIndex >= 0 ? process.argv[filterIndex + 1] : null
const jobsIndex = process.argv.indexOf('--jobs')
const jobs = jobsIndex >= 0 ? Math.max(1, Number(process.argv[jobsIndex + 1]) || 1) : Math.max(1, Math.min(6, cpus().length - 2))
const fixedWait = process.argv.includes('--fixed-wait')
const previews = join(process.cwd(), '.previews')
const SIZES = {
  og: { markup: [800, 480], markup_half_horizontal: [800, 240], markup_half_vertical: [400, 480], markup_quadrant: [400, 240] },
  bwry: { markup: [800, 480], markup_half_horizontal: [800, 240], markup_half_vertical: [400, 480], markup_quadrant: [400, 240] },
  x: { markup: [1872, 1404], markup_half_horizontal: [1872, 702], markup_half_vertical: [936, 1404], markup_quadrant: [936, 702] },
  frame: { markup: [2560, 1440], markup_half_horizontal: [2560, 720], markup_half_vertical: [1280, 1440], markup_quadrant: [1280, 720] },
}

const server = createServer(async (req, res) => {
  try {
    const file = decodeURIComponent(new URL(req.url, 'http://x').pathname.slice(1))
    const body = noTitleBar ? (await readFile(join(previews, file), 'utf8')).replace('</head>', '<style>.title_bar{display:none !important}</style></head>') : await readFile(join(previews, file))
    res.setHeader('content-type', 'text/html; charset=utf-8')
    res.end(body)
  } catch {
    res.statusCode = 404
    res.end()
  }
})
await new Promise((resolve) => server.listen(0, resolve))
const port = server.address().port

const files = readdirSync(previews).filter((f) => f.endsWith('.html') && f.includes('--') && !f.startsWith('review--') && (!filter || f.includes(filter)))
if (shotsDir) mkdirSync(shotsDir, { recursive: true })
const browser = await chromium.launch()
const results = []
let failures = 0
/**
 * Waits until the fitted layout stops changing: the fitter's counts and markers, hidden elements, the view's text (the
 * clamps cut it) and unloaded images must read the same in two samples taken two frames apart. Capped at two seconds.
 */
const untilSettled = async () => {
  const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  const signature = () => {
    const marks = Array.from(document.querySelectorAll('[data-story-list], [data-fit-rows], [data-fill-rows], [data-recap-items], [data-adaptive-story], [data-gave-way]'))
      .map((el) => [el.dataset.storyCount, el.dataset.rowCount, el.dataset.recapCount, el.dataset.storyArrangement, el.dataset.gaveWay, Math.round(el.getBoundingClientRect().height)].join(','))
    return `${marks.join('|')}#${document.querySelectorAll('.hidden').length}#${document.querySelector('.view')?.innerText.length ?? 0}#${Array.from(document.images).filter((img) => !img.complete).length}`
  }
  const start = performance.now()
  let last = signature()
  for (;;) {
    await frames()
    const now = signature()
    if (now === last || performance.now() - start > 2000) return
    last = now
  }
}
/** One preview on a worker's page: load and settle it, run the checks, record the result and any screenshot. */
async function sweepOne(page, file) {
  const [state, deviceOrient, layoutExt] = file.split('--')
  const layout = layoutExt.replace('.html', '')
  const portrait = deviceOrient.endsWith('-portrait')
  const device = deviceOrient.replace('-portrait', '')
  // The whole screen, so every mashup slot is on the page in either orientation; checks measure the plugin's view.
  const [w, h] = SIZES[device].markup
  const size = portrait ? { width: h, height: w } : { width: w, height: h }
  await page.setViewportSize(size)
  // The framework loads from trmnl.com, so a stalled request could hold a page forever: bound each load and retry once.
  const settle = async () => {
    await page.goto(`http://127.0.0.1:${port}/${file}`, { waitUntil: 'load', timeout: 60000 })
    await page.waitForFunction(() => window.TRMNL_PLUGINS_READY === true, null, { timeout: 20000 }).catch(() => {})
    await page.evaluate(() => document.fonts.ready)
    if (fixedWait) { await page.waitForTimeout(400); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))) }
    else await page.evaluate(untilSettled)
  }
  const bounded = () => Promise.race([settle(), new Promise((_, reject) => setTimeout(() => reject(new Error(`timed out loading ${file}`)), 90000))])
  await bounded().catch(async (error) => {
    process.stdout.write(`retry ${file}: ${error.message}\n`)
    await bounded()
  })
  const result = await page.evaluate((noTitleBar) => {
    const view = document.querySelector('.view')
    const footer = Array.from(document.querySelectorAll('.title_bar')).find((el) => el.getClientRects().length > 0)
    const layoutEl = Array.from(document.querySelectorAll('.layout')).find((el) => el.getClientRects().length > 0)
    if (!view || (!footer && !noTitleBar) || !layoutEl) return { error: 'missing view, layout or footer' }
    const v = view.getBoundingClientRect()
    const bound = Math.min(footer ? footer.getBoundingClientRect().top : Infinity, v.bottom)
    const visible = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'
    const overflow = Array.from(layoutEl.querySelectorAll('span,img,div')).filter(visible).filter((e) => {
      const r = e.getBoundingClientRect()
      return r.height > 0 && (r.bottom > bound + 2 || r.right > v.right + 2 || r.left < v.left - 2)
    }).map((e) => ({ tag: e.tagName, cls: e.className, text: (e.innerText || e.getAttribute('src') || '').slice(0, 60), bottom: e.getBoundingClientRect().bottom, right: e.getBoundingClientRect().right, bound, viewRight: v.right }))
    const broken = Array.from(layoutEl.querySelectorAll('img')).filter(visible).filter((e) => e.complete && e.naturalWidth === 0).map((e) => e.src.slice(0, 80))
    const textOverflow = Array.from(layoutEl.querySelectorAll('span')).filter(visible).filter((e) => !e.querySelector('span') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'hidden' && !e.closest('[data-clamp]')).map((e) => ({ text: e.innerText.slice(0, 60), scroll: e.scrollWidth, client: e.clientWidth }))
    // v70: punctuation right after an atomic name span ("Tastaturkeule" then "." alone on the next line).
    const strandedPunctuation = []
    const walker = document.createTreeWalker(layoutEl, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const before = node.previousSibling
      if (!before || before.nodeType !== 1 || !visible(before) || !/^[.,:;!?)…’'"]/.test(node.textContent)) continue
      const range = document.createRange()
      range.setStart(node, 0)
      range.setEnd(node, 1)
      const mark = range.getBoundingClientRect()
      if (mark.height && mark.top + mark.height / 2 > before.getBoundingClientRect().bottom) strandedPunctuation.push(`${before.textContent.slice(-30)}|${node.textContent.slice(0, 10)}`)
    }
    // v70: the X's clamped name rows clamp the name, never the level, and a name that fits is never clamped.
    const nameLevel = Array.from(layoutEl.querySelectorAll('[data-name-level]')).filter(visible).flatMap((row) => {
      const [name, level] = row.children
      const problems = []
      if (!level || !/\d/.test(level.textContent) || level.getBoundingClientRect().right > v.right + 1) problems.push(`level hidden: ${row.textContent.slice(0, 40)}`)
      const original = name?.getAttribute('data-clamp-original')
      if (original && name.textContent !== original) {
        const clamped = name.textContent
        name.textContent = original
        if (name.scrollWidth <= name.clientWidth + 1) problems.push(`name clamped with room: ${original}`)
        name.textContent = clamped
      }
      return problems
    })
    const lists = Array.from(layoutEl.querySelectorAll('[data-story-list]')).filter(visible).map((e) => ({ fit: e.dataset.storyFit, count: Number(e.dataset.storyCount), candidates: e.querySelectorAll(':scope > .block').length }))
    const hearts = Array.from(layoutEl.querySelectorAll('[data-hearts]')).filter(visible).map((e) => ({ halves: Number(e.dataset.hearts), images: e.firstElementChild.querySelectorAll('img').length, width: e.getBoundingClientRect().width, wrappedRows: new Set(Array.from(e.firstElementChild.querySelectorAll('img')).map((i) => Math.round(i.getBoundingClientRect().top))).size, rows: ((boxes) => (Math.max(...boxes.map((b) => b.top)) >= Math.min(...boxes.map((b) => b.bottom)) ? 2 : 1))(Array.from(e.children).filter(visible).map((i) => i.getBoundingClientRect())) }))
    const ticks = Array.from(layoutEl.querySelectorAll('[data-xp-ticks]')).filter(visible).map((e) => ({ halves: Number(e.dataset.xpTicks), images: e.firstElementChild.querySelectorAll('img').length, rows: new Set(Array.from(e.children).map((i) => Math.round(i.getBoundingClientRect().top))).size, tickRows: new Set(Array.from(e.firstElementChild.querySelectorAll('img')).map((i) => Math.round(i.getBoundingClientRect().top))).size }))
    const counters = Array.from(layoutEl.querySelectorAll('[data-counters]')).filter(visible).map((e) => ({ items: e.children.length, rows: new Set(Array.from(e.children).map((i) => Math.round(i.getBoundingClientRect().top))).size, text: e.innerText.replace(/\s+/g, ' ').trim() }))
    const rankRows = Array.from(layoutEl.querySelectorAll('[data-rank-row]')).filter(visible).map((e) => ({ rank: e.dataset.rankRow, own: e.classList.contains('label--inverted'), text: e.innerText.replace(/\s+/g, ' ').trim(), color: getComputedStyle(e.querySelector('span')).color, bg: getComputedStyle(e).backgroundColor, height: e.getBoundingClientRect().height }))
    const scene = Array.from(layoutEl.querySelectorAll('img')).filter(visible).find((e) => e.naturalWidth > 200)
    const recaps = Array.from(layoutEl.querySelectorAll('[data-recap-items]')).filter(visible).map((e) => ({ lines: Number(e.dataset.recapItems), fit: e.dataset.recapFit, shown: Number(e.dataset.recapCount), items: e.querySelectorAll('[data-recap-item]').length, marks: Array.from(e.querySelectorAll('[data-recap-item]')).filter(visible).filter((i) => i.querySelector('img')).length, text: e.innerText.replace(/\s+/g, ' ').trim() }))
    const chips = Array.from(layoutEl.querySelectorAll('.label--outline')).filter(visible).length
    // The title bar sits outside the layout: its title, instance text and icon must stay inside the view (D115 found a
    // fly code running off a narrow portrait bar that the layout checks could not see).
    const titleOverflow = Array.from(footer ? footer.querySelectorAll('span,img') : []).filter(visible).filter((e) => {
      const r = e.getBoundingClientRect()
      // The framework ellipsizes `.instance` text, which hides a code's last digits, so any truncated instance fails.
      const truncated = e.tagName === 'SPAN' && e.scrollWidth > e.clientWidth + 2 && (e.classList.contains('instance') || getComputedStyle(e).textOverflow !== 'ellipsis')
      return r.width > 0 && (r.right > v.right + 2 || r.left < v.left - 2 || truncated)
    }).map((e) => ({ tag: e.tagName, text: (e.innerText || '').slice(0, 40), right: e.getBoundingClientRect().right, viewRight: v.right }))
    // Nothing above the recap ribbon may run into it: every visible text or image outside it ends above its top.
    const ribbon = Array.from(layoutEl.querySelectorAll('[data-recap-ribbon]')).find(visible)
    const ribbonTop = ribbon ? ribbon.getBoundingClientRect().top : null
    const underRibbon = ribbon ? Array.from(layoutEl.querySelectorAll('span,img')).filter(visible).filter((e) => !ribbon.contains(e) && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().bottom > ribbonTop + 1).map((e) => ({ tag: e.tagName, text: (e.innerText || '').slice(0, 40), bottom: e.getBoundingClientRect().bottom, ribbonTop })) : []
    // A story may overflow its allocated flex slot without crossing the footer: check the board separately.
    const boards = Array.from(layoutEl.querySelectorAll('[data-board-column], [data-rank-panel], [data-board-columns]')).filter(visible)
    const underBoard = Array.from(layoutEl.querySelectorAll('[data-story-list] span, [data-story-list] img')).filter(visible).filter((e) => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && boards.some((board) => {
        const b = board.getBoundingClientRect()
        return r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1
      })
    }).map((e) => ({ text: (e.innerText || '').slice(0, 60), bottom: e.getBoundingClientRect().bottom }))
    // No text may sit under a scannable code: a no-shrink row once ran an Idle Angler XP count under the X's QR.
    const codes = Array.from(layoutEl.querySelectorAll('[data-companion-qr] img, [data-home-qr] img')).filter(visible).map((e) => e.getBoundingClientRect())
    const underCode = Array.from(layoutEl.querySelectorAll('span')).filter(visible).filter((e) => !e.querySelector('span') && e.innerText.trim()).filter((e) => {
      const r = e.getBoundingClientRect()
      return codes.some((c) => r.left < c.right - 1 && r.right > c.left + 1 && r.top < c.bottom - 1 && r.bottom > c.top + 1)
    }).map((e) => ({ text: e.innerText.slice(0, 40), right: e.getBoundingClientRect().right }))
    const adaptiveStories = Array.from(layoutEl.querySelectorAll('[data-adaptive-story]')).filter(visible).map(el => ({ arrangement: el.dataset.storyArrangement, text: el.querySelector('[data-adaptive-text]').innerText, metadataRows: Array.from(el.querySelectorAll('[data-story-time]')).filter(visible).length }));
    // P48: whether an Idle Angler badge is on the screen, so a sweep can tell one that gave way.
    const badges = Array.from(layoutEl.querySelectorAll('[data-badge], [data-celebration-badge]')).filter(visible).length
    return { badges, adaptiveStories, bound, strandedPunctuation, nameLevel, overflow, broken, textOverflow, titleOverflow, underRibbon, underCode, underBoard, lists, recaps, hearts, ticks, counters, rankRows, chips, sceneTop: scene ? scene.getBoundingClientRect().top : null, storyTop: lists.length ? layoutEl.querySelector('[data-story-list]').getBoundingClientRect().top : null }
  }, noTitleBar)
  // Regression for the X side view: an inner ledger can outgrow its fixed flex slot during reflow.
  // Grow only the inner box, rerun the real fitter, then restore it before taking the normal screenshot.
  const slotStress = device === 'x' && layout === 'markup_half_vertical' ? await page.evaluate(() => {
    const visible = e => e.getClientRects().length > 0
    const ledger = Array.from(document.querySelectorAll('[data-ledger="x"]')).find(visible)
    const board = Array.from(document.querySelectorAll('[data-board-column="x"]')).find(visible)
    if (!ledger || !board) return null
    const style = ledger.getAttribute('style')
    try {
      ledger.style.height = '1000px'
      ledger.style.flexShrink = '0'
      window.dispatchEvent(new Event('trmnl:terminalize:stats'))
      const b = board.getBoundingClientRect()
      const overlap = Array.from(ledger.querySelectorAll('[data-story-list] span, [data-story-list] img')).filter(visible).filter(e => {
        const r = e.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && r.top < b.bottom - 1 && r.bottom > b.top + 1 && r.left < b.right - 1 && r.right > b.left + 1
      }).length
      return { overlap }
    } finally {
      if (style === null) ledger.removeAttribute('style'); else ledger.setAttribute('style', style)
      window.dispatchEvent(new Event('trmnl:terminalize:stats'))
    }
  }) : null
  const hasRegressionStory = state !== 'sideAchievementLog' || result.lists?.some(list => list.count > 0)
  const ok = hasRegressionStory && (!slotStress || slotStress.overlap === 0) && !result.error && result.overflow.length === 0 && result.titleOverflow.length === 0 && result.underRibbon.length === 0 && result.underCode.length === 0 && result.underBoard.length === 0 && result.broken.length === 0 && (result.strandedPunctuation ?? []).length === 0 && (result.nameLevel ?? []).length === 0 && result.textOverflow.length === 0 && result.lists.every((l) => l.fit === 'complete') && result.recaps.every((r) => r.fit === 'complete') && result.hearts.every((h) => h.images === 10 && h.wrappedRows === 1 && h.rows === 1) && result.ticks.every((t) => t.images === 10 && t.tickRows === 1)
  if (!ok) failures++
  results.push({ file, state, device, portrait, layout, ok, slotStress, ...result })
  // Default to the plugin view for regression evidence; --full-screen retains the display's outer padding for sharing.
  if (shotsDir) await page.locator(fullScreen ? '.screen' : '.view').first().screenshot({ path: join(shotsDir, file.replace('.html', '.png')) })
  process.stdout.write(`${ok ? 'ok  ' : 'FAIL'} ${file}\n`)
}
// Each worker has its own context and page and takes the next file from one queue; results are sorted afterwards.
const queue = files.sort()
let next = 0
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
  const context = await browser.newContext({ deviceScaleFactor: 1 })
  const page = await context.newPage()
  while (next < queue.length) await sweepOne(page, queue[next++])
  await context.close()
}))
results.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0))
await browser.close()
server.close()
writeFileSync(outJson, JSON.stringify({ total: results.length, failures, results }, null, 1))
console.log(`${results.length} previews, ${failures} failures → ${outJson}`)
