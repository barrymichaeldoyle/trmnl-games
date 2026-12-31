import { internal } from '../_generated/api'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'
import type { SimulationResult } from '@trmnl-games/desk-crawler/sim/core/types'
import type { Locale } from '@trmnl-games/platform'
import { contentTranslator } from '@trmnl-games/desk-crawler/i18n'

/**
 * P33 hero alerts (alerts.md): an alert goes out only when the hero has stopped or is about to lose something the
 * player can act on. The tick writes one outbox row per qualifying event; the sender rechecks, applies quiet hours
 * and caps, and pushes.
 */
export const ALERTS = {
  /** A player already fixing the bag in the companion gets no alert. */
  asleepDelayMs: 30 * 60_000,
  dailyCap: 2,
  merchantDailyCap: 1,
  batch: 50,
  /** One send and two retries. */
  maxAttempts: 3,
  retryMs: 5 * 60_000,
  retentionMs: 7 * 24 * 60 * 60_000,
  maxSubscriptions: 5,
  quietStart: 21,
  quietEnd: 8,
} as const

export type AlertKind = Doc<'alertOutbox'>['kind']
export type AlertPreferences = NonNullable<Doc<'users'>['alerts']>

/** Every kind's on/off switch on the owner's preferences, across the games. */
export const SWITCHES = ['asleep', 'merchant', 'coolerFull', 'baitOut'] as const
export type AlertSwitch = (typeof SWITCHES)[number]
/** The preference switch for each kind. */
export const PREF_FOR: Readonly<Record<AlertKind, AlertSwitch>> = {
  asleep: 'asleep',
  merchant: 'merchant',
  cooler_full: 'coolerFull',
  bait_out: 'baitOut',
}
export const kindOn = (prefs: AlertPreferences | undefined, kind: AlertKind) => prefs?.[PREF_FOR[kind]] === true
/** Desk Crawler's kinds and Idle Angler's (D115). */
export const DESK_CRAWLER_KINDS: readonly AlertKind[] = ['asleep', 'merchant']
export const IDLE_ANGLER_KINDS: readonly AlertKind[] = ['cooler_full', 'bait_out']

const STEP_MS = 15 * 60_000

function parts(at: number, timeZone: string): { day: string; hour: number } {
  try {
    const fields = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at))
    const get = (type: string) => fields.find((field) => field.type === type)?.value ?? '00'
    return { day: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) % 24 }
  } catch {
    return timeZone === 'UTC' ? { day: new Date(at).toISOString().slice(0, 10), hour: new Date(at).getUTCHours() } : parts(at, 'UTC')
  }
}

/** The owner's local date (YYYY-MM-DD) at `at`, for the daily caps. */
export const localDay = (at: number, timeZone: string) => parts(at, timeZone).day

/** Quiet hours run from `start` up to `end` and may wrap midnight (21 to 8 by default). */
export function inQuietHours(at: number, timeZone: string, prefs: Pick<AlertPreferences, 'quietStart' | 'quietEnd'>): boolean {
  const { hour } = parts(at, timeZone)
  const { quietStart: start, quietEnd: end } = prefs
  return start < end ? hour >= start && hour < end : hour >= start || hour < end
}

/**
 * When the quiet window that contains `at` ends. Every timezone offset is a multiple of 15 minutes, so stepping by
 * quarter-hours lands on the local hour boundary exactly, DST included.
 */
export function quietEndsAt(at: number, timeZone: string, prefs: Pick<AlertPreferences, 'quietStart' | 'quietEnd'>): number {
  let t = Math.ceil(at / STEP_MS) * STEP_MS
  for (let i = 0; i < 26 * 4 && inQuietHours(t, timeZone, prefs); i += 1) t += STEP_MS
  return t
}

/** The next bag or pouch on a merchant visit this tick opened, if the hero's gold after the tick covers it. */
export function merchantDeal(result: SimulationResult): { id: 'bag' | 'pouch'; name: string } | undefined {
  const outcome = result.event?.detail.outcome
  if (outcome?.variant !== 'merchant') return undefined
  const gold = result.nextHero.gold
  for (const id of ['bag', 'pouch'] as const) {
    const offer = outcome.offers.find((candidate) => candidate.id === id)
    if (offer !== undefined && offer.price <= gold) return { id, name: offer.name }
  }
  return undefined
}

