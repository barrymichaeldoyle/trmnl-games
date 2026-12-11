// D266: written by vite.localeCatalogs.ts from the client build; empty in the browser and in dev.
declare module 'virtual:catalog-preloads' {
  /** Client chunk path ("/assets/x.js") to the one-language catalog chunks it can load, by language. */
  /** Desk Crawler's lazy content registry (`lazy`) and each language's dictionary chunk (D215). */
  export const CONTENT_PRELOADS: Readonly<Partial<Record<string, readonly string[]>>>
  export const CATALOG_PRELOADS: Readonly<Record<string, Readonly<Partial<Record<string, readonly string[]>>>>>
}
