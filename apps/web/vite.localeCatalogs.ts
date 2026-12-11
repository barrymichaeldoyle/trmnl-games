import { readFile } from 'node:fs/promises'
import { transformWithOxc, type Plugin } from 'vite'

/**
 * D264: a page's copy catalog (`src/i18n/*.ts`, `defineMessages({ en, fr, de, … })`) holds all eight languages, and a
 * reader only ever sees one (changing language reloads the page). In the client build each catalog becomes a small
 * stub that loads one language's copy of it, picked from `<html lang>`, with a top-level await, so a page carries one
 * language of each catalog rather than eight. Each language's copy is the catalog module itself with the other
 * languages dropped from its `defineMessages` calls, so module-level helpers and exports behave as before.
 *
 * The server, dev and the tests read the catalogs unchanged. Catalogs that ship in every page's main script stay whole
 * (MAIN_SCRIPT): a top-level await there would hold up every page's start for one more round trip.
 */
const CATALOGS = /[\\/]apps[\\/]web[\\/]src[\\/]i18n[\\/]([A-Za-z]+)\.ts$/
const MAIN_SCRIPT = new Set(['heads', 'shell', 'common', 'root', 'launchList', 'library'])
const QUERY = '?catalog-locale='
/** The lazy content registry and its seven dictionaries, by module (`lazy` for the registry). */
const CONTENT = /[\\/]packages[\\/]desk-crawler[\\/]src[\\/]i18n[\\/](lazy|fr|de|es|it|pt|pl|nl)\.ts$/

type Node = { type: string; start: number; end: number; [key: string]: unknown }

const walk = (node: unknown, visit: (node: Node) => void) => {
  if (Array.isArray(node)) for (const child of node) walk(child, visit)
  else if (node && typeof node === 'object' && typeof (node as Node).type === 'string') {
    visit(node as Node)
    for (const value of Object.values(node)) if (value && typeof value === 'object') walk(value, visit)
  }
}

/** The object literal of every `defineMessages({ … })` call in a module. */
const catalogObjects = (program: unknown): Node[] => {
  const found: Node[] = []
  walk(program, (node) => {
    const callee = node.callee as Node | undefined
    const [arg] = (node.arguments as Node[] | undefined) ?? []
    if (node.type === 'CallExpression' && callee?.type === 'Identifier' && callee.name === 'defineMessages' && arg?.type === 'ObjectExpression') found.push(arg)
  })
  return found
}

const keyName = (property: Node): string | null => {
  const key = property.key as Node | undefined
  if (property.type !== 'Property' || property.computed || !key) return null
  return key.type === 'Identifier' ? (key.name as string) : key.type === 'Literal' ? String(key.value) : null
}

/** D266: the server's map from each client chunk to the one-language catalog chunks it can load, per language. */
const PRELOADS_ID = 'virtual:catalog-preloads'
const RESOLVED_PRELOADS_ID = `\0${PRELOADS_ID}`

