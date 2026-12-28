// What a choice is worth over the next weeks, and the one suggestion in the weekly report.
// It plays the real rules on a copy, so it cannot promise what the street will not do.
import { economy } from './sdk.js'
import { HOUSES, LEVELS_UP, MONTH, PROJECTS, TRADES, YEAR } from './data.js'
import { LANES, moodNext, PITCHES, reachable, SPOTS, trade, weekOf, yours } from './town.js'
import { costOf, keeps, market, rentOf, whyNot, worth } from './rules.js'

// The state after a choice. Rules replace what they change, so a shallow copy is enough.
export const after = (s, choice) => market.step({ ...s }, [choice])

// Your profit in one coming week: five weekdays, two weekend days and the houses, less rent and wages.
export function weekNet(s, week = weekOf(s)) {
  const own = rows => rows.reduce((n, r) => n + (r.owner === 'you' ? r.coins : 0), 0), from = week * 7
  let costs = -s.houses.reduce((n, who, i) => n + (who === 'you' ? HOUSES[i].pays : 0), 0)
  for (const shop of yours(s)) {
    costs += LEVELS_UP[shop.level].wage * 7 + economy.accrue(rentOf(s, shop.pitch), MONTH / 7, week % (MONTH / 7))
  }
  return own(trade(s, from)) * 5 + own(trade(s, from + 5)) * 2 - costs
}
// The same, a few weeks on, when stalls are better known and the town has warmed or cooled. Expects plain weather that far ahead.
export function laterNet(s, weeks) {
  const shops = Object.fromEntries(Object.entries(s.shops).map(([id, x]) => [id, { ...x, weeks: x.weeks + weeks }]))
  const then = { ...s, shops }
  for (let w = 0; w < weeks; w++) then.mood = moodNext(then)
  return weekNet(then, weekOf(s) + weeks)
}

// Every decision that makes sense to compare right now.
export function options(s) {
  const mine = new Set(yours(s).map(x => x.pitch)), list = []
  for (const { id: pitch } of PITCHES) {
    if (mine.has(pitch)) list.push({ type: 'upgrade', args: { pitch } }, { type: 'close', args: { pitch } }, ...[-1, 0, 1].map(price => ({ type: 'price', args: { pitch, price } })))
    else for (const trade of Object.keys(TRADES)) list.push({ type: 'open', args: { pitch, trade } })
    list.push({ type: 'deed', args: { pitch } })
  }
  for (const what of Object.keys(PROJECTS)) if (PROJECTS[what].spot) SPOTS.forEach((_, spot) => list.push({ type: 'build', args: { what, spot } })); else list.push({ type: 'build', args: { what } })
  HOUSES.forEach((_, house) => list.push({ type: 'house', args: { house } }))
  return list
}

const outlook = (s, weeks) => [0, Math.floor(weeks / 2), weeks - 1].reduce((n, w) => n + laterNet(s, w), 0) / 3 * weeks
// The street as it is, without what the player cannot know. Every choice is held against this one picture.
export function standing(s, weeks) {
  const known = market.conceal({ ...s })
  return { known, coins: outlook(known, weeks) }
}
// Coins gained over the next `weeks`, before the cost. Looks at now, the middle and the end of that time.
export const gain = (s, choice, weeks = 6, now = standing(s, weeks)) => Math.round(outlook(after(now.known, choice), weeks) - now.coins)
// A lane earns nothing by itself. It is worth the best stall on the pitches it opens.
export function laneGain(s, what, weeks) {
  const then = after({ ...s }, { type: 'build', args: { what } }), now = standing(then, weeks), found = PITCHES.filter(p => !reachable(s, p.id) && reachable(then, p.id))
  return Math.max(...found.flatMap(p => Object.keys(TRADES).map(trade => ({ type: 'open', args: { pitch: p.id, trade } }))).filter(c => !whyNot(then, c)).map(c => gain(then, c, weeks, now) - costOf(then, c) + keeps(then, c)), -Infinity)
}

// What you are worth after some weeks, played day by day with no visitors and only the plans you know of.
function played(s, weeks, choice) {
  const x = market.conceal({ ...s }), end = s.day + weeks * 7
  if (choice) market.step(x, [choice])
  while (x.day < end && !x.result) market.step(x, [])
  return worth(x)
}
// The best thing to do with the coins at hand, or null when nothing pays for itself in time.
// A quick look ranks all choices, then the best few are played out, and one has to make you richer to be named.
export function suggest(s) {
  const weeks = Math.min(8, s.free ? 8 : YEAR - weekOf(s))
  if (weeks < 2 || s.event || s.result) return null
  const now = standing(s, weeks), wait = played(s, weeks), list = []
  // A stall that a rival has plans for needs an answer first. The panel says which.
  const marked = Object.values(s.rivals).flatMap(r => r.plan ? [r.plan.pitch] : [])
  for (const choice of options(s)) {
    const { pitch, what } = choice.args
    if (pitch !== undefined && marked.includes(pitch) || whyNot(s, choice)) continue
    const coins = (LANES[what] ? laneGain(s, what, weeks) : gain(s, choice, weeks, now)) + keeps(s, choice) - costOf(s, choice)
    if (coins > 40) list.push({ ...choice, cost: costOf(s, choice), coins, weeks })
  }
  // Pitches and houses only keep money safe, so they come after everything that makes the market grow.
  const safe = c => c.type === 'deed' || c.type === 'house'
  for (const idea of list.sort((a, b) => safe(a) - safe(b) || b.coins - a.coins).slice(0, 5)) {
    // A lane pays only with a stall on it, so its number stays the quick look.
    const coins = LANES[idea.args.what] ? Math.round(idea.coins) : played(s, weeks, idea) - wait
    if (coins > 40) return { ...idea, coins }
  }
  return null
}
