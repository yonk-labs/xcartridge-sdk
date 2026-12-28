// How the street earns: where the stalls stand, who walks past, and why a stall sells what it sells.
// Pure functions. The day itself, the preview on a button and the people on the screen all use them.
import { city } from './sdk.js'
import { FAIRS, FASHION, LEVELS_UP, NEIGHBOURS, PROJECTS, SEASON, SEASON_CROWD, SKIES, TRADES, YEAR } from './data.js'

export const W = 7, H = 5
export const TOWN_GATE = { x: 0, y: 2 }, RIVER_GATE = { x: 6, y: 2 }
// Rent is for a month of 28 days. Pitches near the town gate cost more.
export const PITCHES = [
  [1, 1, 340], [1, 3, 340], [3, 1, 270], [3, 3, 270], [5, 1, 190], [5, 3, 190],
  [1, 0, 150], [3, 0, 150], [3, 4, 130], [5, 4, 130],
].map(([x, y, rent], id) => ({ id, x, y, rent }))
export const SPOTS = [{ x: 2, y: 3 }, { x: 4, y: 1 }, { x: 6, y: 3 }]
// Houses only need a place in the picture, so theirs may lie between two tiles.
export const HOUSE_AT = [{ x: 0, y: 0 }, { x: 4.5, y: 0 }, { x: 6, y: 0 }, { x: 0, y: 4 }, { x: 1.5, y: 4 }, { x: 6, y: 4 }]
export const LANES = { north: [{ x: 2, y: 1 }, { x: 2, y: 0 }], south: [{ x: 4, y: 3 }, { x: 4, y: 4 }] }

export const weekOf = s => Math.floor(s.day / 7)
export const seasonAt = week => Math.floor((week % YEAR) / SEASON)
export const seasonOf = s => seasonAt(weekOf(s))
export const fairAt = (s, week) => FAIRS[s.fairs.indexOf(week % YEAR)]
export const skyAt = (s, week) => s.weather[week % YEAR]
export const shopAt = (s, pitch) => { const b = city.buildingAt(s.grid, PITCHES[pitch]); return b ? s.shops[b.id] : undefined }
export const spotOf = (s, spot) => city.buildingAt(s.grid, SPOTS[spot])?.kind
const apart = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

// Walking distance only changes when a lane is paved, so the four possible answers are kept.
const walks = new Map()
function walk(s) {
  const key = !!s.built.north + 2 * !!s.built.south
  if (!walks.has(key)) walks.set(key, [TOWN_GATE, RIVER_GATE].map(gate => {
    const steps = city.walkingDistance(s.grid, [gate])
    return PITCHES.map(p => city.frontageDistance(s.grid, steps, { anchor: p, w: 1, h: 1 }))
  }))
  return walks.get(key)
}
// Steps from each gate to the front of a pitch. -1 means no road reaches it.
export const stepsTo = (s, pitch) => walk(s).map(list => list[pitch])
export const reachable = (s, pitch) => walk(s)[0][pitch] >= 0
// The share of a gate's crowd that still walks past after so many steps.
export const passing = (s, steps) => steps < 0 ? 0 : Math.max(0.2, 1 - (s.built.stones ? 0.06 : 0.11) * (steps - 1))

// Everybody who comes through each gate on one day, with the reasons.
export function crowd(s, day = s.day) {
  const week = Math.floor(day / 7), season = seasonAt(week), sky = SKIES[skyAt(s, week)], fair = fairAt(s, week), weekend = day % 7 > 4
  const why = [
    [Math.abs(s.mood - 50) < 3 ? 'Town mood' : s.mood > 50 ? 'Happy town' : 'Unhappy town', 0.55 + s.mood * 0.009],
    [['Spring', 'Summer visitors', 'Autumn', 'Short winter days'][season], SEASON_CROWD[season]],
    [sky.name + ' week', sky.crowd],
  ]
  if (weekend) why.push(['Weekend', s.built.puppets ? 1.15 * PROJECTS.puppets.weekend : 1.15])
  if (fair) why.push([fair.name, fair.crowd])
  if (s.built.lamps) why.push(['Street lamps', PROJECTS.lamps.evening[season] * (fair?.lamps ?? 1)])
  for (const b of s.boons) if (b.crowd && day < b.until) why.push([b.name, b.crowd])
  const all = why.reduce((n, [, times]) => n * times, 1)
  return { why, gates: [88 * all, s.built.gate ? 62 * all * (fair?.river ?? 1) : 0] }
}