export const localeCatalogs = (): Plugin => {
  // Filled by the client build, which TanStack Start runs before the server build that reads it.
  let preloads: Record<string, Record<string, string[]>> | null = null
  // Desk Crawler's game-content dictionaries (D215), loaded through i18n/lazy before a companion page hydrates.
  let contentPreloads: Record<string, string[]> = {}
  let building = false
  return {
    name: 'locale-catalogs',
    enforce: 'pre',
    configResolved(config) {
      building = config.command === 'build'
    },
    resolveId(source) {
      return source === PRELOADS_ID ? RESOLVED_PRELOADS_ID : null
    },
    generateBundle(_options, bundle) {
      if (!building || this.environment.name !== 'client') return
      const localeOf = new Map<string, string>()
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue
        const locale = output.moduleIds.map((moduleId) => moduleId.split(QUERY)[1]).find((value) => value !== undefined)
        if (locale) localeOf.set(output.fileName, locale)
      }
      preloads = {}
    contentPreloads = {}
    for (const output of Object.values(bundle)) {
      if (output.type !== 'chunk') continue
      for (const moduleId of output.moduleIds) {
        const content = CONTENT.exec(moduleId)?.[1]
        if (content) (contentPreloads[content] ??= []).push(`/${output.fileName}`)
      }
    }
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue
        for (const imported of output.dynamicImports) {
          const locale = localeOf.get(imported)
          if (!locale) continue
          const byLocale = (preloads[`/${output.fileName}`] ??= {})
          ;(byLocale[locale] ??= []).push(`/${imported}`)
        }
      }
    },
    async load(id) {
      if (id === RESOLVED_PRELOADS_ID) {
        if (building && this.environment.name !== 'client' && preloads === null) this.error('locale-catalogs: the server build ran before the client build, so it has no catalog preloads')
        const client = this.environment.name === 'client'
      return `export const CATALOG_PRELOADS = ${client ? '{}' : JSON.stringify(preloads ?? {})}\nexport const CONTENT_PRELOADS = ${client ? '{}' : JSON.stringify(contentPreloads)}`
      }
      if (!building || this.environment.name !== 'client') return null
      const [file, query] = id.split('?') as [string, string | undefined]
      const name = CATALOGS.exec(file)?.[1]
      if (!name || MAIN_SCRIPT.has(name) || (query !== undefined && !query.startsWith(QUERY.slice(1)))) return null
      const source = await readFile(file, 'utf8')
      if (!source.includes('defineMessages')) return null
      const { code } = await transformWithOxc(source, file, { lang: 'ts' })
      const program = this.parse(code) as unknown as { body: Node[] }
      const objects = catalogObjects(program)
      if (objects.length === 0) return null

      if (query === undefined) {
        // The stub: the module's exports, read from the reader's language's copy of it.
        const exports = program.body.flatMap((statement) => {
          if (statement.type !== 'ExportNamedDeclaration') return []
          const declaration = statement.declaration as Node | null
          if (declaration?.type === 'VariableDeclaration') return (declaration.declarations as Node[]).map((d) => (d.id as Node).name as string)
          if (declaration?.type === 'FunctionDeclaration') return [(declaration.id as Node).name as string]
          if (declaration) this.error(`locale-catalogs: ${name}.ts exports a ${declaration.type}, which the stub cannot re-export`)
          return ((statement.specifiers as Node[] | undefined) ?? []).map((s) => ((s.exported as Node).name as string))
        })
        if (program.body.some((statement) => statement.type === 'ExportDefaultDeclaration' || statement.type === 'ExportAllDeclaration')) this.error(`locale-catalogs: ${name}.ts has a default or star export`)
        const locales = (objects[0]!.properties as Node[]).map(keyName).filter((key): key is string => key !== null)
        if (!locales.includes('en')) this.error(`locale-catalogs: ${name}.ts has no English copy`)
        const loaders = locales.map((locale) => `${JSON.stringify(locale)}: () => import(${JSON.stringify(`${file}${QUERY}${locale}`)})`).join(',\n  ')
        const lang = 'typeof document === "undefined" ? "en" : document.documentElement.lang'
        return [
          `const loaders = {\n  ${loaders}\n}`,
          `const copy = await (loaders[${lang}] ?? loaders.en)()`,
          ...exports.map((exported) => `export const ${exported} = copy.${exported}`),
        ].join('\n')
      }

      // One language's copy: the module with every other language's entry dropped from its catalogs.
      const keep = query.slice(QUERY.length - 1)
      const cuts = objects.flatMap((object) => {
        const properties = object.properties as Node[]
        return properties.flatMap((property, index) => {
          const key = keyName(property)
          if (key === null) this.error(`locale-catalogs: ${name}.ts has a catalog entry that is not a plain language key`)
          if (key === keep) return []
          const next = properties[index + 1]
          return [[property.start, next ? next.start : property.end] as const]
        })
      })
      let pruned = code
      for (const [start, end] of cuts.sort((a, b) => b[0] - a[0])) pruned = pruned.slice(0, start) + pruned.slice(end)
      return { code: pruned, map: null }
    },
  }
}
