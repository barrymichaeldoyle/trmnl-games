import { convexQuery } from '@convex-dev/react-query'
import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { api } from '@trmnl-games/backend/api'
import { useIntent } from '../../../lib/intent'
import { useGlide } from '../../../lib/glide'
import { preload } from '../../../lib/preload'
import { catchesToSell } from '../../../lib/coolerSelection'
import { readyOrders, useAngler, type Dock } from '../../../lib/idleAngler'
import { Button, Card, Meter, NoticeBar, useNotice } from '../../../lib/ui'
import { dockScene, FishIcon, Mark, Scene } from './-art'
import { FishName, FishText, FromWater, WaterName } from './-fish'
import { Coins } from './-coins'
import { GoalCard } from './-goalCard'
import { OpenCard } from './-openCard'
import { NewBadgesCard } from './-newBadges'
import { OpenResultCard } from './-openResult'
import { Rows } from './-rows'
import { WaterCompany, WaterCount } from './-company'
import { FlyCallout } from './-flyBox'
import { WhatsNewCard } from '../../../lib/whatsNewCard'
import { LocalTime } from '../../../lib/localTime'
import { formatDate, formatTime, useLocale, useT } from '../../../lib/i18n'
import { iaDock } from '../../../i18n/iaDock'
import { iaLog } from '../../../i18n/iaLog'
import { Glyph } from '../../../lib/glyphs'
import { seo } from '../../../lib/seo'

/**
 * The dock: the angler's scene, progress, the bait in use, the waters and the latest stories. The fly box lives in
 * the logbook; its code callout stays on the first page, after operational status and the scene.
 */
export const Route = createFileRoute('/app/idle-angler/')({
  head: () => seo({ title: 'Dock · Idle Angler', index: false }),
  loader: ({ context }) => preload(context, convexQuery(api.idleAngler.anglers.dock, {}), convexQuery(api.idleAngler.payload.preview, {}), convexQuery(api.idleAngler.flies.mine, {})),
  component: DockPage,
})


