// The year on Cobble Row: what the player may decide, and what a day and a week do.
// No DOM and no clock here, so the screen, the tests and runtime.forecast all run exactly the same code.
import { city, economy, runtime } from './sdk.js'
import { CRIER, EVENTS, EVENT_SCALE, FAIRS, GOALS, GOAL_PRIZE, HOUSES, HOUSE_COUNTS, LAST_DAY, LEVELS, LEVELS_UP, MONTH, PROJECTS, RIVALS, SEASON_CROWD, SKY_ODDS, TRADES, YEAR } from './data.js'
import { change, closeStall, crowd, H, LANES, moodNext, openStall, PITCHES, reachable, RIVER_GATE, seasonAt, seasonOf, shopAt, SPOTS, spotOf, trade, W, weekOf, yours } from './town.js'
import { rivalWeek, settleCost, topStall } from './rivals.js'

const round5 = n => Math.round(n / 5) * 5
// One luck stream per purpose and day. Nothing drawn here changes what is drawn elsewhere.
const luck = (s, ...what) => runtime.streamRng(s.seed, ...what, s.day)
const boonTimes = (s, key) => s.boons.reduce((n, b) => b[key] && s.day < b.until ? n * b[key] : n, 1)

export const rentOf = (s, pitch) => s.deeds.includes(pitch) ? 0 : Math.round(PITCHES[pitch].rent * LEVELS[s.level].rent * s.rentUp * boonTimes(s, 'rent'))
export const deedPrice = (s, pitch) => round5(PITCHES[pitch].rent * 8 * (1 + 0.08 * Math.min(3, Math.floor(weekOf(s) / 12))))
export const upgradeCost = shop => shop.level < 2 ? round5(TRADES[shop.trade].fit * LEVELS_UP[shop.level + 1].cost) : 0
// What went into a stall so far: the fit-out and each size.
const paidFor = shop => round5(TRADES[shop.trade].fit * (1 + LEVELS_UP.slice(1, shop.level + 1).reduce((n, l) => n + l.cost, 0)))
export const resale = shop => round5(paidFor(shop) * 0.4)
export const crierCost = s => CRIER.cost + CRIER.more * s.criers
export const houseWorth = i => round5(HOUSES[i].cost * HOUSE_COUNTS)
export const worth = s => s.cash + s.houses.reduce((n, who, i) => n + (who === 'you' ? houseWorth(i) : 0), 0) + s.deeds.reduce((n, p) => n + deedPrice(s, p), 0) + yours(s).reduce((n, x) => n + round5(paidFor(x) * 0.5), 0)

// The richest trader wins, so the table is the score all year.
export const table = s => [{ who: 'you', worth: worth(s) }, ...Object.entries(s.rivals).map(([who, r]) => ({ who, worth: r.worth }))].sort((a, b) => b.worth - a.worth)
export const rank = s => table(s).findIndex(row => row.who === 'you') + 1

// ---- Season targets ----
export const goalAt = (s, season) => { const g = GOALS[season][s.goals[season]]; return g.kind === 'earn' ? { ...g, n: round5(g.n * LEVELS[s.level].goal) } : g }
export function goalNow(s, goal) {
  return { earn: s.earned, trades: new Set(yours(s).map(x => x.trade)).size, mood: s.mood, fine: yours(s).filter(x => x.level).length }[goal.kind]
}