/**
 * Tick hook: insert an outbox row for each qualifying transition the owner turned on. Reads nothing unless the owner
 * has alerts and the tick produced an event worth one, so ordinary ticks cost no extra read.
 */
export async function queueAlerts(ctx: MutationCtx, args: { owner: Doc<'users'>; hero: Doc<'heroes'>; result: SimulationResult; tick: number; now: number }): Promise<void> {
  const { owner, hero, result, tick, now } = args
  const prefs = owner.alerts
  if (prefs === undefined) return
  const rows: Array<Pick<Doc<'alertOutbox'>, 'kind' | 'notBefore'> & { offerId?: 'bag' | 'pouch'; offerName?: string }> = []
  // D189: the `asleep` switch is the full-bag alert. It fires when the hero falls asleep on a full bag (older catalogs)
  // or the bag starts holding a find, which under v26 no longer stops the hero.
  const filled = (hero.status !== 'sleeping' && result.nextHero.status === 'sleeping') || (hero.heldItemId === undefined && (result.metrics?.heldFinds ?? 0) > 0)
  if (prefs.asleep && filled) rows.push({ kind: 'asleep', notBefore: now + ALERTS.asleepDelayMs })
  if (prefs.merchant) {
    const deal = merchantDeal(result)
    if (deal !== undefined) rows.push({ kind: 'merchant', notBefore: now, offerId: deal.id, offerName: deal.name })
  }
  for (const row of rows) {
    const key = `${hero._id}:${row.kind}:${tick}`
    // The key is the row's identity, so a retried tick inserts nothing more.
    if (await ctx.db.query('alertOutbox').withIndex('by_key', (q) => q.eq('key', key)).first()) continue
    await ctx.db.insert('alertOutbox', { userId: owner._id, heroId: hero._id, key, eventTick: tick, state: 'pending', attempts: 0, createdAt: now, updatedAt: now, ...row })
    await ensureSender(ctx, row.notBefore)
  }
}

/**
 * Make sure one sender run is scheduled no later than `at`. An idle outbox has no run at all; the tick that inserts
 * a row, or a sender run that leaves rows pending, schedules the next.
 */
export async function ensureSender(ctx: MutationCtx, at: number): Promise<void> {
  const now = Date.now()
  const runAt = Math.max(at, now)
  const sender = await ctx.db.query('alertSender').withIndex('by_key', (q) => q.eq('key', 'sender')).unique()
  if (sender?.scheduledId !== undefined) {
    const job = await ctx.db.system.get(sender.scheduledId)
    if (job?.state.kind === 'pending') {
      if ((sender.runAt ?? now) <= runAt) return
      await ctx.scheduler.cancel(sender.scheduledId)
    }
  }
  const scheduledId = await ctx.scheduler.runAt(runAt, internal.alertsPush.deliver, {})
  if (sender) await ctx.db.patch(sender._id, { scheduledId, runAt })
  else await ctx.db.insert('alertSender', { key: 'sender', scheduledId, runAt })
}

/**
 * Idle Angler tick hook (D115): a cooler that filled on this cast (held 30 minutes, like a nap) and a bait that ran out.
 * Reads nothing unless the owner turned the kind on.
 */
export async function queueIdleAnglerAlerts(ctx: MutationCtx, args: { owner: Doc<'users'>; anglerId: Doc<'anglers'>['_id']; filledCooler: boolean; ranOut: boolean; tick: number; now: number }): Promise<void> {
  const { owner, anglerId, tick, now } = args
  const prefs = owner.alerts
  if (prefs === undefined) return
  const rows: Array<{ kind: AlertKind; notBefore: number }> = []
  if (args.filledCooler && prefs.coolerFull) rows.push({ kind: 'cooler_full', notBefore: now + ALERTS.asleepDelayMs })
  if (args.ranOut && prefs.baitOut) rows.push({ kind: 'bait_out', notBefore: now })
  for (const row of rows) {
    const key = `${anglerId}:${row.kind}:${tick}`
    if (await ctx.db.query('alertOutbox').withIndex('by_key', (q) => q.eq('key', key)).first()) continue
    await ctx.db.insert('alertOutbox', { userId: owner._id, anglerId, key, eventTick: tick, state: 'pending', attempts: 0, createdAt: now, updatedAt: now, ...row })
    await ensureSender(ctx, row.notBefore)
  }
}

