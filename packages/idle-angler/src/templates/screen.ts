/**
 * Idle Angler screen markup (idle-angler.md "Device"). TRMNL framework 3.4 Liquid over the flat payload. TRMNL wraps
 * each layout in its own `.view`, so markup starts at the layout and closes with the title bar (the framework sizes a
 * layout only when the title bar is its next sibling). Each layout has a landscape and a portrait arrangement; images
 * are whole-number scales of 1-bit art (`qr_base` plus `/<scale>.png`; `scene_base` plus `/<width>/<scale>.png`),
 * chosen per size and screen so every pixel stays crisp: `lg:` swaps in the TRMNL X's larger scales. User text
 * arrives only as escaped variables.
 *
 * Template v2 (2026-10-10) brings the screen up to Desk Crawler's HUD: marks instead of words for the counters
 * (cooler, bait, gold, logbook), progress to the next title as ten half-step ticks, the time of day and weather as marks,
 * a glyph before every story, the attention line inverted behind its mark, the water's weekly board of heaviest fish,
 * and the recap as facts behind their marks.
 * The OG's full landscape shows five stories where three left the foot empty; the X's sets its stories beside the board.
 * Template v4 (D125) asks for the stage width that fills each scene slot at its whole-number scale (scene v3), so
 * the water reaches the slot's edges instead of floating in it, and lifts the OG's landscape half to 3x.
 * Template v5 (2026-10-13) lets the title ticks shrink to their column, so in the X's landscape half the count wraps
 * under the ticks instead of running under the QR code.
 * Template v6 (D162) pins the current goal under content v2 on the X's full landscape, behind the star, as Desk
 * Crawler's does (D138): it heads the stories' column, which gives up a story for it, so the board keeps its rows.
 * Template v7 (2026-10-14) lets every layout show as many stories as fit, up to sixteen, rather than a fixed count
 * chosen for the smallest screen: the framework's overflow engine on the OG, counts measured per layout on the X.
 * Template v8 (2026-10-14) fits the X's stories to their list in place of those counts, so a device scale
 * (`screen--scale-xlarge`) no longer cuts the last stories in half.
 * Template v9 (2026-10-14): where a large device scale leaves no room for a single story, the lesser counters give way
 * (`data-give-way`) so the newest story still shows.
 * Template v12 (issue #8, D196): a goal reward waiting for the companion's Claim button leads the attention line behind
 * the star when nothing more pressing does, and the X's goal row inverts to the waiting coins until they are claimed.
 * Template v14 (D200): the screen speaks the owner's language. Its own words come from the payload's `labels`, read
 * with the English as the default, and the time of day and weather from `band_label` and `weather_label`. The
 * landscape half-horizontal info column gives way like the X's lists when a longer language overfills it.
 * Template v16 (D204): under content v6 the header's title is the rank at the angler's water and its ticks count that
 * water's species (`title_logged`); the logbook counter still counts them all.
 * Template v19 (D208): the OG's landscape full stories in the label font, the board there a little wider with whole
 * names clipped at its real width, the fly caption beside the code in the portrait quarter and side, and the place and
 * caption able to give way at a large device scale, so every previewed scale fits.
 * Template v17 (2026-10-20): the OG's story lists are fitted by measurement like the X's, so they keep a story the
 * framework's overflow engine dropped (it planned with a 10px gap between stories where the list has 3px).
 * Template v15 (2026-10-20): a time on every story, the goal set apart under its own pennant and shown on the OG
 * too, the welcome headed by the scene, the attention line above the stories rather than in their place, wrapped
 * counter rows closer together, the X's header code at 3x, and full board names where the OG has the width.
 * Template v13 (D199): a dot between the angler's name and title, which ran together as one name ("Wren Master Angler"),
 * and the newest catch's name without a clamp: the clamp measured its column before the layout settled and cut
 * "Barbel" to "Bar..." with the column empty beside it. Species names are at most thirteen characters.
 * Template v21 (D220): who else fishes the water ("Quill, Bram, Tess and 8 others") under the place, behind a people
 * mark, in every layout but the quadrant; it is the first line to give way where the stories need the room.
 * Template v22: the count alone ("128 other anglers here") where the names would not fit their two lines.
 * Template v23 (TRMNL review, 2026-11-07): the X's full-view board column starts at the top beside the stories (the
 * framework centres a column unless told `flex--top`, so a board with no catch panel under it floated mid-column), and
 * the X's landscape half scene is a 120 stage at 4x (was 168 at 3x): the same 3:1 proportions as the OG's, a third
 * taller in a slot it filled only a third of, and a little more width for the column beside it.
 * Template v24: the weekly board's heading names its water ("This week at River Bend") on up to two lines; before,
 * "This week" alone left the board looking like a world table.
 * Template v25: the board's rank line ends with the day the week starts again ("until Mon"), and the company line
 * clamps to two lines through the framework's `data-clamp` rather than a style block (trmnlp's lint flags the latter);
 * the fitter still swaps an overflowing company line for the count once the framework has clamped it.
 * Template v26 (P48): a new achievement's badge for six hours after it is earned, under any attention line's place
 * (an attention line wins and the payload then sends no badge). The full portrait gives it a panel, the badge beside the
 * inverted "Achievement" tag and its name, as does the X's landscape in the newest catch's place beside the board; the
 * OG's landscape and the half and quarter layouts one line above the stories (a smaller badge, the tag and the name),
 * since a panel there left room for one story.
 * The panel gives way after the newest catch and the board, before the recap; the line holds on longer, after the
 * company line, the weather and the time of day, since for its six hours it is the newest thing on the screen. Either
 * steps aside before a scaled screen loses its last story. In a narrow column the name wraps under the tag.
 * Template v27: the fly caption may wrap between its word and its code and the code's row beside it may shrink, so
 * the German "Fliege 482 917" at `screen--scale-xxlarge` no longer runs past the portrait half's and quadrant's edge;
 * the title bar drops the word where the framework would otherwise cut the code's last digits.
 */
