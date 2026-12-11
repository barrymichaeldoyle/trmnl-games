import { cloudflare } from '@cloudflare/vite-plugin'
import { sentryTanstackStart } from '@sentry/tanstackstart-react/vite'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { gzipSync } from 'node:zlib'
import { defineConfig, type Plugin } from 'vite'
import { localeCatalogs } from './vite.localeCatalogs'

/**
 * One id per build: the commit Workers Builds deploys, else the build time. The bundle carries it and `/build.json`
 * publishes it, so a tab left open across a deploy can tell its code is old (lib/deployWatch).
 */
const BUILD_ID = process.env.WORKERS_CI_COMMIT_SHA || `local-${Date.now()}`
const buildManifest = (): Plugin => ({
  name: 'build-manifest',
  generateBundle() {
    if (this.environment.name === 'client') this.emitFile({ type: 'asset', fileName: 'build.json', source: JSON.stringify({ id: BUILD_ID }) })
  },
})

/**
 * Source maps for Sentry (D113): only when the build has SENTRY_AUTH_TOKEN (Workers Builds). The maps are uploaded under
 * the same release the SDKs report (BUILD_ID) and deleted afterwards, so neither the Worker nor the site serves them.
 */
const sentrySourceMaps = (): Plugin[] => process.env.SENTRY_AUTH_TOKEN
  ? sentryTanstackStart({ org: 'barry-michael-doyle', project: 'trmnl-games', release: { name: BUILD_ID }, autoInstrumentMiddleware: false, telemetry: false })
  : []

/**
 * D169: Desk Crawler's content dictionaries load one locale at a time in the browser (lib/content, i18n/lazy), where
 * the package's own modules (the log presenter, the device payload) import the static index that holds all seven.
 * This swaps that index for the lazy registry wherever the web build resolves it, so no page carries the other six
 * languages.
 */
const lazyContentDictionaries = (): Plugin => ({
  name: 'lazy-content-dictionaries',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (importer === undefined) return null
    const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
    return resolved && /[\\/]packages[\\/]desk-crawler[\\/]src[\\/]i18n[\\/]index\.ts$/.test(resolved.id) ? resolved.id.replace(/index\.ts$/, 'lazy.ts') : null
  },
})

/**
 * Every page loads the client entry and the chunks it imports statically before anything renders, and anything a
 * route's `head`, `loader`, `validateSearch` or module scope imports lands there (D212). That has regressed silently
 * twice (the entry closure was ~350 KB gz when /whats-new's validateSearch pulled in the whole dev log, against ~226 KB after the fix), so the build
 * fails past this budget. Sentry's plugin, which runs only on Workers Builds, adds a debug-ID snippet with a random ID to every
 * chunk (about 10 KB gz over the entry's ~60 chunks); the budget leaves it out so a local build measures what the builder does (D268).
 */
const ENTRY_BUDGET_GZ = 260_000
const SENTRY_DEBUG_ID = /[(!]function\(\)\{try\{var e=[^;]{0,200}?globalThis[\s\S]{0,400}?sentry-dbid-[\w-]+[`"']\)\}catch(?:\(e\))?\{\}\}\)?\(\);?|\/\/# debugId=[\w-]+/g
const entryBudget = (): Plugin => ({
  name: 'entry-budget',
  generateBundle(_options, bundle) {
    if (this.environment.name !== 'client') return
    const chunks = new Map(Object.values(bundle).flatMap((output) => (output.type === 'chunk' ? [[output.fileName, output] as const] : [])))
    for (const entry of chunks.values()) {
      if (!entry.isEntry) continue
      const loaded = new Set<string>()
      const visit = (fileName: string) => {
        if (loaded.has(fileName)) return
        loaded.add(fileName)
        for (const imported of chunks.get(fileName)?.imports ?? []) visit(imported)
      }
      visit(entry.fileName)
      const size = [...loaded].reduce((total, fileName) => total + gzipSync((chunks.get(fileName)?.code ?? '').replace(SENTRY_DEBUG_ID, '')).length, 0)
      if (process.env.ENTRY_BUDGET_REPORT) console.log(`entry-budget: ${entry.fileName} and ${loaded.size - 1} static imports, ${Math.round(size / 1024)} KB gz`)
      if (size > ENTRY_BUDGET_GZ) {
        this.error(`${entry.fileName} and its static imports are ${Math.round(size / 1024)} KB gzipped, over the ${Math.round(ENTRY_BUDGET_GZ / 1024)} KB budget: a route's head, loader, validateSearch or module scope probably imports a page's copy or data (D212). Build with --sourcemap and run source-map-explorer on the chunks to find the module.`)
      }
    }
  },
})

export default defineConfig({
  resolve: { tsconfigPaths: true },
  define: { 'import.meta.env.VITE_BUILD_ID': JSON.stringify(BUILD_ID) },
  plugins: [lazyContentDictionaries(), localeCatalogs(), cloudflare({ viteEnvironment: { name: 'ssr' }, types: { generate: false } }), tailwindcss(), tanstackStart(), viteReact(), buildManifest(), entryBudget(), ...sentrySourceMaps()],
})