// Which stall of a trade people prefer: the better one, then the cheaper one, then the nearer one.
const pull = (shop, steps) => shop.level * 3 - shop.price * 2 - steps
const strength = [1, 0.5, 0.3, 0.2]

// Every open stall today: customers, coins and the reasons. `why` holds [words, times] pairs.
export function trade(s, day = s.day) {
  const week = Math.floor(day / 7), season = seasonAt(week), weekend = day % 7 > 4 ? 1 : 0
  const sky = SKIES[skyAt(s, week)], skyName = sky.name + ' week', fair = fairAt(s, week), { gates } = crowd(s, day), far = walk(s)
  const shops = Object.values(s.shops), things = SPOTS.flatMap((at, i) => { const kind = spotOf(s, i); return kind ? [{ kind, at }] : [] })
  return shops.map(shop => {
    const at = PITCHES[shop.pitch], t = TRADES[shop.trade], why = []
    // Each gate brings its own crowd, and at each gate the best stall of a trade keeps its custom.
    let passers = 0, most = 0, rivals = 0
    gates.forEach((people, g) => {
      const steps = far[g][shop.pitch], mine = pull(shop, steps)
      const better = shops.filter(o => o !== shop && o.trade === shop.trade && (pull(o, far[g][o.pitch]) - mine || shop.id - o.id) > 0).length
      const here = people * passing(s, steps)
      most += here
      passers += here * strength[Math.min(3, better)]
      rivals = Math.max(rivals, better)
    })
    const share = most ? passers / most : 1
    // Reasons that scale everything, then smaller ones that add up instead of multiplying each other.
    let times = 1, extra = 1
    const scale = (words, n) => { if (n && n !== 1) { why.push([words, n]); times *= n } }
    const add = (words, n) => { if (n && n !== 1) { why.push([words, n]); extra += n - 1 } }
    const goods = t.short.toLowerCase(), well = things.some(x => x.kind === 'well' && apart(x.at, at) < 4)
    if (share < 1) why.push([rivals > 1 ? 'Better ' + goods + ' stalls nearby' : 'A better ' + goods + ' stall nearby', share])
    scale(goods[0].toUpperCase() + goods.slice(1) + ' in ' + ['spring', 'summer', 'autumn', 'winter'][season], t.season[season])
    const mode = s.fashion[season]
    if (mode?.in.includes(shop.trade)) scale('In fashion', FASHION.in)
    if (mode?.out.includes(shop.trade)) scale('Out of fashion', FASHION.out)
    scale(skyName, well && sky.name === 'Hot' ? 1 : sky[shop.trade])
    scale(weekend ? 'Weekend' : 'Weekday', t.weekend[weekend])
    if (shop.price) scale(shop.price > 0 ? 'High prices' : 'Low prices', shop.price > 0 ? 0.56 + 0.01 * Math.min(12, shop.weeks) : 1.35)
    if (shop.owner === 'you') for (const b of s.boons) if (day < b.until && (b.pitch === shop.pitch || b.trade === shop.trade)) scale(b.name, b.low && shop.price < 0 ? b.low : b.times)
    if (fair) add(fair.name + ' goods', fair.stars[shop.trade])
    add('Its name in town', 1 + t.fame * Math.min(12, shop.weeks) / 12)
    add(LEVELS_UP[shop.level].name, LEVELS_UP[shop.level].custom)
    for (const [who, by, n] of NEIGHBOURS) if (who === shop.trade && shops.some(o => o.trade === by && apart(PITCHES[o.pitch], at) < 3)) add((n > 1 ? 'Likes the ' : 'Dislikes the ') + TRADES[by].name.toLowerCase() + ' next door', n)
    if (shop.trade === 'tea') { const n = shops.filter(o => o !== shop && apart(PITCHES[o.pitch], at) < 3).length; if (n) add(n + (n > 1 ? ' stalls' : ' stall') + ' close by', 1 + 0.12 * n) }
    if (shop.trade === 'fish' && s.built.gate && far[1][shop.pitch] < 4) add('Fresh from the river', 1.35)
    for (const { kind, at: spot } of things) if (apart(spot, at) < 4) { const p = PROJECTS[kind]; add(p.name + ' close by', p.near * (p[shop.trade] ?? p.shade?.[shop.trade] ?? 1)) }
    // A known stall is worth a walk, so part of its custom does not depend on the pitch.
    const visits = passers * (1 - t.loyal) + (gates[0] + gates[1] * 0.5) * 0.75 * share * t.loyal
    const wanted = Math.round(visits * t.buys / 100 * times * Math.max(0.2, extra)), customers = Math.min(wanted, LEVELS_UP[shop.level].serves)
    return { id: shop.id, pitch: shop.pitch, owner: shop.owner, why, passers: Math.round(most), customers, missed: wanted - customers, coins: Math.round(customers * t.spend * (1 + shop.price * 0.25)) }
  })
}