/** One sentence in the game's voice, with nothing private on a lock screen, and the page it opens. */
export function alertMessage(row: Pick<Doc<'alertOutbox'>, 'kind' | 'offerName'>, heroName: string, locale: Locale = 'en'): { title: string; body: string; url: string } {
  if (row.kind === 'cooler_full') return { ...ANGLER_ALERTS[locale].coolerFull, url: '/app/idle-angler/cooler?alert=cooler_full' }
  if (row.kind === 'bait_out') return { ...ANGLER_ALERTS[locale].baitOut, url: '/app/idle-angler/shop?alert=bait_out' }
  if (row.kind === 'asleep') return { ...DESK_ALERTS[locale].asleep(heroName), url: '/app/desk-crawler/inventory?alert=asleep' }
  return { ...DESK_ALERTS[locale].merchant(heroName, row.offerName ?? null), url: '/app/desk-crawler/inventory?alert=merchant#merchant' }
}

/** D200: Idle Angler's two alerts in the owner's language. */
const ANGLER_ALERTS: Readonly<Record<Locale, { coolerFull: { title: string; body: string }; baitOut: { title: string; body: string } }>> = {
  en: { coolerFull: { title: 'Your cooler is full', body: 'New catches are being released. Sell some fish to make room.' }, baitOut: { title: 'Out of bait', body: 'Your angler is fishing a bare hook. Restock in the tackle shop.' } },
  fr: { coolerFull: { title: 'Votre glacière est pleine', body: 'Les nouvelles prises retournent à l’eau. Vendez des poissons pour faire de la place.' }, baitOut: { title: 'Plus d’appât', body: 'Votre pêcheur pêche à l’hameçon nu. Réapprovisionnez-vous au magasin.' } },
  de: { coolerFull: { title: 'Deine Kühlbox ist voll', body: 'Neue Fänge werden freigelassen. Verkaufe ein paar Fische, um Platz zu schaffen.' }, baitOut: { title: 'Kein Köder mehr', body: 'Dein Angler fischt mit blankem Haken. Kauf im Angelladen nach.' } },
  es: { coolerFull: { title: 'Tu nevera está llena', body: 'Las nuevas capturas vuelven al agua. Vende algunos peces para hacer sitio.' }, baitOut: { title: 'Sin cebo', body: 'Tu pescador pesca con el anzuelo vacío. Repón en la tienda.' } },
  it: { coolerFull: { title: 'Il tuo frigo è pieno', body: 'Le nuove catture tornano in acqua. Vendi qualche pesce per fare spazio.' }, baitOut: { title: 'Esca finita', body: 'Il tuo pescatore pesca con l’amo nudo. Fai scorta nel negozio.' } },
  pt: { coolerFull: { title: 'Seu cooler está cheio', body: 'As novas capturas estão voltando para a água. Venda alguns peixes para abrir espaço.' }, baitOut: { title: 'Sem isca', body: 'Seu pescador está pescando com o anzol vazio. Reabasteça na loja.' } },
  pl: { coolerFull: { title: 'Lodówka jest pełna', body: 'Nowe ryby wracają do wody. Sprzedaj kilka, żeby zrobić miejsce.' }, baitOut: { title: 'Koniec przynęty', body: 'Twój wędkarz łowi na goły haczyk. Uzupełnij zapasy w sklepie.' } },
  nl: { coolerFull: { title: 'Je koelbox is vol', body: 'Nieuwe vangsten worden teruggezet. Verkoop wat vis om ruimte te maken.' }, baitOut: { title: 'Geen aas meer', body: 'Je visser vist met een kale haak. Vul je voorraad aan in de winkel.' } },
}

const fr = contentTranslator('fr')
const de = contentTranslator('de')
const es = contentTranslator('es')
const it = contentTranslator('it')
const pt = contentTranslator('pt')
const pl = contentTranslator('pl')
const nl = contentTranslator('nl')