import { FRAME_HIDE, frameArt, frameInk, FRAME_STYLE } from '@trmnl-games/engine/frame'
import { shownArtOnly } from '@trmnl-games/engine/shownArt'
import { BADGE_SIZE } from '../art/badges'
import { FISH_LARGE } from '../art/fish'
import { markUri, STORY_GLYPHS, type IaMark } from '../art/marks'
import { en } from '../i18n/en'
import type { DeviceLabel } from '../i18n/types'

/** v32: the TRMNL Frame prints the gems, the board row, the attention, goal and badge tags, the newest catch and the badge in colour (D262). v31: each device downloads only the art it shows (D261, engine/shownArt.ts). v30: the TRMNL Frame shows its scene in six inks (D260): a `-6a` twin painted from the companion's colours, pixelated at 2x. v29: the TRMNL Frame lays the full view out at 1280x720 and draws it at 2x (D259, engine/frame.ts). */
export const TEMPLATE_VERSION = 32

/** D200: one of the template's own words in the owner's language, read from the payload's `labels` with the English as the default. */
const L = (key: DeviceLabel) => `{{ labels.${key} | default: "${en.device.labels[key]}" }}`

const svgDataUri = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`

/** Title-bar icon: a float on a ripple. Inline, so it never needs the network. */
const TITLE_ICON = svgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="square">' +
    '<path d="M12 3v4"/><circle cx="12" cy="11" r="4"/><path d="M12 9v4" stroke="black"/><path d="M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',
)

/** Every mark a layout uses, assigned once at its top so the markup repeats a variable rather than the SVG. */
const MARKS: readonly IaMark[] = ['cooler', 'hook', 'coin', 'book', 'pin', 'people', 'trophy', 'star', 'goal', 'day', 'dawn', 'dusk', 'night', 'clear', 'overcast', 'rain', 'wind', 'fog', ...STORY_GLYPHS]
/** D244: the board's rarity gems at twice their cells, so a rarer gem is wider (6, 10, 14 and 18 by 10 pixels). */
const GEMS = [['common', 'gemCommon', 3], ['uncommon', 'gemUncommon', 5], ['rare', 'gemRare', 7], ['epic', 'gemEpic', 9]] as const
/** D262: the gems' inks on the TRMNL Frame, the companion's rarity colours where they print (its gold is too faint at this size, so epic is red). */
const GEM_INKS = { common: '#000000', uncommon: '#00ff00', rare: '#0000ff', epic: '#ff0000' } as const
const ASSIGNS =
  MARKS.map((mark) => `{% assign m_${mark} = "${markUri(mark, 32)}" %}`).join('') +
  GEMS.map(([rarity, mark, cells]) => `{% assign m_gem_${rarity} = "${markUri(mark, cells * 2, 10)}" %}{% assign m_gem_${rarity}_frame = "${markUri(mark, cells * 2, 10, GEM_INKS[rarity])}" %}`).join('')


/** 16px on the OG; 20px on the X, where the text beside it is larger. */
/** D181: the framework repaints `image--adaptive` marks in the theme's ink, so they stay visible under TRMNL's Dark theme. */
const ADAPTIVE = 'image--adaptive'
/**
 * A board row's gem at its own width (D244), three cells to the pixel pair on the X, whose text is larger. The angler's
 * own row is inverted, and an adaptive mark takes the framework's icon ink, so there the gem sits in an `inverse` span,
 * which hands it the inverted ink under every theme.
 */
const gemSize = (cells: number) => `w--[${cells * 2}px] h--[10px] lg:w--[${cells * 3}px] lg:h--[15px] no-shrink`
const gem = `{% if row.rarity %}{% if row.own %}<span class="inverse flex">{% endif %}{% case row.rarity %}${GEMS.map(([rarity, , cells]) => `{% when "${rarity}" %}<img class="${gemSize(cells)} ${ADAPTIVE}"{% unless row.own %}${FRAME_HIDE}{% endunless %} src="{{ m_gem_${rarity} }}" alt="">{% unless row.own %}${frameArt(`{{ m_gem_${rarity}_frame }}`, gemSize(cells))}{% endunless %}`).join('')}{% endcase %}{% if row.own %}</span>{% endif %}{% endif %}`
const ICON = `w--[16px] h--[16px] lg:w--[20px] lg:h--[20px] no-shrink ${ADAPTIVE}`
const LABEL = 'label lg:title--small'

/**
 * One count behind its mark; the mark sits three pixels from its text. Counts are short and their row wraps, so none
 * clamps. Template v15: the 12px right padding plus the row's 4px gap keep counts 16px apart across a line, while a
 * wrapped line sits only 4px below the one above (the framework's gaps apply both ways).
 */
const counter = (mark: string, text: string, data = '') => `<div class="flex flex--row flex--center-y gap--[3px] no-shrink pr--3"${data}><img class="${ICON}" src="{{ ${mark} }}" alt=""><span class="${LABEL}">${text}</span></div>`

/** A wrapping row of counters, each 16px from the next so each number reads as its own mark's. */
const row = (inner: string, data: string) => `<div class="flex flex--row flex--wrap flex--left flex--center-y gap--[4px] stretch-x" ${data}>${inner}</div>`

/** The time of day and the weather, each behind its mark ("Dusk", "Overcast"). */
const conditionMarks =
  `{% if band %}{% case band %}{% when "dawn" %}{% assign m_band = m_dawn %}{% when "dusk" %}{% assign m_band = m_dusk %}{% when "night" %}{% assign m_band = m_night %}{% else %}{% assign m_band = m_day %}{% endcase %}` +
  `{% case weather %}{% when "overcast" %}{% assign m_weather = m_overcast %}{% when "rain" %}{% assign m_weather = m_rain %}{% when "wind" %}{% assign m_weather = m_wind %}{% when "fog" %}{% assign m_weather = m_fog %}{% else %}{% assign m_weather = m_clear %}{% endcase %}` +
  `${counter('m_band', '{% if band_label %}{{ band_label | escape }}{% else %}{{ band | capitalize }}{% endif %}', ' data-band="{{ band }}" data-give-way="2"')}${counter('m_weather', '{% if weather_label %}{{ weather_label | escape }}{% else %}{{ weather | capitalize }}{% endif %}', ' data-weather="{{ weather }}" data-give-way="1"')}{% endif %}`

/** Where the angler is: the one counter that can be long ("Heading to the Harbour Pier"), so it may wrap to two lines. */
const place = `<div class="flex flex--row flex--top gap--[3px] w--min-0 pr--3" data-place="true" data-give-way="6.5"><img class="${ICON}" src="{{ m_pin }}" alt=""><span class="${LABEL} w--min-0" data-clamp="2">{{ status_label | escape }}</span></div>`

/**
 * D220: who else fishes this water, behind the people mark; two lines at most, and the first line to give way. Template
 * v22: where the names would not fit those two lines, the fitter swaps in the count alone (`company_short`), so "and 125
 * others" is never the part cut off.
 */
const company = `{% if company %}<div class="flex flex--row flex--left flex--top gap--[3px] stretch-x w--min-0" data-company="true" data-give-way="0.5"><img class="${ICON}" src="{{ m_people }}" alt=""><span class="${LABEL} w--min-0" data-company-text="true" data-clamp="2" data-short="{{ company_short | escape }}">{{ company | escape }}</span></div>{% endif %}`

/** Where the angler is, then the conditions. */
const statusRow = (withConditions = true) => row(`${place}${withConditions ? conditionMarks : ''}`, 'data-status-row="true"')

/**
 * Cooler, bait, gold and logbook. `short` drops the logbook for the half-height column; `compact` also drops the bait
 * for the narrowest columns.
 */
const counters = (fit: 'all' | 'short' | 'compact' = 'all') =>
  `{% if cooler_label %}${row(
    counter('m_cooler', '{{ cooler_label }}', ' data-cooler="{{ cooler_label }}" data-give-way="5"') +
      (fit === 'compact' ? '' : counter('m_hook', '{% if bait_count %}{{ bait_name | escape }} {{ bait_count }}{% else %}{{ bait_name | default: "Bare hook" | escape }}{% endif %}', ' data-bait="true" data-give-way="4"')) +
      counter('m_coin', '{{ gold }}', ' data-give-way="6"') +
      (fit === 'all' ? counter('m_book', '{{ species_logged }}/{{ species_total }}', ' data-logbook="true" data-give-way="3"') : ''),
    'data-counters="true"',
  )}{% endif %}`

/**
 * Template v18 (Barry, 2026-10-20): the progress ticks toward the next title are gone; they read as irrelevant and
 * their row was part of the white above the scene. The title stays beside the name, and the logbook counter counts species.
 */

/**
 * The title bar with the weekly fly code. A narrow portrait column (side, quarter) cannot fit the name beside the
 * code, so while a code shows it takes the name's place there with the short label, as Desk Crawler's keepsake does.
 * Template v17: the landscape side and quarter use the short label too (`short`), as their code's caption does, since
 * "Fly code" ran out of the bar at a large device scale.
 */
const titleBar = (orientation: 'landscape' | 'portrait', narrow = false, short = narrow) => `
<div class="title_bar ${orientation === 'landscape' ? 'portrait:hidden' : 'landscape:hidden'}">
  <img class="image image-stroke ${ADAPTIVE}" src="${TITLE_ICON}" alt="">
  <span class="title${narrow ? '{% if fly_code %} hidden lg:inline-block{% endif %}' : ''}">Idle Angler</span>
  {% if fly_code %}<span class="instance" data-fly-title="true" data-short="{{ fly_code | escape }}">${short ? L('fly') : L('fly_code')} {{ fly_code | escape }}</span>{% endif %}