// Where the mood of the town is heading, and what pushes it.
export function moodGoal(s) {
  const mine = Object.values(s.shops).filter(x => x.owner === 'you'), kinds = new Set(Object.values(s.shops).map(x => x.trade)).size
  const empty = PITCHES.filter(p => reachable(s, p.id) && !shopAt(s, p.id)).length
  const why = [['A market street', 30], [kinds + ' different trades', kinds * 4]]
  for (const [id, p] of Object.entries(PROJECTS)) if (s.built[id] && p.mood) why.push([p.name, p.mood])
  const low = mine.filter(x => x.price < 0).length, high = mine.filter(x => x.price > 0).length
  if (low) why.push(['Low prices', low * 2])
  if (high) why.push(['High prices', -6 * high])
  if (empty) why.push(['Empty pitches', -2 * empty])
  return { why, to: Math.max(5, Math.min(100, why.reduce((n, [, x]) => n + x, 0))) }
}

// The mood a week later: a few points towards its goal.
export function moodNext(s) {
  const drift = moodGoal(s).to - s.mood
  return s.mood + Math.sign(drift) * Math.min(4, Math.ceil(Math.abs(drift) / 5))
}

// ---- Stalls come and go ----
export function openStall(s, pitch, trade, owner) {
  const built = city.construct({ grid: s.grid, cash: 0 }, PITCHES[pitch], { type: 'building', def: { kind: trade, w: 1, h: 1, cost: 0, touchRoad: true } })
  if (!built.ok) throw Error('That pitch is not free')
  s.grid = built.state.grid
  const { id } = city.buildingAt(s.grid, PITCHES[pitch])
  s.shops = { ...s.shops, [id]: { id, pitch, trade, owner, level: 0, price: 0, weeks: 0, coins: 0, costs: 0, customers: 0 } }
}
export function closeStall(s, pitch) {
  const { id } = shopAt(s, pitch)
  s.grid = city.bulldoze(s.grid, PITCHES[pitch], () => undefined, 0).grid
  s.shops = Object.fromEntries(Object.entries(s.shops).filter(([key]) => +key !== id))
}
export const change = (s, pitch, more) => { const shop = shopAt(s, pitch); s.shops = { ...s.shops, [shop.id]: { ...shop, ...more } } }
export const yours = s => Object.values(s.shops).filter(x => x.owner === 'you')