// ---- Decisions ----
export function costOf(s, { type, args }) {
  if (type === 'open') return TRADES[args.trade].fit
  if (type === 'upgrade') return upgradeCost(shopAt(s, args.pitch))
  if (type === 'close') return -resale(shopAt(s, args.pitch))
  if (type === 'build') return PROJECTS[args.what].cost
  if (type === 'deed') return deedPrice(s, args.pitch)
  if (type === 'house') return HOUSES[args.house].cost
  if (type === 'crier') return crierCost(s)
  if (type === 'settle') return settleCost(s, args.who)
  return type === 'answer' ? Math.max(0, -(eventChoice(s, args.pick).cash ?? 0)) : 0
}
// The part of a price that still counts for you at the end of the year.
export function keeps(s, { type, args }) {
  if (type === 'open' || type === 'upgrade') return round5(costOf(s, { type, args }) * 0.5)
  if (type === 'close') return -round5(paidFor(shopAt(s, args.pitch)) * 0.5)
  return type === 'deed' ? deedPrice(s, args.pitch) : type === 'house' ? houseWorth(args.house) : 0
}
const need = (s, choice) => { const cost = costOf(s, choice); return cost > 0 && s.cash < cost ? 'Needs ' + cost + ' coins' : '' }

// Why a decision is refused, in words for the button. An empty string means it is allowed.
export function whyNot(s, choice) {
  const { type } = choice, args = choice.args ?? {}
  if (type === 'begin') return s.phase === 'new' && LEVELS[args.level] ? '' : 'The year has begun'
  if (s.phase === 'new') return 'Pick a level first'
  if (type === 'stay') return s.result && !s.result.broke ? '' : 'Only after the year'
  if (s.result) return 'The year is over'
  if (type === 'answer') return !s.event ? 'Nobody is asking' : !EVENTS.find(e => e.id === s.event.id).choices[args.pick] ? 'No such answer' : need(s, choice)
  if (s.event) return 'Somebody is waiting for an answer'
  const shop = PITCHES[args.pitch] && shopAt(s, args.pitch), mine = shop?.owner === 'you'
  if (type === 'open') return !TRADES[args.trade] || !PITCHES[args.pitch] ? 'No such stall' : shop ? 'The pitch is taken' : !reachable(s, args.pitch) ? 'No lane yet' : need(s, choice)
  if (type === 'close') return mine ? '' : 'Not your stall'
  if (type === 'upgrade') return !mine ? 'Not your stall' : shop.level > 1 ? 'Already the best size' : need(s, choice)
  if (type === 'price') return !mine ? 'Not your stall' : ![-1, 0, 1].includes(args.price) || args.price === shop.price ? 'Already set' : ''
  if (type === 'deed') return !PITCHES[args.pitch] ? 'No such pitch' : s.deeds.includes(args.pitch) ? 'You own it' : shop && !mine ? 'A rival trades here' : !reachable(s, args.pitch) ? 'No lane yet' : need(s, choice)
  if (type === 'house') return !HOUSES[args.house] ? 'No such house' : s.houses[args.house] ? (s.houses[args.house] === 'you' ? 'You own it' : RIVALS[s.houses[args.house]].name + ' owns it') : need(s, choice)
  if (type === 'build') {
    const p = Object.hasOwn(PROJECTS, args.what) && PROJECTS[args.what]
    return !p ? 'No such project' : s.built[args.what] ? 'Built' : p.spot && !SPOTS[args.spot] ? 'Pick a square' : p.spot && spotOf(s, args.spot) ? 'The square is taken' : need(s, choice)
  }
  if (type === 'crier') return s.boons.some(b => b.name === CRIER.name && s.day < b.until) ? 'Still calling' : need(s, choice)
  if (type === 'settle') return !s.rivals[args.who]?.plan ? 'No plan to stop' : need(s, choice)
  return 'Not possible'
}