</div>`

/** One layout in both orientations, each followed by its own title bar; the marks are assigned once ahead of both. */
const oriented = (classes: string, landscape: string, portrait: string, narrow = false) => `${ASSIGNS}${FLY_ASSIGNS}${aliasStyle}${fitStories}
<div class="${classes} portrait:hidden">${landscape}
</div>${titleBar('landscape', false, narrow)}
<div class="${classes} landscape:hidden">${portrait}
</div>${titleBar('portrait', narrow)}`

/**
 * The scene for one slot: the OG's stage width and scale, then the X's. Each width is the slot's width over the scale
 * (over 1.8 times the scale on the X, which draws images that much larger), so the image fills the slot edge to edge:
 * the OG's full view is 780 wide inside its padding, its side view 365, its portrait half 440 and its portrait side
 * 205; the X's full view is 1836 and its side 873 (`tools/trmnl` measures these in the framework previews).
 */
const scene = (og: readonly [width: number, scale: number], x: readonly [width: number, scale: number], classes = 'stretch-x', frame?: readonly [width: number, scale: number]) =>
  `{% if scene_base != "" %}<div class="${classes} no-shrink flex flex--row flex--center-x" data-give-way="7"><img class="image lg:hidden"${frame ? FRAME_HIDE : ''} src="{{ scene_base }}/${og[0]}/${og[1]}.png" alt=""><img class="image hidden lg:block" src="{{ scene_base }}/${x[0]}/${x[1]}.png" alt="">${frame ? frameArt(`{{ scene_base }}/${frame[0]}/${frame[1]}-6a.png`) : ''}</div>{% endif %}`

/**
 * D260: the full view's scenes on the TRMNL Frame, in its six inks, sized like the OG's to the Frame's 2x layout: its
 * landscape view is 1260 wide and its portrait 700, so the scene beside the board takes the OG's three quarters.
 */
const FRAME_BESIDE_BOARD = [186, 5] as const
const FRAME_WIDE = [252, 5] as const
const FRAME_PORTRAIT = [140, 5] as const

/**
 * D180: while this week's fly waits and the code is not sending a full cooler to the companion, the standing code opens
 * the fly's claim link instead and is captioned with the code, so a hidden title bar still leaves a way to it.
 */
const FLY_ASSIGNS = `{% assign fly_waiting = false %}{% if fly_code and fly_qr_base and fly_qr_base != "" and qr_base != "" and qr != "cooler" %}{% assign fly_waiting = true %}{% assign qr_base = fly_qr_base %}{% endif %}`

/** Template v18: `beside` sets the fly caption to the code's left, at its foot, so a short header is not made taller by it. */
const qr = (og: number, x: number, beside = false) => {
  // Template v27: an ordinary space between the word and the code, so a long word ("Fliege") at a large device scale
  // wraps the code under it rather than pushing the row past the screen's edge; the six digits stay together.
  const caption = `{% if fly_waiting %}<span class="${LABEL} ${beside ? 'text--right' : 'text--center'} text--bold w--min-0" data-fly-caption="true" data-give-way="6.8">${L('fly')} {{ fly_code | escape | replace: " ", "&nbsp;" }}</span>{% endif %}`
  const code = `<img class="image lg:hidden" src="{{ qr_base }}/${og}.png" alt=""><img class="image hidden lg:block" src="{{ qr_base }}/${x}.png" alt="">`
  // Template v27: beside its caption the code's row may shrink (`w--min-0`), so the caption wraps rather than the row
  // running off a narrow column at a large device scale; stacked, it keeps its size.
  return `{% if qr_base != "" %}<div class="flex ${beside ? 'w--min-0 flex--row flex--bottom gap--small' : 'no-shrink flex--col flex--center-x gap--xsmall'}" data-companion-qr="true">${beside ? caption + code : code + caption}</div>{% endif %}`
}

/**
 * The angler's name, then the title beside it behind a dot (v13), so "Wren · Old Hand" does not read as one name.
 * Template v17: the pair sits 4px apart in its own row, so the space before the dot matches the one after it (the
 * row around it is a wider gap apart, which the X widened further). Template v18: where the pair does not fit on one
 * line (a narrow column at a large device scale) the title wraps under the name, rather than squeezing the name away.
 * Template v20: the name ellipsizes by CSS (`aliasStyle`) rather than the framework's single-line clamp, which rounds the
 * box width down and the text width up, so on the X (drawn at 1.8x) a two-letter name whose scaled width lands just
 * above a whole pixel ("Mo" at 44.3px) failed its own fit test and became an ellipsis (found on Little Plot, D206).
 */
const nameLine = (classes = 'title title--small') =>
  `<div class="flex flex--row flex--wrap flex--left flex--center-y gap--[4px] w--min-0"><span class="${classes} w--min-0" data-alias="true">{{ alias | escape }}</span>{% if title %}<span class="${LABEL} no-shrink">&middot;&nbsp;{{ title | escape }}</span>{% endif %}</div>`

/** The cooler, bait or service line, inverted behind its mark so it reads first. */
const attention = (clamp = 2) =>
  `{% if attention %}{% case attention_kind %}{% when "cooler" %}{% assign m_attention = m_cooler %}{% when "bait" %}{% assign m_attention = m_bait_out %}{% when "goal" %}{% assign m_attention = m_goal %}{% else %}{% assign m_attention = m_system %}{% endcase %}` +
  `<div class="flex flex--row flex--left flex--center-y gap--small no-shrink stretch-x" data-attention="{{ attention_kind }}"><img class="${ICON}" src="{{ m_attention }}" alt=""><span class="${LABEL} label--inverted"${frameInk('bg-red')} data-clamp="${clamp}">{{ attention | escape }}</span></div>{% endif %}`

/** One story's glyph: its kind's, a star for a milestone, the pennant for a goal (D162, template v15), the trophy for an Open, a fish for a run, a dot for anything else. */
const storyGlyph = `{% case story.kind %}${STORY_GLYPHS.filter((kind) => kind !== 'system')
  .map((kind) => `{% when "${kind}" %}{% assign m_story = m_${kind} %}`)
  .join('')}{% when "milestone" %}{% assign m_story = m_star %}{% when "goal" %}{% assign m_story = m_goal %}{% when "open" %}{% assign m_story = m_achievement %}{% when "run" %}{% assign m_story = m_catch %}{% else %}{% assign m_story = m_system %}{% endcase %}`

/**
 * D162: the current goal; under content v1 there is none and nothing renders. While goal rewards wait (issue #8) the
 * row inverts to them instead, unless the attention line above already says so. Template v15 sets the goal apart from
 * the log below it: its own pennant (milestones keep the star), "Goal:" in bold, and a rule under it. The OG shows it
 * too now, where it was the X's alone.
 */
const goal = () =>
  `{% if goal_claim %}{% unless attention_kind == "goal" %}<div class="flex flex--row flex--left flex--center-y gap--small no-shrink stretch-x" data-goal-claim="true"><img class="${ICON}" src="{{ m_goal }}" alt=""><span class="${LABEL} label--inverted w--min-0"${frameInk('bg-green')} data-clamp="1">{% if goal_claim.label %}{{ goal_claim.label | escape }}{% else %}{% if goal_claim.count > 1 %}{{ goal_claim.count }} goals{% else %}Goal{% endif %} reached! Claim {{ goal_claim.coins }} coins in the companion.{% endif %}</span></div>{% endunless %}` +
  `{% elsif goal_line %}<div class="no-shrink stretch-x flex flex--col gap--xsmall" data-goal="true"><div class="flex flex--row flex--left flex--center-y gap--small stretch-x"><img class="${ICON}" src="{{ m_goal }}" alt=""><div class="flex flex--row flex--left flex--center-y gap--[4px] grow w--min-0"><span class="${LABEL} text--bold no-shrink">${L('goal')}</span><span class="${LABEL} grow w--min-0" data-clamp="1">{{ goal_line | escape }}</span></div></div><div class="border--h-30 stretch-x"></div></div>{% endif %}`

/**
 * Template v15: the clock time of each story at its right, in the owner's time (`utc_offset`, as Desk Crawler's log),
 * so the order of a busy hour reads at a glance. Without an offset the times are left off rather than shown in UTC.
 */
const storyTime = (classes: string) => `{% if utc_offset != nil and story.u %}<span class="${classes} no-shrink" data-story-time="true">{{ story.u | plus: utc_offset | date: "%H:%M" }}</span>{% endif %}`

/**
 * The newest stories, each behind its glyph. Template v7: `limit` is the most a layout may show; the stories are a
 * `data-overflow` list inside a `.columns > .column` pair, so the framework's overflow engine measures them in place
 * against the space down to the end of the `.columns` box and hides the trailing ones that do not fit, so a tall slot such as the X's full view fills with stories instead of stopping at a fixed count (Barry,
 * 2026-10-14). The list and the full layouts' wrappers are `flex-auto`, so before the engine trims they shrink to
 * exactly the space left (siblings that are `stretch-x` keep their content height), and the column is top-aligned.
 * On the X the engine misjudged heights (the X scales its content), so the X's list is one line a story and, since
 * template v8, `fitStories` hides the trailing stories that end below the list, at whatever scale the device sets.
 * Template v15 fits the OG's lists the same way, keeping two or three lines a story where the layout asks for them:
 * the engine planned with its own 10px gap rather than the list's 3px, so it kept a story fewer than fit.
 */
const storyList = (limit: number, clamp: number, classes: string, show: string) =>
  `<div class="columns ${show} flex-auto h--min-0 w--full" data-stories="true" data-fit-stories="true"><div class="column flex--col flex--top"><div class="flex flex--col flex--left gap--[3px] w--full">{% for story in stories limit:${limit} %}${storyGlyph}<div class="item flex flex--row flex--top gap--small stretch-x" data-story="{{ story.kind }}"><img class="${ICON}" src="{{ m_story }}" alt=""><span class="${classes} grow w--min-0" data-clamp="${clamp}">{{ story.summary | escape }}</span>${storyTime(classes)}</div>{% endfor %}</div></div></div>`
/** The OG's list keeps the layout's clamp; the X's is one line a story. */
const stories = (limit: number, clamp = 1, classes = 'description lg:title--small') => storyList(limit, clamp, classes, 'lg:hidden') + storyList(limit, 1, classes, 'hidden lg:flex')

/**
 * The story lists (`data-fit-stories`, template v8 on the X, v15 on every screen): once the framework has laid out the
 * view, hide the trailing stories that end below their list, so the list keeps whole stories at any device scale
 * (`screen--scale-*`, `screen--text-scale-*`). Only visibility changes, as Desk Crawler's `fitStories`; scoped to this
 * view and to the orientation the framework is showing.
 * Template v9 had the counters marked `data-give-way` step aside where not one story fitted (a large device scale), and
 * v14 a column that spilled. Template v17 makes that one pass per layout: while anything spills below the layout, or
 * not one story fits under no attention line, the extras step aside, the lowest number first (the newest-catch panel,
 * which repeats the newest story; the board; the twelve-hour recap; weather, time of day, logbook, bait, cooler, gold;
 * the place, then the code's fly caption (the title bar shows the code too), both since v18, so an attention line in a
 * quarter at 1.5x still shows; the scene last). Then each comes back, the last hidden first, unless that spills again or leaves no story, so only
 * what made the room stays hidden (the X's board, beside the list, never gives it any). Nothing spills or lacks a story
 * at the normal scale, so this only changes a scaled screen.
 */
const aliasStyle = `<style>[data-alias]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}</style>`

const fitStories = `<script>
(() => {
  const view = document.currentScript.closest('.view');
  if (!view) return;
  const shown = (el) => el.getClientRects().length > 0;
  const fitLayout = (layout) => {
    if (!shown(layout)) return;
    // Template v22: names that run past their two lines give way to the count alone.
    layout.querySelectorAll('[data-company-text]').forEach((text) => {
      if (shown(text) && text.dataset.short && text.scrollHeight > text.clientHeight + 1) text.textContent = text.dataset.short;
    });
    const lists = Array.from(layout.querySelectorAll('[data-fit-stories]')).filter(shown);
    const extras = Array.from(layout.querySelectorAll('[data-give-way]')).sort((a, b) => a.dataset.giveWay - b.dataset.giveWay);
    extras.forEach((extra) => extra.classList.remove('hidden'));
    // Template v15: an attention line already says what matters most, so nothing steps aside for a story under it.
    const wantStory = !layout.querySelector('[data-attention]') && lists.some((list) => list.querySelector('.item'));
    const place = () => lists.reduce((total, list) => {
      const items = Array.from(list.querySelectorAll('.item'));
      items.forEach((item) => item.classList.remove('hidden'));
      const bottom = list.getBoundingClientRect().bottom;
      let count = items.length;
      while (count && items[count - 1].getBoundingClientRect().bottom > bottom + 0.5) items[--count].classList.add('hidden');
      list.dataset.storyCount = String(count);
      return total + count;
    }, 0);
    const spills = () => {
      const bottom = layout.getBoundingClientRect().bottom + 0.5;
      return Array.from(layout.querySelectorAll('*')).some((el) => shown(el) && el.getBoundingClientRect().bottom > bottom);
    };
    const short = (count) => spills() || (wantStory && !count);
    let count = place();
    const hidden = [];
    for (const extra of extras) {
      if (!short(count)) break;
      extra.classList.add('hidden');
      hidden.push(extra);
      count = place();
    }
    for (const extra of hidden.reverse()) {
      extra.classList.remove('hidden');
      const restored = place();
      if (short(restored)) { extra.classList.add('hidden'); count = place(); } else count = restored;
    }
  };
  // Template v27: a title bar too narrow for the fly code (German "Fliege" at a large device scale) drops the word,
  // since the framework's ellipsis would otherwise hide the code's last digits.
  const fitTitle = () => view.querySelectorAll('[data-fly-title]').forEach((el) => {
    if (shown(el) && el.dataset.short && el.scrollWidth > el.clientWidth + 1) el.textContent = el.dataset.short;
  });
  const fit = () => { fitTitle(); view.querySelectorAll('.layout').forEach(fitLayout); };
  window.addEventListener('trmnl:terminalize:stats', fit);
  window.addEventListener('load', () => { if (window.TRMNL_PLUGINS_READY) fit(); }, { once: true });
  if (window.TRMNL_PLUGINS_READY) fit();
})();
</script>`

/**
 * This week's best fish at the angler's water: the trophy and water, the angler's rank and best, then each row's
 * name and weight. The heading names the water ("This week at River Bend") and may take two lines in a narrow
 * column, since the water is the point of it. Each row is itself the label, so an inverted own row keeps its text white (a `.label` child would
 * set its own colour), as Desk Crawler's board does. The OG shows the short names, except where the board spans the
 * whole view (`wide`, template v15) and a full name fits.
 * Template v28 (D244): the week ranks rarest first, so each row shows its fish's rarity gem before the weight, and the
 * fish's name where the row has room (`fish`, and always on the X); the OG's landscape board beside the scene shows
 * the gem alone, since the name there cut the anglers' names to nothing.
 */
const board = (rows: number, wide = false, fish = wide) =>
  `{% if board %}<div class="no-shrink flex flex--col gap--xsmall w--full" data-board="true" data-give-way="-1">` +
  `<div class="flex flex--row flex--center-y gap--[3px] w--full"><img class="${ICON}" src="{{ m_trophy }}" alt=""><span class="${LABEL} grow w--min-0" data-clamp="2">{{ board.label | escape }}</span></div>` +
  `<span class="${LABEL} w--full" data-clamp="1">{{ board.rank_label | escape }}</span>` +
  `{% for row in board.rows limit:${rows} %}<div class="${LABEL} flex flex--row flex--between flex--center-y gap--small w--full{% if row.own %} label--inverted{% endif %}"{% if row.own %}${frameInk('bg-blue')}{% endif %} data-rank-row="{{ row.rank }}"><span class="grow w--min-0" data-clamp="1">{{ row.rank }}. ${wide ? '{{ row.name | escape }}' : '<span class="lg:hidden">{{ row.name_short | default: row.name | escape }}</span><span class="hidden lg:inline">{{ row.name | escape }}</span>'}</span><span class="no-shrink flex flex--row flex--center-y gap--[3px]">${gem}${fish ? '<span>{{ row.fish | escape }}</span>' : '<span class="hidden lg:inline">{{ row.fish | escape }}</span>'}<span>{{ row.weight_label }}</span></span></div>{% endfor %}</div>{% endif %}`

/**
 * The twelve-hour recap as Desk Crawler's ribbon: a rule, then its name in bold and each fact behind its mark. Each
 * piece is unbreakable, so a narrow column wraps between facts rather than inside one. A spacer ahead of it holds it
 * at the foot of the layout.
 */
const recap = () =>
  `{% if recap_items %}<div class="no-shrink stretch-x" data-recap="true" data-give-way="0"><div class="border--h-30 stretch-x"></div>` +
  `<div class="pt--2 flex flex--row flex--wrap flex--left flex--center-y gap--small stretch-x"><span class="${LABEL} text--bold no-shrink">${L('last_12_hours')}</span>` +
  `{% for item in recap_items %}{% case item.k %}{% when "best" %}{% assign m_recap = m_trophy %}{% when "got_away" %}{% assign m_recap = m_got_away %}{% else %}{% assign m_recap = m_catch %}{% endcase %}` +
  `<div class="flex flex--row flex--center-y gap--[3px] no-shrink" data-recap-item="{{ item.k }}"><img class="${ICON}" src="{{ m_recap }}" alt=""><span class="${LABEL}">{{ item.text | escape }}</span></div>{% endfor %}</div></div>{% endif %}`

/**
 * The newest fish among the stories shown: its sprite beside its name and weight, "Released" when the cooler was full.
 * Only the layouts with room for it show it (the X, and the full portrait).
 */
const catchPanel = (og: number, x: number) =>
  `{% if newest_catch %}<div class="flex flex--row flex--left flex--center-y gap--medium stretch-x no-shrink" data-catch="true" data-give-way="-2">` +
  `{% if newest_catch.fish_base != "" %}<div class="no-shrink"><img class="image lg:hidden"${FRAME_HIDE} src="{{ newest_catch.fish_base }}/${og}.png" alt="">${frameArt(`{{ newest_catch.fish_base }}/${og * 2}-6a.png`, `image w--[${FISH_LARGE.width * og}px] h--[${FISH_LARGE.height * og}px]`)}<img class="image hidden lg:block" src="{{ newest_catch.fish_base }}/${x}.png" alt=""></div>{% endif %}` +
  `<div class="flex flex--col flex--left gap--xsmall grow w--min-0"><span class="${LABEL}">{% if newest_catch.released %}${L('released')}{% else %}${L('newest_catch')}{% endif %}</span>` +
  `<span class="title title--small">{{ newest_catch.name | escape }}</span>{% if newest_catch.weight_label %}<span class="${LABEL}">{{ newest_catch.weight_label }}</span>{% endif %}</div></div>{% endif %}`

/**
 * P48: a new badge, held for six hours. `panel` is the full layouts' block: the badge (`og`/`x` its scales) beside the
 * inverted tag, the name and "+2 more"; otherwise one line with the badge at `og`/`x`, the tag and the name.
 */
const badge = (og: number, x: number, panel: boolean) =>
  `{% if badge %}<div class="flex flex--row flex--left flex--center-y ${panel ? 'gap--medium' : 'gap--small'} stretch-x no-shrink" data-badge="true" data-give-way="${panel ? -0.5 : 2.5}">` +
  `{% if badge.base != "" %}<div class="no-shrink"><img class="image lg:hidden"${FRAME_HIDE} src="{{ badge.base }}/${og}.png" alt="">${frameArt(`{{ badge.base }}/${og * 2}-6a.png`, `image w--[${BADGE_SIZE * og}px] h--[${BADGE_SIZE * og}px]`)}<img class="image hidden lg:block" src="{{ badge.base }}/${x}.png" alt=""></div>{% endif %}` +
  (panel
    ? `<div class="flex flex--col flex--left gap--xsmall grow w--min-0"><div class="flex flex--row"><span class="${LABEL} label--inverted"${frameInk('bg-blue')}>{{ badge.label | escape }}</span></div>` +
      `<span class="title title--small" data-clamp="2">{{ badge.name | escape }}</span>{% if badge.more_label %}<span class="${LABEL}">{{ badge.more_label | escape }}</span>{% endif %}</div></div>{% endif %}`
    : `<div class="flex flex--row flex--wrap flex--left flex--center-y gap--xsmall grow w--min-0"><span class="${LABEL} label--inverted w--min-0"${frameInk('bg-blue')} data-clamp="1">{{ badge.label | escape }}</span><span class="${LABEL} text--bold w--min-0" data-clamp="1">{{ badge.name | escape }}{% if badge.more_label %} {{ badge.more_label | escape }}{% endif %}</span></div></div>{% endif %}`)

/**
 * Before activation: what to do next and the code to the companion. Template v15: where there is room the scene of the
 * first water heads it (the payload sends one before activation), so the first screen a new player or a reviewer sees
 * already shows the game; the code and the words sit beside each other (`row`) or stacked (`col`) below it.
 */
const welcome = ({ art = '', arrange, qrOg, qrX, small = false }: { art?: string; arrange: 'row' | 'col'; qrOg: number; qrX: number; small?: boolean }) => `
  <div class="flex flex--col flex--center-x flex--center-y gap--medium stretch-x grow" data-welcome="true">${art}
    <div class="flex flex--${arrange} flex--center-x flex--center-y gap--medium stretch-x">
      ${qr(qrOg, qrX)}
      <div class="flex flex--col flex--center-x gap--xsmall w--min-0">
        <span class="${small ? 'title title--small' : 'title'} lg:title--large text--center">{% if status == "pending" %}{% assign ready_name = alias | escape %}{{ labels.ready | default: "${en.device.labels.ready}" | replace: "%name%", ready_name }}{% elsif data_state == "service_paused" %}${L('back_soon')}{% else %}${L('finish_setup')}{% endif %}</span>
        <span class="label lg:title--small text--center" data-clamp="3">{% if status == "pending" %}${L('save_plugin')}{% else %}{{ attention | escape }}{% endif %}</span>
        <span class="label lg:title--small">trmnlgames.com</span>
      </div>
    </div>
  </div>`

const ready = (body: string, before: string) => `{% if status == "unlinked" or status == "pending" %}${before}{% else %}${body}{% endif %}`

/** The full header: name and title; where and when; the counters; the code in the corner, its caption beside it if `beside`. */
const header = (qrOg: number, qrX: number, beside = false) => `
    <div class="no-shrink flex flex--row flex--between flex--top gap--small stretch-x">
      <div class="flex flex--col flex--left gap--xsmall grow w--min-0">
        <div class="flex flex--row flex--wrap flex--left flex--center-y gap--small stretch-x" data-name-row="true">${nameLine()}</div>
        ${statusRow()}
        ${company}
        ${counters()}
      </div>
      ${qr(qrOg, qrX, beside)}
    </div>`

/**
 * Template v15: the X's header code is drawn at 3x rather than 4x (still larger on the glass than the OG's 2x), so it
 * no longer stands far taller than the three lines beside it and leaves a band of white above the scene.
 */
const full = oriented(
  'layout layout--col layout--top layout--stretch-x gap--small lg:gap--large',
  ready(`${header(2, 3, true)}
    <div class="lg:hidden no-shrink stretch-x">{% if board %}<div class="flex flex--row flex--top gap--medium stretch-x">${scene([144, 4], [144, 4], '', FRAME_BESIDE_BOARD)}<div class="grow w--min-0">${board(5, true, false)}</div></div>{% else %}${scene([156, 5], [156, 5], 'stretch-x', FRAME_WIDE)}{% endif %}</div>
    <div class="lg:hidden flex flex--col flex--left flex--top gap--small flex-auto h--min-0 w--full">${attention(1)}${badge(1, 1, false)}${goal()}${stories(16, 1, 'label lg:title--small')}</div>
    <div class="hidden lg:flex flex--col flex--left flex--top gap--medium flex-auto h--min-0 w--full">${scene([170, 6], [170, 6])}${attention(1)}{% assign board_rows = board.rows | size %}{% if board_rows >= 6 %}${badge(1, 1, false)}{% endif %}
      <div class="flex flex--row flex--stretch gap--large flex-auto h--min-0 w--full"><div class="grow w--min-0 flex flex--col flex--left gap--small">${goal()}${stories(16, 2)}</div><div class="no-shrink flex flex--col flex--left flex--top gap--medium">${board(6)}{% if attention == nil and board_rows < 6 %}{% if badge %}${badge(2, 2, true)}{% else %}${catchPanel(4, 5)}{% endif %}{% endif %}</div></div>
    </div>
    ${recap()}`, welcome({ art: scene([156, 5], [170, 6], 'stretch-x', FRAME_WIDE), arrange: 'row', qrOg: 3, qrX: 4 })),
  ready(`${header(2, 3)}
    ${scene([153, 3], [152, 5], 'stretch-x', FRAME_PORTRAIT)}
    ${attention(3)}
    ${badge(2, 3, true)}
    ${goal()}
    ${stories(16, 2, 'label')}
    ${catchPanel(3, 8)}
    ${board(6, true)}
    ${recap()}`, welcome({ art: scene([153, 3], [152, 5], 'stretch-x', FRAME_PORTRAIT), arrange: 'col', qrOg: 3, qrX: 5 })),
)

/**
 * Template v15: the attention line no longer replaces the stories in the half and quarter layouts; the stories fill
 * whatever room is left below it. Template v23: the X's landscape scene is the OG's 120 stage at 4x, a third taller
 * than v15's 168 at 3x and a little narrower, so it no longer reads as a strip across a slot it left two-thirds empty.
 */
const halfHorizontal = oriented(
  'layout layout--row layout--left layout--stretch-y gap--medium',
  ready(`
    <div class="no-shrink flex flex--col flex--center-y gap--small">${scene([120, 3], [120, 4])}</div>
    <div class="flex flex--col flex--left gap--xsmall grow w--min-0 h--full">
      <div class="flex flex--row flex--wrap flex--left flex--center-y gap--small stretch-x">${nameLine()}</div>
      ${statusRow()}
      ${company}
      ${counters('short')}
      ${attention(1)}
      ${badge(1, 1, false)}
      ${stories(16, 1)}
    </div>
    ${qr(2, 4)}`, welcome({ arrange: 'row', qrOg: 3, qrX: 4, small: true })),
  ready(`
    <div class="flex flex--col flex--left gap--small grow w--min-0 h--full">
      <div class="flex flex--row flex--center-y gap--small stretch-x"><div class="flex flex--row flex--left flex--center-y gap--small grow w--min-0">${nameLine()}</div>${qr(2, 4)}</div>
      ${scene([220, 2], [185, 4])}
      ${statusRow()}
      ${company}
      ${counters()}
      ${attention()}
      ${badge(1, 1, false)}
      ${stories(16, 2)}
    </div>`, welcome({ art: scene([220, 2], [185, 4]), arrange: 'row', qrOg: 2, qrX: 4, small: true })),
)

const halfVertical = oriented(
  'layout layout--col layout--top layout--stretch-x gap--small',
  ready(`
    ${header(2, 2)}
    ${scene([182, 2], [161, 3])}
    ${attention()}
    ${badge(1, 1, false)}
    ${goal()}
    ${stories(16, 2)}
    ${recap()}`, welcome({ art: scene([182, 2], [161, 3]), arrange: 'col', qrOg: 3, qrX: 5 })),
  ready(`
    <div class="no-shrink flex flex--row flex--left flex--center-y gap--small stretch-x">${nameLine('title title--small')}</div>
    ${scene([205, 1], [177, 2])}
    ${statusRow()}
    ${company}
    ${counters('short')}
    ${attention(3)}
    ${badge(1, 1, false)}
    ${stories(16, 3, 'description')}
    ${board(5)}
    <div class="no-shrink flex flex--row flex--center-x stretch-x">${qr(2, 4, true)}</div>`, welcome({ art: scene([205, 1], [177, 2]), arrange: 'col', qrOg: 3, qrX: 5 })),
  true,
)

const quadrant = oriented(
  'layout layout--col layout--top layout--stretch-x gap--small',
  ready(`
    <div class="no-shrink flex flex--row flex--top gap--small stretch-x">
      <div class="flex flex--col flex--left gap--xsmall grow w--min-0">
        <div class="flex flex--row flex--left flex--center-y gap--small stretch-x">${nameLine('title title--small')}</div>
        ${statusRow(false)}
        ${counters('compact')}
      </div>
      ${qr(2, 3)}
    </div>
    ${attention(2)}
    ${badge(1, 1, false)}
    ${stories(16, 2)}`, welcome({ arrange: 'row', qrOg: 2, qrX: 3, small: true })),
  ready(`
    <div class="no-shrink flex flex--row flex--left flex--center-y gap--small stretch-x">${nameLine('title title--small')}</div>
    ${statusRow(false)}
    ${counters('compact')}
    ${attention(3)}
    ${badge(1, 1, false)}
    ${stories(16, 3, 'description')}
    <div class="no-shrink flex flex--row flex--center-x stretch-x">${qr(2, 4, true)}</div>`, welcome({ arrange: 'col', qrOg: 2, qrX: 3, small: true })),
  true,
)

export const screenMarkup = {
  markup: shownArtOnly(FRAME_STYLE + full),
  markup_half_horizontal: shownArtOnly(halfHorizontal),
  markup_half_vertical: shownArtOnly(halfVertical),
  markup_quadrant: shownArtOnly(quadrant),
} as const
