import { DEFAULT_LOCALE, INTL_TAG, isLocale, type Locale } from '@trmnl-games/platform'
import { createContext, useContext, type ReactNode } from 'react'

/**
 * D169: the companion's languages. Each page keeps its copy in a catalog beside it (`src/i18n/`), with English as the
 * source and every other locale typed against it, so a missing translation fails the typecheck rather than showing
 * English. The locale comes from the `tg_locale` cookie, else the browser's Accept-Language (`resolveLocale`), and the
 * server renders `<html lang translate="no">` with it, which the browser then reads back on client navigation.
 * `translate="no"` keeps Chrome from rewriting the text and crashing the next React commit (D173).
 */
export const LOCALE_COOKIE = 'tg_locale'
const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export const useLocale = (): Locale => useContext(LocaleContext)

/** A page's copy in every locale; each translation must match English's shape, function signatures included. */
export type Catalog<T> = Readonly<Record<Locale, T>>
export const defineMessages = <T,>(catalog: { en: T } & { [L in Exclude<Locale, 'en'>]: NoInfer<T> }): Catalog<T> => catalog

/**
 * A locale's copy from a catalog. D264: in the browser most catalogs hold only the language `<html lang>` named when
 * the page loaded; should the two ever disagree, the page shows the language it has rather than failing.
 */
const copyIn = <T,>(catalog: Catalog<T>, locale: Locale): T => catalog[locale] ?? catalog.en ?? (Object.values(catalog)[0] as T)

/** The current locale's copy from a catalog. */
export const useT = <T,>(catalog: Catalog<T>): T => copyIn(catalog, useContext(LocaleContext))

/** Outside React (route heads, analytics labels): the copy for a known locale. */
export const messagesFor = <T,>(catalog: Catalog<T>, locale: Locale): T => copyIn(catalog, locale)

/** The locale the browser's page was rendered in, for code that runs outside React on the client. */
export function documentLocale(): Locale {
  if (typeof document === 'undefined') return DEFAULT_LOCALE
  const lang = document.documentElement.lang
  return isLocale(lang) ? lang : DEFAULT_LOCALE
}

/** Remember a choice in this browser; `null` forgets it so the browser's language applies again. */
export function writeLocaleCookie(locale: Locale | null) {
  document.cookie = locale === null
    ? `${LOCALE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
    : `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
}

export function readLocaleCookie(): Locale | null {
  if (typeof document === 'undefined') return null
  const value = document.cookie.split('; ').find((part) => part.startsWith(`${LOCALE_COOKIE}=`))?.slice(LOCALE_COOKIE.length + 1)
  return isLocale(value) ? value : null
}

/** A date in the reader's language ("16 October", "16 octobre", "16. Oktober"). */
export const formatDate = (locale: Locale, at: number | Date, options: Intl.DateTimeFormatOptions) => new Date(at).toLocaleDateString(INTL_TAG[locale], options)



/** A whole number in the reader's language ("12,345", "12 345", "12.345"). */
export const formatNumber = (locale: Locale, value: number) => value.toLocaleString(INTL_TAG[locale], { maximumFractionDigits: 0 })

/** A clock time in the reader's language, in their browser's zone. */
export const formatTime = (locale: Locale, at: number | Date) => new Date(at).toLocaleTimeString(INTL_TAG[locale], { hour: '2-digit', minute: '2-digit' })

/** D193: a Polish count's noun: 1 przedmiot, 2 to 4 (not 12 to 14) przedmioty, otherwise przedmiotów. */
export const plForm = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many)

/** A count's noun from a catalog's forms: [one, other], or Polish [one, few, many]. */
export const countForm = (forms: readonly string[], n: number): string => (forms.length === 3 ? plForm(n, forms[0]!, forms[1]!, forms[2]!) : forms[n === 1 ? 0 : 1]!)