function choose(s, { type, args }) {
  const cost = type === 'begin' || type === 'answer' ? 0 : costOf(s, { type, args })
  s.cash -= cost
  s.other -= cost
  if (type === 'begin') {
    Object.assign(s, { phase: 'play', level: args.level, cash: LEVELS[args.level].cash })
    openStall(s, 5, 'fish', 'fishwife')
  } else if (type === 'open') openStall(s, args.pitch, args.trade, 'you')
  else if (type === 'close') closeStall(s, args.pitch)
  else if (type === 'upgrade') change(s, args.pitch, { level: shopAt(s, args.pitch).level + 1 })
  else if (type === 'price') change(s, args.pitch, { price: args.price })
  else if (type === 'deed') s.deeds = [...s.deeds, args.pitch]
  else if (type === 'house') s.houses = s.houses.map((who, i) => i === args.house ? 'you' : who)
  else if (type === 'crier') { s.criers++; s.boons = [...s.boons, { name: CRIER.name, crowd: CRIER.crowd, until: s.day + CRIER.days }] }
  else if (type === 'settle') { const r = s.rivals[args.who]; s.rivals = { ...s.rivals, [args.who]: { ...r, plan: null, paid: r.paid + 1, next: weekOf(s) + LEVELS[s.level].gap } } }
  else if (type === 'answer') answer(s, args.pick)
  else if (type === 'stay') Object.assign(s, { result: null, free: true })
  else {
    s.built = { ...s.built, [args.what]: true }
    if (LANES[args.what]) s.grid = city.constructStroke({ grid: s.grid, cash: 0 }, city.dragPath(...LANES[args.what]), { type: 'road', cost: 0 }).state.grid
    else if (PROJECTS[args.what].spot) s.grid = city.construct({ grid: s.grid, cash: 0 }, SPOTS[args.spot], { type: 'building', def: { kind: args.what, w: 1, h: 1, cost: 0 } }).state.grid
  }
}

// ---- Visitors with a question ----
// The effect of one answer, with coins at today's size. The screen writes its words from this.
export function eventChoice(s, pick) {
  const scale = EVENT_SCALE[seasonOf(s)]
  const sized = act => ({ ...act, ...(act.cash && { cash: round5(act.cash * scale) }), ...(act.rival && { rival: [act.rival[0], round5(act.rival[1] * scale)] }), ...(act.odds && { odds: [act.odds[0], sized(act.odds[1]), sized(act.odds[2])] }) })
  return sized(EVENTS.find(e => e.id === s.event.id).choices[pick][1])
}
function answer(s, pick) {
  const { id, pitch } = s.event, { name } = EVENTS.find(e => e.id === id)
  const chosen = eventChoice(s, pick)
  const won = chosen.odds && luck(s, 'odds')() < chosen.odds[0]
  const act = chosen.odds ? chosen.odds[won ? 1 : 2] : chosen
  s.event = null
  s.cash += act.cash ?? 0
  s.other += act.cash ?? 0
  s.mood = Math.max(0, Math.min(100, s.mood + (act.mood ?? 0)))
  const until = weeks => s.day + weeks * 7
  if (act.crowd) s.boons = [...s.boons, { name, crowd: act.crowd[0], until: until(act.crowd[1]) }]
  if (act.rent) s.boons = [...s.boons, { name, rent: act.rent[0], until: until(act.rent[1]) }]
  if (act.trade) s.boons = [...s.boons, { name, pitch, times: act.trade[0], until: until(act.trade[1]) }]
  if (act.weeks) change(s, pitch, { weeks: shopAt(s, pitch).weeks + act.weeks })
  const rival = (who, more) => { s.rivals = { ...s.rivals, [who]: { ...s.rivals[who], ...more } } }
  if (act.rival) rival(act.rival[0], { worth: s.rivals[act.rival[0]].worth + act.rival[1] })
  if (act.delay) rival(act.delay[0], { plan: null, next: weekOf(s) + act.delay[1] })
  if (act.lose) { const [who] = Object.entries(s.rivals).filter(([, r]) => r.plan).sort((a, b) => a[1].plan.due - b[1].plan.due)[0]; rival(who, { plan: null, next: weekOf(s) + LEVELS[s.level].gap }) }
  // What came of a gamble, for the screen.
  s.outcome = chosen.odds ? { name, won, act } : null
}
function visitor(s) {
  const week = weekOf(s), roll = luck(s, 'visitor')
  // Nobody comes twice within 24 weeks, and the first week is quiet.
  if (week < 2 || roll() > 0.55) return null
  const able = EVENTS.filter(e => week - (s.seen[e.id] ?? -99) >= 24 && week % YEAR >= (e.from ?? 0) &&
    (!e.needs || (e.needs === 'gate' ? s.built.gate : e.needs === 'stall' ? yours(s).length : Object.values(s.rivals).some(r => r.plan))))
  if (!able.length) return null
  const { id, needs } = able[Math.floor(roll() * able.length)]
  s.seen = { ...s.seen, [id]: week }
  return { id, ...(needs === 'stall' && { pitch: topStall(s).pitch }) }
}

