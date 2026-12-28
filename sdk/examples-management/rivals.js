// Three rivals with their own aims. Each one tells the street two weeks ahead, so there is time to answer.
import { HOUSES, HOUSE_COUNTS, LEVELS, RIVALS, TRADES } from './data.js'
import { change, closeStall, openStall, passing, PITCHES, reachable, seasonOf, shopAt, stepsTo, trade, weekOf, yours } from './town.js'

const stallsOf = (s, who) => Object.values(s.shops).filter(x => x.owner === who)
const free = s => PITCHES.filter(p => reachable(s, p.id) && !shopAt(s, p.id) && !s.deeds.includes(p.id))
const busy = (s, p) => { const [town, river] = stepsTo(s, p.id); return passing(s, town) + (s.built.gate ? 0.85 * passing(s, river) : 0) }
const best = (list, score) => list.reduce((a, b) => a === undefined || score(b) > score(a) ? b : a, undefined)
// Your stall that took the most on this kind of day.
export function topStall(s) {
  const took = new Map(trade(s).map(row => [row.pitch, row.coins]))
  return best(yours(s), shop => took.get(shop.pitch))
}

// What this rival wants next. Undefined when there is nothing to do.
function plan(s, who) {
  const mine = stallsOf(s, who), open = free(s), top = topStall(s), moves = s.rivals[who].moves
  const goods = best(RIVALS[who].trades, t => TRADES[t].season[seasonOf(s)] - Object.values(s.shops).filter(x => x.trade === t).length * 0.4)
  const take = (list, score, sells = goods) => list.length ? { kind: 'take', pitch: best(list, score).id, trade: sells } : undefined
  const grow = () => { const weak = mine.find(x => x.level < 2); return weak && { kind: 'grow', pitch: weak.pitch, trade: weak.trade } }
  const poach = () => { const strong = best(yours(s).filter(x => x.level), x => x.level * 10 + x.weeks); return strong && { kind: 'poach', pitch: strong.pitch, trade: strong.trade } }
  const room = mine.length < LEVELS[s.level].hold
  // In the second half of the year they also want houses, cheapest first.
  const wanted = s.houses.findIndex((owner, i) => !owner && !Object.values(s.rivals).some(r => r.plan?.house === i))
  if (weekOf(s) >= 22 && wanted >= 0 && moves % 2 && s.rivals[who].worth > HOUSES[wanted].cost * 2) return { kind: 'house', house: wanted }
  // Corvin takes a free pitch first. Later he offers your landlord more for one you only rent.
  if (who === 'merchant') {
    const rented = best(yours(s).filter(x => !s.deeds.includes(x.pitch)), x => busy(s, PITCHES[x.pitch]))
    return room && take(open, p => busy(s, p)) || weekOf(s) > 10 && room && rented && { kind: 'outbid', pitch: rented.pitch, trade: goods } || grow()
  }
  if (who === 'fishwife') return (moves % 2 ? poach() : undefined) || room && take(open, p => p.x * 10 + busy(s, p)) || poach() || grow()
  return moves % 2 && room && top && take(open, p => busy(s, p), top.trade) || top && { kind: 'undercut', pitch: top.pitch, trade: top.trade } || undefined
}

const houseName = i => HOUSES[i].name.replace(/^The/, 'the')
const times = n => n === 1 ? 'next week' : 'in ' + n + ' weeks'
export function planText(s, who) {
  const p = s.rivals[who].plan, { name } = RIVALS[who]
  if (!p) return ''
  if (p.kind === 'house') return `${name} buys ${houseName(p.house)} ${times(p.due - weekOf(s))}.`
  const goods = TRADES[p.trade].short.toLowerCase(), when = times(p.due - weekOf(s))
  return { take: `${name} opens a ${TRADES[p.trade].name.toLowerCase()} on pitch ${p.pitch + 1} ${when}.`, grow: `${name} makes the stall on pitch ${p.pitch + 1} bigger ${when}.`,
    poach: `${name} hires hands away from your ${TRADES[p.trade].name.toLowerCase()} ${when}. It would lose one size.`, outbid: `${name} offers your landlord more for pitch ${p.pitch + 1}. You lose the pitch ${when}.`, undercut: `${name} sells cheap ${goods} at the gates for 4 weeks, from ${when.replace('in ', '')}${when.startsWith('in') ? ' from now' : ''}.` }[p.kind]
}
// The ways to stop it that the rules really have, besides paying.
export const answerText = p => ({ outbid: 'Buy the pitch. Nobody can outbid an owner.', house: 'Buy the house first.', take: 'Rent or buy the pitch first.', grow: 'Keep your own stall bigger or cheaper.', poach: 'Buy the pitch, or keep the town mood at 70 or more.',
  undercut: 'Set low prices there. Then you lose 8% and not 45%.' })[p.kind]
