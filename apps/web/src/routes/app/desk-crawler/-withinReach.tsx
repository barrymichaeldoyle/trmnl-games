import { convexQuery } from '@convex-dev/react-query'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { api } from '@trmnl-games/backend/api'
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID, tierLabel } from '@trmnl-games/desk-crawler/content/achievements'
import { goalText } from '@trmnl-games/desk-crawler/content/achievementGoals'
import { WITHIN_REACH_HERO_LEVEL } from '@trmnl-games/desk-crawler/sim/core/achievements'
import { Glyph } from '../../../lib/glyphs'
import { formatNumber, useLocale, useT } from '../../../lib/i18n'
import { useContent } from '../../../lib/useContent'
import { dcAchievementsMessages } from '../../../i18n/dcAchievements'
import { DcBadge } from './-badge'

/** achievements.mine's `withinReach` (D253): the next tier of a family, its goal line and how far along it is. */
export type ReachView = ReadonlyArray<{ id: string; family: string; tier: number; goal?: string; value: number; target: number }>

/**
 * D253: the three unearned badges the hero is nearest, each as the badge it would earn, its name, the D241 goal line
 * and a bar with the figures. The server picks and orders them; with nothing started the card is absent.
 */
export function WithinReachCard({ items, link = false }: { items: ReachView; link?: boolean }) {
  const t = useT(dcAchievementsMessages)
  const c = useContent()
  const locale = useLocale()
  const n = (value: number) => formatNumber(locale, value)
  const rows = items.flatMap((item) => {
    const def = ACHIEVEMENT_BY_ID.get(item.id)
    return def ? [{ ...item, def, tiered: ACHIEVEMENTS.some((a) => a.family === item.family && a.tier > 1) }] : []
  })
  if (rows.length === 0) return null
  return (
    <section aria-labelledby="within-reach-title" className="flex min-w-0 flex-col gap-3 border-2 border-rule bg-panel p-3">
      <h2 id="within-reach-title" className="inline-flex items-center gap-2 text-sm font-semibold text-xp-ink"><Glyph name="up" size={12} />{t.withinReach}</h2>
      <ul className="flex flex-col gap-3">
        {rows.map((row) => {
          const pct = Math.min(100, Math.floor((row.value * 100) / Math.max(1, row.target)))
          return (
            <li key={row.id} className="flex min-w-0 items-center gap-3">
              <DcBadge family={row.family} tier={row.tier} scale={1} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere]">
                  {c.text(row.def.name)}
                  {row.tiered ? <span className="hud ml-2 align-middle text-hud-sm text-gold-ink">{tierLabel(row.tier)}</span> : null}
                </p>
                {row.goal ? <p className="text-sm leading-tight text-muted">{goalText(row.goal, c)}</p> : null}
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-1.5 min-w-0 flex-1 bg-night outline-2 outline-raised"><span className="block h-full bg-xp" style={{ width: `${pct}%` }} /></span>
                  <span aria-hidden="true" className="min-w-[8ch] shrink-0 text-right text-xs text-muted tabular-nums">{n(row.value)}/{n(row.target)}</span>
                  <span className="sr-only">{t.shelfCount(row.value, row.target)}</span>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {link ? <Link to="/app/desk-crawler/achievements" className="inline-flex min-h-11 items-center self-start text-sm font-semibold underline underline-offset-4">{t.seeAll}</Link> : null}
    </section>
  )
}

/**
 * The Hero page's copy of the card, for veterans only: level 20 and up, or the career ladder finished. Newer players
 * see no list, so achievements never read as chores to them (D65); this is the owner-approved exception (D253).
 */
export function WithinReachOnHero({ level, careerDone }: { level: number; careerDone: boolean }) {
  if (level < WITHIN_REACH_HERO_LEVEL && !careerDone) return null
  return <HeroReach />
}

function HeroReach() {
  const { data } = useQuery(convexQuery(api.achievements.mine, {}))
  const items = (data as { withinReach?: ReachView } | null | undefined)?.withinReach ?? []
  return <WithinReachCard items={items} link />
}