function DockPage() {
  const { data } = useQuery(convexQuery(api.idleAngler.anglers.dock, {}))
  const { data: preview } = useQuery(convexQuery(api.idleAngler.payload.preview, {}))
  const { notice, notify, dismiss } = useNotice()
  const glide = useGlide<HTMLElement>()
  const travel = useIntent(api.idleAngler.anglers.travelTo, { onFeedback: notify })
  const chooseBait = useIntent(api.idleAngler.anglers.chooseBait, { onFeedback: notify })
  const t = useT(iaDock)
  const logWords = useT(iaLog)
  const words = useAngler()
  const locale = useLocale()
  const time = (at: number) => <LocalTime at={at} format={(date) => formatTime(locale, date)} />
  const dock = data as Dock | undefined
  const angler = dock?.angler
  if (!dock || !angler) return null
  const here = dock.waters?.find((w) => w.id === angler.waterId)
  const destination = angler.travelTo ? dock.waters?.find((w) => w.id === angler.travelTo) : null
  // The scene the device shows, painted here in colour; without a device image yet, the dock's own water, weather and status draw the same scene.
  const scene = dockScene(preview, dock)
  // While travelling, bait choices are for the water the angler is heading to: the next cast is there.
  const baitWater = destination ?? here
  // Bait this water uses that the angler holds, plus the one in use even when it ran out.
  const usable = angler.bait.filter((b) => (baitWater?.baits ?? []).includes(b.class) && (b.units > 0 || b.class === angler.baitOnHook))
  const held = (water: { baits: readonly string[] }) => angler.bait.filter((b) => water.baits.includes(b.class) && b.units > 0)
  // The bait the move switches to (idleAngler baitForTravel): the chosen one if it works there, else the fullest held one.
  const travelBait = (water: { baits: readonly string[] }) => {
    const current = held(water).find((b) => b.class === angler.baitOnHook)
    return current ?? [...held(water)].sort((a, b) => b.units - a.units || water.baits.indexOf(a.class) - water.baits.indexOf(b.class))[0]
  }
  const coolerFull = angler.cooler.used >= angler.cooler.capacity
  const catches = dock.catches ?? []
  // The bait that actually fishes here (as the simulator's activeBait): chosen, used at this water and not used up.
  const fishing = angler.bait.find((b) => b.class === angler.baitOnHook && (baitWater?.baits ?? []).includes(b.class) && b.units > 0)
  // Travelling spends the next cast on the move, so the first cast at the new water is the one after.
  const firstCastThere = dock.nextTickAt ? time(dock.nextTickAt + 15 * 60_000) : null
  const recap = dock.recap
  const nextRod = dock.shop?.rod ?? null
  // The recap spans twelve hours, so some fish may have broken free on a rod since replaced, and the rod held now lands
  // those. Only the ones still too heavy for it count towards the next rod's nudge.
  const tooHeavy = (recap?.awayGrams ?? []).filter((g) => g > angler.rod.limitGrams)
  // Fish that broke free and the next rod would have held: the clearest reason to upgrade.
  const rodWouldLand = nextRod ? tooHeavy.filter((g) => g <= nextRod.limitGrams).length : 0
  const full = dock.full ?? null
  // D285: a new angler's first day of casts also says how often the next one comes.
  const firstDay = (angler.counters.casts ?? 0) < 96
  // The sale the cooler opens on, so the link never promises coins for a held fish or one kept for the wall.
  const toSell = catchesToSell(catches, full?.catchActions)
  // D167: what the fishmonger pays now, counting each fish once when two orders could take the same one.
  const taken = new Set<string>()
  const fishmongerPays = readyOrders(dock).reduce((sum, r) => {
    if (r.going.some((c) => taken.has(c.id))) return sum
    r.going.forEach((c) => taken.add(c.id))
    return sum + r.reward
  }, 0)
  // D157 for Idle Angler (D162): open waters, then only the next locked one; the rest stay out of sight until it opens.
  const firstLocked = dock.waters?.find((w) => !w.open && !w.closed && !w.charter)
  const shownWaters = full ? (dock.waters ?? []).filter((w) => w.open || w.closed || (w.charter && full.charter && w.opensAfter && w.opensAfter.logged >= w.opensAfter.species) || w === firstLocked) : (dock.waters ?? [])

  return (
    <>
      <section ref={glide} aria-labelledby="dock-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 id="dock-title" className="font-display text-3xl font-bold">{angler.alias}</h1>
          <span className="inline-flex flex-wrap items-center gap-x-2 text-sm text-muted"><strong className="text-ink">{words.title(angler.title)}</strong> · <Coins n={angler.gold} className="text-gold-ink" /></span>
        </div>
        {/* Status, conditions and timing on their own lines: run together, a phone wrapped them mid-phrase. */}
        <div className="flex flex-col gap-1">
          <p className="text-lg font-semibold">
            {angler.status === 'paused' ? <>{t.paused} <Link to="/app/idle-angler/settings" className="font-normal underline underline-offset-4">{t.resumeOnMore}</Link>.</> : destination ? <>{t.headingTo} <WaterName id={destination.id} />.{firstCastThere ? <> {t.firstCastThere} {firstCastThere}.</> : null}</> : <>{t.castingAt} {here ? <WaterName id={here.id} /> : null}.</>}
          </p>
          {here ? <p className="text-muted">{full?.season ? <>{words.season(full.season.id)} · </> : null}{words.band(here.band)}, {words.weather(here.weather).toLowerCase()} · {t.biteChance(here.bitePercent)}</p> : null}
          {dock.nextTickAt && !destination && angler.status !== 'paused' ? <p className="text-sm text-muted">{t.nextCast} {time(dock.nextTickAt)}.{firstDay ? ` ${t.pace}` : null}</p> : null}
          <WaterCompany />
        </div>
        {/* Operational warnings precede the scene and optional updates. */}
        {coolerFull ? (
          <p className="font-semibold text-hp-ink">
            {t.coolerFull} <Link to="/app/idle-angler/cooler" className="underline underline-offset-4">{t.sellCatch}</Link>.
          </p>
        ) : null}
        {angler.status !== 'paused' && usable.length === 0 ? <p className="mb-3 font-semibold text-hp-ink">{t.noBaitFor(baitWater ? words.water(baitWater.id) : '', Boolean(destination))} <Link to="/app/idle-angler/shop" className="underline underline-offset-4">{t.buyBait}</Link>.</p> : null}
        {angler.status !== 'paused' && usable.length > 0 && !fishing ? <p className="mb-3 font-semibold text-hp-ink"><a href="#dock-bait" className="underline underline-offset-4">{t.bareHookNow}</a>{usable.every((b) => b.units === 0) ? <>, <Link to="/app/idle-angler/shop" className="underline underline-offset-4">{t.orBuySome}</Link></> : null}.</p> : null}
        {/* D243: changes the player has not acknowledged, above the scene; once seen they live on the More tab. */}
        <WhatsNewCard game="idle-angler" />
        {scene ? <Scene sceneKey={scene} alt={t.sceneAlt(angler.alias, here ? words.water(here.id) : '')} /> : null}
        {scene ? <p className="mt-2 text-sm"><Link to="/app/idle-angler/trmnl" className="underline underline-offset-4">{t.seeOnTrmnl}</Link></p> : null}
        {/* D281: the goal, and a reward waiting on it, comes straight after the scene, above the week's code and every celebration. */}
        {full ? <GoalCard full={full} fishmonger={fishmongerPays > 0} notify={notify} /> : null}
        {/* D282: what the cooler and the fishmonger pay now, then the hours that filled it, before the week's code and the meters. */}
        {(!coolerFull && toSell.length > 0) || fishmongerPays > 0 ? (
          <p className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {!coolerFull && toSell.length > 0 ? <Link to="/app/idle-angler/cooler" className="inline-flex items-center gap-2 underline underline-offset-4">{t.sell(toSell.length)} <Coins n={toSell.reduce((sum, fish) => sum + fish.value, 0)} sign /></Link> : null}
            {fishmongerPays > 0 ? <Link to="/app/idle-angler/cooler" className="inline-flex items-center gap-2 font-semibold text-gold-ink underline underline-offset-4">{t.fishmongerBuying} <Coins n={fishmongerPays} sign /></Link> : null}
          </p>
        ) : null}
        {recap && recap.landed + recap.gotAway > 0 ? (
          <Card title={t.recapTitle}>
            <Rows rows={[
              [t.landed, t.landedValue(recap.landed, recap.released)],
              recap.best ? [t.heaviest, <span className="inline-flex flex-wrap items-center gap-2"><FishIcon id={recap.best.speciesId} scale={2} /><span>{words.weight(recap.best.grams)} <FishName id={recap.best.speciesId} /></span></span>] : null,
              recap.records ? [t.personalBests, `${recap.records}`] : null,
              recap.firsts ? [t.newSpecies, `${recap.firsts}`] : null,
              recap.gotAway ? [t.gotAway, t.gotAwayValue(recap.gotAway, tooHeavy.length, words.rod(angler.rod.name))] : null,
            ]} />
            {nextRod && rodWouldLand > 0 ? (
              <p className="mt-3 text-sm">{t.rodWould(words.rod(nextRod.name), rodWouldLand, tooHeavy.length)} <Link to="/app/idle-angler/shop" className="inline-flex items-center gap-1 underline underline-offset-4">{t.inShopFor} <Coins n={nextRod.price} /></Link></p>
            ) : null}
          </Card>
        ) : null}
        <FlyCallout notify={notify} />
        {/* The logbook meter counts species towards the next title; the sentence under it says what the title is, in words a first visit can follow. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <Meter label={t.logbook} value={angler.speciesLogged} max={angler.nextTitle?.species ?? angler.speciesTotal} tone="xp" />
            <p className="text-sm text-muted">{angler.nextTitle ? <>{t.nextTitle(angler.speciesLogged, angler.nextTitle.species)[0]}<strong className="text-ink">{words.title(angler.nextTitle.name)}</strong>{t.nextTitle(angler.speciesLogged, angler.nextTitle.species)[1]}</> : <>{t.allTitles(angler.speciesLogged, angler.speciesTotal)}</>}</p>
          </div>
          {/* TRMNL review (2026-11-07): the meter is the cooler, as every other page calls it; the bucket or box it is now is named under it. */}
          <div className="flex flex-col gap-1">
            <Meter label={t.cooler} value={angler.cooler.used} max={angler.cooler.capacity} tone="gold" />
            <p className="text-sm text-muted"><strong className="text-ink">{words.cooler(angler.cooler.name)}</strong> · {t.coolerHolds(angler.cooler.capacity)}</p>
          </div>
        </div>
        {/* D247: last weekend's Open results, beside the badge celebration, until Nice or the next Open. */}
        <OpenResultCard />
        <NewBadgesCard />
        {dock.open ? <OpenCard open={dock.open} bait={angler.bait} /> : null}
        {/* Issue #6: the wall's way in from the Dock once it opens, with what is on it. D250: the shelf's beside it from the Opens, rosettes and medals as glyph and number. */}
        {full?.features.trophies || full?.features.opens ? (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {full.features.trophies ? <span><Link to="/app/idle-angler/trophies" className="underline underline-offset-4">{t.trophyWall}</Link> <span className="text-muted">· {t.pegs(full.pegs.pegs - full.pegs.free, full.pegs.pegs)}</span></span> : null}
            {full.features.opens ? (
              <Link to="/app/idle-angler/trophies" hash="shelf" className="inline-flex items-center gap-2">
                <span className="underline underline-offset-4">{logWords.shelf}</span>
                <span className="inline-flex items-center gap-1 text-sky-ink"><Glyph name="rosette" size={12} /><span className="sr-only">{logWords.rosettes}</span>{angler.counters.opensEntered ?? 0}</span>
                <span className="inline-flex items-center gap-1 text-gold-ink"><Glyph name="medal" size={12} /><span className="sr-only">{logWords.medals}</span>{angler.counters.medals ?? 0}</span>
              </Link>
            ) : null}
          </p>
        ) : null}
        {full?.runs.length ? <ul className="flex flex-col gap-1 text-sm">{full.runs.map((run) => <li key={run.id} className="font-semibold text-sky-ink">{words.text(run.line)}</li>)}</ul> : null}
      </section>

      <section id="dock-bait" className="scroll-mt-20"><Card title={t.bait}>
        {/* D167: Desk Crawler's stance picker (one look for a choice): the bait on the hook is the pressed cell with the cursor, the others are what a tap switches to. */}
        {usable.length > 0 ? <p className="mb-2 text-sm text-muted">{t.onHook}</p> : null}
        <div role="group" aria-label={t.baitGroup} className="flex flex-wrap gap-0.5 border-2 border-edge bg-edge">
          {usable.map((bait) => {
            const chosen = angler.baitOnHook === bait.class
            return (
              <button
                key={bait.class}
                type="button"
                aria-pressed={chosen}
                aria-disabled={chooseBait.pending || undefined}
                onClick={() => { if (!chosen && !chooseBait.pending) void chooseBait.run({ bait: bait.class as never }, t.fishingWith(words.bait(bait.class).toLowerCase())) }}
                className={`menu-cursor flex min-h-11 grow basis-[40%] items-center min-[480px]:basis-[30%] justify-center gap-2 px-2 py-2 label-px uppercase tracking-wide not-aria-pressed:before:hidden ${chosen ? 'bg-navy text-gold' : 'bg-panel text-muted hover:bg-rule hover:text-ink active:bg-rule active:text-ink'}`}
              >
                {words.bait(bait.class)} <span className="tabular-nums">×{bait.units}</span>
              </button>
            )
          })}
        </div>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted">{t.uses}</dt><dd>{t.usesValue}</dd>
          <dt className="text-muted">{t.noBait}</dt><dd>{t.noBaitValue}</dd>
        </dl>
        <p className="mt-3 text-sm"><Link to="/app/idle-angler/shop" className="underline underline-offset-4">{t.whatBaitCatches}</Link></p>
      </Card></section>

      <Card title={t.waters}>
        {/* One row per water, built to compare at a glance: the name with where the angler is, who else is there and the
            bite chance for the bait the angler would fish there, the rank beside the name; the weather with its change time
            and the species logged; then the water's baits with the tubs held (a zero links to the shop) and a compact Fish here. The
            time band is the same at every water, so it stays in the header. */}
        <ul className="flex flex-col">
          {shownWaters.map((water) => {
            const isHere = water.id === angler.waterId
            const going = water.id === angler.travelTo
            const baits = water.baits.filter((b) => b !== 'deadbait' || !full || full.features.deadbait)
            const units = (b: string) => angler.bait.find((x) => x.class === b)?.units ?? 0
            return (
              <li key={water.id} className={`flex flex-col gap-1.5 border-b border-rule py-3 first:pt-0 last:border-b-0 last:pb-0 ${isHere || going ? 'border-l-4 border-l-sky pl-3' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="flex min-w-0 flex-wrap items-center gap-x-2 font-semibold">
                    <WaterName id={water.id} />
                    {water.rank ? <span className="font-normal text-muted">{words.lang.waterRanks[water.rank.id] ?? water.rank.id}</span> : null}
                    {isHere ? <span className="hud text-hud-sm uppercase text-sky-ink">{t.here}</span> : going ? <span className="hud text-hud-sm uppercase text-sky-ink">{t.headingThere}</span> : null}
                  </p>
                  <p className="flex shrink-0 items-center gap-3 text-sm font-semibold tabular-nums">
                    <WaterCount others={water.others ?? 0} />
                    {water.open ? <span className="inline-flex items-center gap-1" title={t.biteChance(water.bitePercent)}><Mark name="catch" /><span aria-hidden="true">{water.bitePercent}%</span><span className="sr-only">{t.biteChance(water.bitePercent)}</span></span> : null}
                  </p>
                </div>
                {water.open ? (
                  <>
                    <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                      <span className="inline-flex items-center gap-1.5"><Mark name={water.weather as 'clear'} />{t.until(words.weather(water.weather))} {time(water.weatherUntil)}</span>
                      {water.rank ? <span>· {t.speciesOf(water.rank.logged, water.rank.total)}</span> : null}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
                        {baits.map((b) => units(b) > 0
                          ? <span key={b}><span className="text-muted">{words.bait(b)}</span> <strong className="font-semibold">{units(b)}</strong></span>
                          : <Link key={b} to="/app/idle-angler/shop" className="text-faint underline underline-offset-4" title={t.buyBait}>{words.bait(b)} 0</Link>)}
                      </p>
                      {!isHere && !going ? (
                        <Button variant="secondary" className="ml-auto min-h-0! py-1!" disabled={travel.pending} onClick={() => {
                          const next = travelBait(water)
                          void travel.run({ waterId: water.id as never }, t.headingNotice(words.water(water.id), next ? words.bait(next.class).toLowerCase() : null))
                        }}>{t.fishHere}</Button>
                      ) : null}
                    </div>
                    {held(water).length === 0 ? <p className="text-sm text-hp-ink">{t.noneOfItsBait}</p> : null}
                  </>
                ) : water.closed ? <p className="text-sm text-muted">{t.winterOnly}</p> : water.charter ? <p className="text-sm text-muted">{t.charterLine} <Link to="/app/idle-angler/shop" className="underline underline-offset-4">{t.bookInShop}</Link>.</p> : <LockedLine water={water} pass={water.access ? dock.shop?.access.find((a) => a.id === water.access) ?? null : null} />}
              </li>
            )
          })}
        </ul>
        {/* The weather cadence and the cost of moving live on the help page; only the season's end is news. */}
        {full?.season ? <p className="mt-3 text-sm text-muted">{t.seasonNote(words.season(full.season.id).toLowerCase())} <LocalTime at={full.season.endsAt} format={(d) => formatDate(locale, d, { weekday: 'long' })} />.</p> : null}
      </Card>

      <Card title={t.latest}>
        <ol className="flex flex-col gap-2">
          {dock.logs?.slice(0, 10).map((log) => (
            <li key={log.id} className="flex gap-3 text-sm">
              <span className="w-12 shrink-0 tabular-nums text-muted">{time(log.at)}</span>
              <span className="min-w-0"><FishText text={log.summary} />{log.summary.startsWith('Unlocked: the trophy wall') ? <> <Link to="/app/idle-angler/trophies" className="underline underline-offset-4">{t.seeWall}</Link></> : null}</span>
            </li>
          ))}
        </ol>
      </Card>
      <NoticeBar notice={notice} onDismiss={dismiss} />
    </>
  )
}

/**
 * The next locked water's line: the species it needs and, when a pass opens it, that pass linked into the shop with its
 * price (the dock's other costs all link with a price; the pass used to be a bare mention). With the species in hand
 * and the pass still unbought, the pass is the only thing in the way, so the line becomes the call to buy it. Without
 * the shop in the payload the pass stays a plain mention.
 */
function LockedLine({ water, pass }: { water: NonNullable<Dock['waters']>[number]; pass: NonNullable<Dock['shop']>['access'][number] | null }) {
  const t = useT(iaDock)
  const words = useAngler()
  const gate = water.opensAfter
  const gateMet = !gate || gate.logged >= gate.species
  const gateLine = gate ? <>{t.opensOnce(gate.species, Math.min(gate.logged, gate.species))[0]}<FromWater id={gate.waterId} />{t.opensOnce(gate.species, Math.min(gate.logged, gate.species))[1]}</> : null
  const shop = (text: string, price: number) => <Link to="/app/idle-angler/shop" className="inline-flex items-center gap-1 underline underline-offset-4">{text}<Coins n={price} /></Link>
  if (pass && !pass.owned && gateMet) {
    const [before, after] = t.needPass(words.pass(pass.id))
    return <p className="text-sm font-semibold text-hp-ink">{shop(before, pass.price)}{after}</p>
  }
  const [before, link] = pass && !pass.owned ? t.passInShop(words.pass(pass.id)) : ['', '']
  return (
    <p className="text-sm text-muted">
      {gateLine ?? t.opensLater}{pass && !pass.owned ? <>{before}{shop(link, pass.price)}</> : water.access && !pass ? t.withPass(words.pass(water.access)) : ''}.
      {pass?.owned ? <> {t.passHeld(words.pass(pass.id))}</> : null}
      {gate && !gateMet && gate.missing?.length ? <> {t.stillToLog} {gate.missing.map((id, i) => <span key={id}>{i > 0 ? ', ' : ''}<FishName id={id} /></span>)}.</> : null}
    </p>
  )
}