// ---- Time ----
function openDay(s) {
  for (const row of trade(s)) {
    const shop = s.shops[row.id]
    if (shop.owner !== 'you') { s.rivals = { ...s.rivals, [shop.owner]: { ...s.rivals[shop.owner], worth: s.rivals[shop.owner].worth + Math.round(row.coins * 0.6) } }; continue }
    // accrue splits a month's rent into daily shares that add up exactly.
    const rent = economy.accrue(rentOf(s, shop.pitch), MONTH, s.day % MONTH), wages = LEVELS_UP[shop.level].wage
    s.shops = { ...s.shops, [row.id]: { ...shop, coins: shop.coins + row.coins, costs: shop.costs + rent + wages, customers: shop.customers + row.customers } }
    s.cash += row.coins - rent - wages
    s.earned += row.coins
    s.took += row.coins
    s.rent += rent
    s.wages += wages
  }
  s.houses.forEach((who, i) => {
    const pays = economy.accrue(HOUSES[i].pays, 7, s.day % 7)
    if (who === 'you') { s.cash += pays; s.let += pays } else if (who) s.rivals = { ...s.rivals, [who]: { ...s.rivals[who], worth: s.rivals[who].worth + pays } }
  })
  s.day++
  if (s.day % 7 === 0) newWeek(s)
}

function newWeek(s) {
  const week = weekOf(s), news = [], reasons = crowd(s, s.day - 7).why, before = s.report
  const stalls = yours(s).map(x => ({ pitch: x.pitch, trade: x.trade, net: x.coins - x.costs, coins: x.coins }))
  const isNew = ([words]) => !before?.why.some(([old]) => old === words)
  s.shops = Object.fromEntries(Object.entries(s.shops).map(([id, x]) => [id, { ...x, weeks: x.weeks + 1, coins: 0, costs: 0, customers: 0 }]))
  const mood = moodNext(s)
  const report = { week: week - 1, took: s.took, rent: s.rent, wages: s.wages, let: s.let, other: s.other, stalls, mood: [s.mood, mood], was: before?.took ?? null, why: reasons,
    came: reasons.filter(isNew), gone: before ? before.why.filter(([words]) => !reasons.some(([now]) => now === words)) : [], news }
  s.mood = mood
  s.took = s.rent = s.wages = s.let = s.other = 0
  if (!s.free && week % 12 === 0) endSeason(s, seasonAt(week - 1), news)
  news.push(...rivalWeek(s))
  s.boons = s.boons.filter(b => s.day < b.until)
  s.report = report
  s.outcome = null
  // Below zero at the end of a week is a warning first. A second week in a row ends the game.
  if (s.cash < 0 && s.owing) s.result = { broke: true, table: table(s) }
  s.owing = s.cash < 0
  if (s.day === LAST_DAY && !s.free && !s.result) s.result = { rank: rank(s), table: table(s) }
  if (!s.quiet && !s.result) s.event = visitor(s)
}

function endSeason(s, season, news) {
  const goal = goalAt(s, season), met = goalNow(s, goal) >= goal.n, prize = GOAL_PRIZE[season]
  s.met = [...s.met, met]
  if (met) { s.cash += prize; news.push(`Season target met. The council pays you ${prize} coins.`) }
  else if (season < 3) { s.rentUp = Math.round(s.rentUp * 112) / 100; news.push('Season target missed. The council puts all your rents up by 12%.') }
  else { s.cash -= prize; news.push(`Season target missed. The council fines you ${prize} coins.`) }
  s.earned = 0
}