export const settleCost = (s, who) => Math.round((50 + weekOf(s) * 7) * (1 + 0.3 * s.rivals[who].paid) / 5) * 5

function carryOut(s, who, p) {
  const { name } = RIVALS[who], shop = p.kind === 'house' ? undefined : shopAt(s, p.pitch), goods = TRADES[p.trade]
  if (p.kind === 'house') {
    if (s.houses[p.house]) return `${name} came too late for ${houseName(p.house)}.`
    s.houses = s.houses.map((owner, i) => i === p.house ? who : owner)
    s.rivals[who].worth += Math.round(HOUSES[p.house].cost * (HOUSE_COUNTS - 1))
    return `${name} bought ${houseName(p.house)}.`
  }
  if (p.kind === 'take') {
    if (shop || s.deeds.includes(p.pitch)) return `${name} wanted pitch ${p.pitch + 1}, but it was not free. The plan is off.`
    openStall(s, p.pitch, p.trade, who)
    return `${name} opened a ${goods.name.toLowerCase()} on pitch ${p.pitch + 1}.`
  }
  if (p.kind === 'outbid') {
    if (s.deeds.includes(p.pitch)) return `${name} found that pitch ${p.pitch + 1} is yours for good.`
    if (shop && shop.owner !== 'you') return ''
    if (shop) closeStall(s, p.pitch)
    openStall(s, p.pitch, p.trade, who)
    return `${name} paid your landlord more and has pitch ${p.pitch + 1} now.`
  }
  if (p.kind === 'grow') {
    if (shop?.owner !== who) return ''
    change(s, p.pitch, { level: shop.level + 1 })
    return `${name}'s ${goods.name.toLowerCase()} is bigger now.`
  }
  if (p.kind === 'poach') {
    if (shop?.owner !== 'you' || !shop.level) return `${name} found nobody to hire away.`
    if (s.deeds.includes(p.pitch) || s.mood >= 70) return `${name} tried to hire your people away. They like it here and stayed.`
    change(s, p.pitch, { level: shop.level - 1 })
    return `${name} hired people away from your ${goods.name.toLowerCase()}. It is one size smaller.`
  }
  if (!yours(s).some(x => x.trade === p.trade)) return `${name} had nobody left to undercut.`
  s.boons = [...s.boons, { name: 'Fenwick undercuts you', trade: p.trade, times: 0.55, low: 0.92, until: s.day + 28 }]
  return `${name} sells cheap ${goods.short.toLowerCase()} at the gates for 4 weeks.`
}

// Runs at the start of a week. Returns lines of news.
export function rivalWeek(s) {
  const news = [], week = weekOf(s), { pace, gap } = LEVELS[s.level]
  s.rivals = { ...s.rivals }
  for (const who of Object.keys(RIVALS)) {
    const r = s.rivals[who] = { ...s.rivals[who] }
    r.worth += Math.round(pace * r.flair * (0.6 + Math.min(week, 48) / 24))
    if (r.plan && week >= r.plan.due) {
      const line = carryOut(s, who, r.plan)
      if (line) news.push(line)
      r.plan = null
      r.next = week + gap
      r.moves++
    }
    // A preview never shows a plan that was not announced yet.
    if (!r.plan && week >= r.next && !s.quiet) {
      const next = plan(s, who)
      if (next) { r.plan = { ...next, due: week + 2 }; news.push(planText(s, who)) } else r.next = week + 2
    }
  }
  return news
}
