// Players: how they are made, how they grow, what they are paid and what other clubs think they are worth.
import { sports } from './sdk.js'
import { POSITIONS, WEIGHTS, SKILLS, FIRST, LAST } from './data.js'

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
export const between = (rng, lo, hi) => lo + (hi - lo) * rng()
export const pick = (rng, list) => list[Math.floor(rng() * list.length)]
const TRADE_SKILLS = ['in', 'out', 'pass', 'def']
const SHAPE = { G: { in: -8, out: 6, pass: 10, def: -4 }, W: { in: 0, out: 4, pass: -4, def: 2 }, B: { in: 8, out: -18, pass: -10, def: 8 } }

export const rate = p => Math.round(TRADE_SKILLS.reduce((n, k) => n + p.skills[k] * WEIGHTS[p.position][k], 0))
export const blankStats = () => ({ games: 0, minutes: 0, pts: 0, reb: 0, ast: 0, stl: 0 })

/** Makes a player whose skills average out to `rating`. `taken` holds the family names in use. */
export function makePlayer(rng, { id, age, position, rating, potential, taken, face }) {
  let last = pick(rng, LAST)
  for (let i = 0; taken.has(last) && i < 300; i++) last = pick(rng, LAST)
  taken.add(last)
  const skills = {}
  for (const k of TRADE_SKILLS) skills[k] = rating + SHAPE[position][k] + between(rng, -9, 9)
  const p = { id, name: pick(rng, FIRST) + ' ' + last, face, age, position, skills, rating: 0, potential: 0, health: sports.createHealth(), stats: blankStats(), career: blankStats(), years: 0, best: 0 }
  shift(p, rating - TRADE_SKILLS.reduce((n, k) => n + skills[k] * WEIGHTS[position][k], 0))
  skills.sta = Math.round(between(rng, 42, 88))
  p.potential = Math.round(clamp(Math.max(p.rating, potential), 0, 96))
  return p
}
// Moves every skill by `by`, keeps them whole and between 15 and 99, and works out the rating again.
function shift(p, by) {
  for (const k of TRADE_SKILLS) p.skills[k] = Math.round(clamp(p.skills[k] + by, 15, 99))
  p.rating = rate(p)
}

/** How fast a player learns. Young ones learn quickly, and few get better than their potential. */
export const learns = (p, skill) => (p.age <= 23 ? 1.4 : p.age <= 27 ? 1.1 : p.age <= 30 ? 0.7 : 0.4) * (skill !== 'sta' && p.rating >= p.potential ? 0.35 : 1)
/** One point better at one skill. */
export function improve(p, skill) {
  p.skills[skill] = Math.min(99, p.skills[skill] + 1)
  p.rating = rate(p)
  p.potential = Math.max(p.potential, p.rating)
  p.best = Math.max(p.best, p.rating)
}

/** One summer. Young players climb toward their potential, faster when they played. Older ones slip. */
export function grow(p, rng) {
  const minutes = p.stats.games ? p.stats.minutes / p.stats.games : 0, before = p.rating, gap = p.potential - p.rating
  p.age++
  let by
  if (p.age <= 23) by = gap * between(rng, 0.18, 0.42)
  else if (p.age <= 27) by = gap * between(rng, 0.12, 0.4)
  else if (p.age <= 30) by = between(rng, -1.6, 1.6)
  else if (p.age <= 33) by = -between(rng, 0.4, 3)
  else by = -between(rng, 1.5, 5)
  if (p.age <= 27) by *= 0.7 + Math.min(minutes, 24) / 24 * 0.6
  shift(p, by)
  if (p.age <= 25) p.potential += between(rng, -4, 4)
  p.potential = Math.round(p.age > 27 ? p.rating : clamp(p.potential, p.rating, 96))
  p.best = Math.max(p.best, p.rating)
  return p.rating - before
}

/** What a rating is worth a year, in millions. */
export const pay = rating => Math.max(1, Math.round(Math.max(0, rating - 46) ** 2 / 48))
/** What a player asks for. Unhappy players ask their own club for more. */
export function asks(p, years, { morale = 50, own = false, day = 1 } = {}) {
  const promise = p.age <= 24 ? (p.potential - p.rating) * 0.25 : 0
  const length = p.age <= 26 ? [0.95, 1.05, 1.15][years - 1] : [1.08, 1, 0.94][years - 1]
  const mood = own ? 1.12 - morale * 0.003 : [1.12, 0.95, 0.75][day - 1]
  return Math.max(1, Math.round(pay(p.rating + promise) * length * mood))
}

/** How much a club values a player in a trade. It climbs steeply, so three fair players never add up to a star. */
export function worth(p, contract, year) {
  const hope = Math.max(0, p.potential - p.rating) * (p.age <= 21 ? 0.5 : p.age <= 24 ? 0.4 : p.age <= 27 ? 0.2 : 0)
  const wear = Math.max(0, p.age - 29) * 1.6
  const value = Math.max(0, p.rating + hope - wear - 46) ** 2.1 / 14
  const left = contract ? contract.signingYear + contract.years - year : 1
  const bargain = contract ? (pay(p.rating) - contract.salaryPerYear) * Math.min(left, 3) * 0.6 : 0
  const hurt = p.health.injury ? p.health.injury.gamesRemaining * 0.02 * value : 0
  return value * (left > 1 ? 1 : 0.8) + bargain - hurt
}

export const words = {
  age: p => p.age + ' years',
  position: p => POSITIONS[p.position],
  mood: m => m >= 65 ? 'Happy' : m >= 40 ? 'Content' : m >= 25 ? 'Unhappy' : 'Wants out',
  best: p => SKILLS[TRADE_SKILLS.reduce((a, b) => p.skills[b] > p.skills[a] ? b : a)],
}