export const market = {
  init(seed) {
    const rng = runtime.streamRng(seed, 'year')
    const pick = list => list[Math.floor(rng() * list.length)]
    let grid = city.newGrid(W, H)
    for (let x = 0; x < W; x++) grid = city.setRoad(grid, { x, y: RIVER_GATE.y }, true)
    return {
      v: 2, seed, phase: 'new', level: 'normal', day: 0, cash: 0, mood: 50, grid, shops: {}, deeds: [], houses: HOUSES.map(() => null), built: {}, boons: [], criers: 0, rentUp: 1,
      // The first week is always cloudy, so the first forecast is a plain one.
      weather: Array.from({ length: YEAR }, (_, week) => week ? pick(SKY_ODDS[seasonAt(week)]) : 'cloud'),
      fairs: FAIRS.map(f => f.week + Math.floor(rng() * 3)),
      fashion: SEASON_CROWD.map(() => { const list = Object.keys(TRADES), draw = () => list.splice(Math.floor(rng() * list.length), 1)[0]; return { in: [draw(), draw()], out: [draw(), draw()] } }),
      goals: GOALS.map(list => Math.floor(rng() * list.length)), met: [],
      rivals: Object.fromEntries(Object.entries(RIVALS).map(([who, r]) => [who, { worth: 500 + Math.floor(rng() * 300), next: r.first, flair: 0.85 + Math.floor(rng() * 7) * 0.05, plan: null, paid: 0, moves: 0 }])),
      event: null, outcome: null, seen: {}, earned: 0, took: 0, rent: 0, wages: 0, let: 0, other: 0, report: null, owing: false, result: null, free: false,
    }
  },
  legal: (s, choice) => !whyNot(s, choice),
  // A decision arrives as one command. A passing day arrives as no commands.
  step(s, commands) {
    if (commands.length) for (const c of commands) choose(s, { type: c.type, args: c.args ?? {} })
    // The clock waits while somebody stands at the desk, and when the year is over.
    else if (s.phase === 'play' && !s.event && !s.result) openDay(s)
    return s
  },
  project: s => s,
  encode: s => s,
  // A forecast plays these same rules on a copy. This removes what the player cannot know yet: weather after next
  // week, fashion after next season, plans nobody announced and visitors who have not come.
  conceal(s) {
    s.quiet = true
    const week = weekOf(s) % YEAR
    s.fashion = s.fashion.map((mode, i) => i === seasonAt(week) || i === (seasonAt(week) + 1) % 4 ? mode : null)
    s.weather = s.weather.map((sky, i) => i === week || i === (week + 1) % YEAR ? sky : 'cloud')
    return s
  },
  // Version 1 was a smaller game with the same id. Its saves start fresh. Anything else that does not fit throws.
  decode(raw, version = 2) {
    if (version < 2) return market.init(1)
    const s = structuredClone(raw), whole = Number.isSafeInteger, list = Array.isArray
    const ok = s && s.v === 2 && LEVELS[s.level] && ['day', 'cash', 'mood', 'earned', 'seed'].every(k => whole(s[k])) && s.day >= 0 && s.grid?.roads?.length === W * H && s.grid.occupant?.length === W * H &&
      list(s.weather) && s.weather.length === YEAR && list(s.fairs) && list(s.boons) && list(s.fashion) && list(s.deeds) && list(s.houses) && s.houses.length === HOUSES.length && list(s.goals) && list(s.met) && s.built && s.seen &&
      Object.keys(RIVALS).every(who => whole(s.rivals?.[who]?.worth)) && Object.values(s.shops ?? { bad: {} }).every(x => TRADES[x.trade] && PITCHES[x.pitch] && LEVELS_UP[x.level] && whole(x.coins)) &&
      (!s.event || EVENTS.some(e => e.id === s.event.id))
    if (!ok) throw Error('Unreadable market save')
    return s
  },
}