/** D169, D193: Desk Crawler's two alerts in the owner's language (lib/trmnlUser.ts `deviceLocale`). */
const DESK_ALERTS: Readonly<Record<Locale, { asleep: (hero: string) => { title: string; body: string }; merchant: (hero: string, offer: string | null) => { title: string; body: string } }>> = {
  en: {
    asleep: (hero) => ({ title: `${hero}'s bag is full`, body: `${hero} is holding a new find for you. Make room in the bag so the next ones are not left behind.` }),
    merchant: (hero, offer) => ({ title: 'A merchant is visiting', body: `A merchant is offering ${hero} a ${offer ?? 'bigger bag'} at a discount, and they have the gold. The merchant stays a few hours.` }),
  },
  fr: {
    asleep: (hero) => ({ title: `Le sac de ${hero} est plein`, body: `${hero} vous garde une nouvelle trouvaille. Faites de la place dans le sac pour ne pas laisser les suivantes derrière.` }),
    merchant: (hero, offer) => ({ title: 'Un marchand est de passage', body: `Un marchand propose ${offer === null ? 'un sac plus grand' : fr.nameWith(offer, 'un')} à prix réduit à ${hero}, qui a l’or nécessaire. Le marchand reste quelques heures.` }),
  },
  de: {
    asleep: (hero) => ({ title: `Die Tasche von ${hero} ist voll`, body: `${hero} hebt einen neuen Fund für dich auf. Schaff Platz in der Tasche, damit die nächsten nicht liegen bleiben.` }),
    merchant: (hero, offer) => ({ title: 'Ein Händler ist da', body: `Ein Händler bietet ${hero} ${offer === null ? 'eine größere Tasche' : de.nameWith(offer, 'einen')} günstiger an, und das Gold reicht. Der Händler bleibt ein paar Stunden.` }),
  },
  es: {
    asleep: (hero) => ({ title: `La bolsa de ${hero} está llena`, body: `${hero} te guarda un nuevo hallazgo. Haz sitio en la bolsa para que los siguientes no se queden atrás.` }),
    merchant: (hero, offer) => ({ title: 'Hay un mercader de paso', body: `Un mercader le ofrece a ${hero} ${offer === null ? 'una bolsa más grande' : es.nameWith(offer, 'un')} con descuento, y le llega el oro. El mercader se queda unas horas.` }),
  },
  it: {
    asleep: (hero) => ({ title: `La borsa di ${hero} è piena`, body: `${hero} ti tiene da parte un nuovo ritrovamento. Fai spazio nella borsa perché i prossimi non restino indietro.` }),
    merchant: (hero, offer) => ({ title: 'C’è un mercante di passaggio', body: `Un mercante offre a ${hero} ${offer === null ? 'una borsa più grande' : it.nameWith(offer, 'un')} a prezzo scontato, e l’oro basta. Il mercante resta qualche ora.` }),
  },
  pt: {
    asleep: (hero) => ({ title: `A bolsa de ${hero} está cheia`, body: `${hero} está guardando um achado novo para você. Abra espaço na bolsa para os próximos não ficarem para trás.` }),
    merchant: (hero, offer) => ({ title: 'Um mercador está de passagem', body: `Um mercador está oferecendo ${offer === null ? 'uma bolsa maior' : pt.nameWith(offer, 'um')} com desconto para ${hero}, e o ouro dá. O mercador fica algumas horas.` }),
  },
  pl: {
    asleep: (hero) => ({ title: `Torba bohatera ${hero} jest pełna`, body: `${hero} odkłada dla ciebie nowe znalezisko. Zrób miejsce w torbie, żeby kolejne nie zostały na miejscu.` }),
    merchant: (hero, offer) => ({ title: 'Wędrowny kupiec jest w pobliżu', body: `Kupiec ma przecenę dla bohatera ${hero}: ${offer === null ? 'większa torba' : pl.name(offer)}. Złota wystarczy. Kupiec zostaje na kilka godzin.` }),
  },
  nl: {
    asleep: (hero) => ({ title: `De tas van ${hero} is vol`, body: `${hero} bewaart een nieuwe vondst voor je. Maak ruimte in de tas, zodat de volgende niet blijven liggen.` }),
    merchant: (hero, offer) => ({ title: 'Er is een koopman op bezoek', body: `Een koopman biedt ${hero} ${offer === null ? 'een grotere tas' : nl.nameWith(offer, 'een')} met korting aan, en het goud is er. De koopman blijft een paar uur.` }),
  },
}
