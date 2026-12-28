// One basketball game, one trip up the floor at a time. No DOM, no clock, no Math.random.
// The whole game is plain data, so it can be saved between any two trips and goes on the same way.
import { runtime, sports } from './sdk.js'
import { ATTACKS, DEFENSES, ROTATIONS } from './data.js'

export const TRIPS = 30, EXTRA = 10, QUARTER_MINUTES = 8, STINT = 6
export const TRIP_MINUTES = QUARTER_MINUTES / TRIPS
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

// How well tired legs still play. 1 is fresh, 0.75 is worn out.
export const energy = condition => sports.healthFactor({ condition, injury: null }, 0.75)
export const tireRate = (stamina, tire = 1) => (1.5 - stamina * 0.008) * tire

// players: fit squad members with their condition. five: ids of the starters.
export function side(club, players, five, plan, morale = 50, coach = 'cpu') {
  const style = ROTATIONS[plan.rotation]
  const bench = players.filter(p => !five.includes(p.id)).sort((a, b) => b.rating * energy(b.health.condition) - a.rating * energy(a.health.condition))
  return {
    club, coach, attack: plan.attack, defense: plan.defense, timeouts: 2, score: 0, quarters: [0],
    // Happy squads play up to 4% better and unhappy ones up to 4% worse.
    mood: sports.performanceModifier(morale, 0.04),
    shots: { in: [0, 0], out: [0, 0] }, lost: 0,
    floor: five.map(id => players.findIndex(p => p.id === id)),
    squad: players.map(p => ({
      id: p.id, name: p.name, face: p.face, position: p.position, rating: p.rating, ...p.skills, condition: p.health.condition,
      share: five.includes(p.id) ? style.starter : style.bench[bench.indexOf(p)] ?? 0.01, starter: five.includes(p.id),
      trips: 0, pts: 0, reb: 0, ast: 0, stl: 0, made: 0, shots: 0, deep: 0, deepShots: 0,
    })),
  }
}
export function match(home, away, seed) {
  return { sides: [home, away], seed, quarter: 0, trip: 0, total: 0, first: seed % 2, momentum: 0, run: { side: 0, pts: 0 }, halt: null, over: false, log: [] }
}

export const length = m => m.quarter < 4 ? TRIPS : EXTRA
export const attacking = m => (m.trip + m.quarter + m.first) % 2
const five = side => side.floor.map(i => side.squad[i])
const heft = { in: { G: 0.7, W: 1.5, B: 3 }, out: { G: 2.5, W: 2, B: 1 }, pass: { G: 2.5, W: 1.2, B: 0.8 } }

// The five on the floor as a handful of numbers. Everything in a trip is worked out from these.
function strengths(side) {
  const men = five(side), sum = { rim: 0, line: 0, pass: 0, glass: 0 }, by = { rim: 0, line: 0, pass: 0 }
  const legs = men.map(p => energy(p.condition) * side.mood)
  men.forEach((p, i) => {
    const e = legs[i], a = heft.in[p.position], b = heft.out[p.position], c = heft.pass[p.position]
    sum.rim += p.def * e * a; by.rim += a
    sum.line += p.def * e * b; by.line += b
    sum.pass += p.pass * e * c; by.pass += c
    sum.glass += ((p.in + p.def) * 0.3 + (p.position === 'B' ? 34 : p.position === 'W' ? 14 : 0)) * e / 5
  })
  return { men, legs, rim: sum.rim / by.rim, line: sum.line / by.line, pass: sum.pass / by.pass, glass: sum.glass }
}
const turnover = (off, def, A, D) => clamp(0.115 + A.turn + D.turn * (A === ATTACKS.motion ? 0.6 : 1.1) - (off.pass - 60) * 0.0022, 0.04, 0.3)
function chance(kind, skill, off, def, A, D, push) {
  const base = kind === 'in' ? 0.542 : 0.357, wall = kind === 'in' ? def.rim : def.line
  // Doing one thing all night is easier to stop.
  const stale = (kind === 'in') === (A.share > 0.55) ? Math.abs(A.share - 0.55) * 0.03 : 0
  const extra = A === ATTACKS.motion ? (off.pass - 65) * 0.0032 : 0
  return clamp(base + (skill - wall) * 0.0052 + A.shot + D[kind] + extra - stale + push, 0.08, 0.85)
}
const appetite = (p, kind, leg) => Math.max(1, p[kind] * leg - 25) ** 2

// What a plan should give against a plan: shot chances, lost balls and points a trip.
export function outlook(offence, defence, attack = offence.attack, defense = defence.defense) {
  const off = strengths(offence), def = strengths(defence), A = ATTACKS[attack], D = DEFENSES[defense]
  const mean = kind => {
    let total = 0, weight = 0
    off.men.forEach((p, i) => { const w = appetite(p, kind, off.legs[i]); weight += w; total += w * p[kind] * off.legs[i] })
    return chance(kind, total / weight, off, def, A, D, 0)
  }
  const inside = mean('in'), outside = mean('out'), lost = turnover(off, def, A, D)
  return { in: inside, out: outside, lost, points: (1 - lost) * (A.share * inside * 2 + (1 - A.share) * outside * 3) * 1.12 }
}

function choose(rng, weights) {
  let roll = rng() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < weights.length; i++) if ((roll -= weights[i]) < 0) return i
  return weights.length - 1
}

// Every few trips the bench comes on for whoever has played more than his part.
function substitute(m, side) {
  const played = m.total, closing = m.quarter >= 3 && length(m) - m.trip <= STINT * 2
  const need = side.squad.map((p, i) => ({ i, p, v: closing ? (p.starter ? 1 : 0) + p.rating / 1000 - (p.condition < 20 ? 2 : 0)
    : p.share * (played + STINT) - p.trips + (p.starter ? 0.1 : 0) + p.rating / 1000 })).sort((a, b) => b.v - a.v)
  const on = need.slice(0, 5), off = need.slice(5)
  for (const position of ['G', 'B']) if (!on.some(n => n.p.position === position)) {
    const cover = off.find(n => n.p.position === position)
    if (cover) { const out = on.findLastIndex(n => n.p.position === 'W'); on[out < 0 ? 4 : out] = cover }
  }
  side.floor = on.map(n => n.i)
}

function score(m, team, pts) {
  const side = m.sides[team]
  side.score += pts
  side.quarters[m.quarter] += pts
  if (m.run.side === team) m.run.pts += pts
  else if (pts) m.run = { side: team, pts }
}

// One trip: lose it, or shoot. A miss can be won back once.
// `shot` is the last-shot call a coach made: { who, kind }.
function trip(m, rng, shot = null) {
  const team = attacking(m), offence = m.sides[team], defence = m.sides[1 - team]
  const off = strengths(offence), def = strengths(defence), A = ATTACKS[offence.attack], D = DEFENSES[defence.defense]
  const toward = team ? -1 : 1
  const push = m.momentum * toward * 0.003 + (team ? -0.008 : 0.008)
  const e = { n: m.total, quarter: m.quarter, left: length(m) - m.trip - 1, team, kind: 'lost', who: 0, made: false, pts: 0 }
  m.momentum *= 0.93
  if (!shot && rng() < turnover(off, def, A, D)) {
    e.who = off.men[choose(rng, off.men.map(p => heft.pass[p.position]))].id
    offence.lost++
    if (rng() < 0.6) {
      const thief = def.men[choose(rng, def.men.map(p => p.def ** 2))]
      thief.stl++
      e.steal = thief.id
      m.momentum -= 1.6 * toward
    }
  } else {
    let kind = shot?.kind ?? (rng() < A.share ? 'in' : 'out')
    let at = shot ? off.men.findIndex(p => p.id === shot.who) : choose(rng, off.men.map((p, i) => appetite(p, kind, off.legs[i])))
    for (let attempt = 0; attempt < 2; attempt++) {
      const man = off.men[at], p = chance(kind, man[kind] * off.legs[at], off, def, A, D, push)
      if (attempt) e.again = man.id
      else { e.kind = kind; e.who = man.id }
      if (kind === 'in' && !shot && rng() < 0.13) {
        // Fouled: two free throws.
        const each = 0.6 + man.out * 0.002
        const pts = (rng() < each ? 1 : 0) + (rng() < each ? 1 : 0)
        if (attempt) e.line = true
        else e.kind = 'line'
        e.pts = pts; e.made = pts > 0; man.pts += pts
        score(m, team, pts)
        break
      }
      const tally = offence.shots[kind]
      tally[1]++; man.shots++
      if (kind === 'out') man.deepShots++
      if (rng() < p) {
        const pts = kind === 'in' ? 2 : 3
        tally[0]++; man.made++; man.pts += pts
        if (kind === 'out') man.deep++
        e.made = true; e.pts = pts
        score(m, team, pts)
        m.momentum += (kind === 'in' ? 1.2 : 2) * toward
        if (!attempt && !shot && rng() < 0.6) {
          const helper = choose(rng, off.men.map((q, i) => i === at ? 0 : q.pass ** 2))
          off.men[helper].ast++
          e.from = off.men[helper].id
        }
        break
      }
      const back = !attempt && !shot && rng() < clamp(0.23 + (off.glass - def.glass) * 0.007, 0.08, 0.42)
      const crew = back ? off : def
      const winner = choose(rng, crew.men.map(q => q.position === 'B' ? 5 : q.position === 'W' ? 2.6 : 1.3))
      crew.men[winner].reb++
      e.board = crew.men[winner].id
      if (!back) break
      at = winner; kind = 'in'
    }
  }
  m.momentum = clamp(m.momentum, -10, 10)
  for (let i = 0; i < 2; i++) {
    const s = m.sides[i], tire = i === team ? A.tire : D.tire
    for (const p of s.squad) p.condition = Math.min(100, p.condition + 0.06)
    for (const j of s.floor) {
      const p = s.squad[j]
      p.trips++
      p.condition = Math.max(0, p.condition - 0.06 - TRIP_MINUTES * tireRate(p.sta, tire))
    }
  }
  e.score = [m.sides[0].score, m.sides[1].score]
  m.log.push(e)
  return e
}

const note = (m, data) => m.log.push({ n: m.total, quarter: m.quarter, left: length(m) - m.trip, score: m.sides.map(s => s.score), ...data })

/** Calls time: the other side cools down and your five get their breath back. */
export function timeout(m, team) {
  const s = m.sides[team]
  s.timeouts--
  m.momentum = 0
  m.run = { side: team, pts: 0 }
  for (const p of five(s)) p.condition = Math.min(100, p.condition + 4)
  note(m, { kind: 'timeout', team })
}
export function setPlan(m, team, { attack, defense }) {
  const s = m.sides[team]
  if (s.attack === attack && s.defense === defense) return
  s.attack = attack; s.defense = defense
  note(m, { kind: 'plan', team, attack, defense })
}

/** Why this change cannot be made, or null. The five always keep a Guard and a Big, as the assistant does. */
export function cannotSwap(m, team, out, on) {
  const s = m.sides[team], a = s.squad.findIndex(p => p.id === out), b = s.squad.findIndex(p => p.id === on)
  if (a < 0 || b < 0 || !s.floor.includes(a) || s.floor.includes(b)) return 'Pick one from the floor and one from the bench.'
  const role = s.squad[a].position
  if (role !== 'W' && s.squad[b].position !== role && five(s).filter(p => p.position === role).length === 1) return role === 'G' ? 'Keep a Guard on the floor.' : 'Keep a Big on the floor.'
  return null
}
/** One man off, one man on. From now to the end of the quarter the coach makes the changes, not the assistant. */
export function swap(m, team, out, on) {
  const s = m.sides[team], at = id => s.squad.findIndex(p => p.id === id)
  s.floor = s.floor.map(i => i === at(out) ? at(on) : i)
  s.mine = true
  note(m, { kind: 'sub', team, out, on })
}
/** Hands the changes back to the assistant. */
export function handBack(m, team) { m.sides[team].mine = false }

/** The best plans a coach sees against what the other side does now. Sometimes he goes with a hunch. */
export function cpuPlan(own, other, rng, expect = {}) {
  const attack = expect.attack ?? other.attack, defense = expect.defense ?? other.defense
  const pick = (names, value) => {
    const sorted = names.map(name => [name, value(name) + rng() * 0.05]).sort((a, b) => b[1] - a[1])
    return sorted[0][0]
  }
  return {
    attack: pick(Object.keys(ATTACKS), a => outlook(own, other, a, defense).points - (ATTACKS[a].tire - 1) * 0.12),
    defense: pick(Object.keys(DEFENSES), d => -outlook(other, own, attack, d).points - (DEFENSES[d].tire - 1) * 0.12),
  }
}

/** The players who could take the last shot, with the true chance of each. */
export function lastShots(m) {
  const team = attacking(m), offence = m.sides[team], defence = m.sides[1 - team], toward = team ? -1 : 1
  const off = strengths(offence), def = strengths(defence), A = ATTACKS[offence.attack], D = DEFENSES[defence.defense]
  const push = m.momentum * toward * 0.003 + (team ? -0.008 : 0.008)
  return off.men.flatMap((p, i) => ['in', 'out'].map(kind => ({ who: p.id, kind, chance: chance(kind, p[kind] * off.legs[i], off, def, A, D, push) })))
}

/** Plays one trip. Stops at m.halt: 'break' between quarters, 'last' when a coach should call the last shot. */
export function play(m, shot = null) {
  if (m.over || (m.halt && !(m.halt === 'last' && shot))) return m
  m.halt = null
  const rng = runtime.makeRng(m.seed)
  if (!m.trip) for (const s of m.sides) { while (s.quarters.length <= m.quarter) s.quarters.push(0) }
  if (m.trip % STINT === 0) for (const s of m.sides) if (!s.mine) substitute(m, s)
  trip(m, rng, shot)
  m.trip++; m.total++
  // A computer coach stops the bleeding with a timeout.
  for (const [i, s] of m.sides.entries()) if (s.coach === 'cpu' && s.timeouts && m.momentum * (i ? 1 : -1) > 6.5 && m.trip < length(m)) timeout(m, i)
  if (m.trip >= length(m)) {
    if (m.quarter >= 3 && m.sides[0].score !== m.sides[1].score) m.over = true
    else {
      m.quarter++; m.trip = 0; m.run = { side: 0, pts: 0 }; m.momentum *= 0.5
      for (const s of m.sides) { s.mine = false; for (const p of s.squad) p.condition = Math.min(100, p.condition + 2) }
      m.sides.forEach((s, i) => { if (s.coach === 'cpu') setPlan(m, i, cpuPlan(s, m.sides[1 - i], rng)) })
      m.halt = 'break'
    }
  } else if (m.quarter >= 3 && length(m) - m.trip <= 2) {
    const team = attacking(m), behind = m.sides[1 - team].score - m.sides[team].score
    if (m.sides[team].coach === 'you' && behind >= 0 && behind <= 3) m.halt = 'last'
  }
  m.seed = rng.state()
  return m
}
/** Plays on without stopping, to the next stop or to the end. */
export function playOn(m, toEnd = true) {
  do {
    if (m.halt === 'last') play(m, bestShot(m))
    else { if (toEnd) m.halt = null; play(m) }
  } while (!m.over && (toEnd || !m.halt))
  return m
}
export function bestShot(m) {
  const team = attacking(m), behind = m.sides[1 - team].score - m.sides[team].score
  return lastShots(m).filter(s => behind < 3 || s.kind === 'out').sort((a, b) => b.chance * (behind === 2 && b.kind === 'out' ? 1.5 : 1) - a.chance * (behind === 2 && a.kind === 'out' ? 1.5 : 1))[0]
}

const percent = ([made, tried]) => tried ? Math.round(made / tried * 100) : 0
/** Up to three plain reasons why `team` won or lost, biggest first. */
export function explain(m, team) {
  const us = m.sides[team], them = m.sides[1 - team], total = (s, k) => s.squad.reduce((n, p) => n + p[k], 0)
  const legs = s => { const men = s.squad.filter(p => p.starter); return men.reduce((n, p) => n + p.condition, 0) / men.length }
  const rows = [
    [(us.shots.in[0] - them.shots.in[0]) * 2, 'Points close to the rim: ' + us.shots.in[0] * 2 + ' for you, ' + them.shots.in[0] * 2 + ' for them.'],
    [(us.shots.out[0] - them.shots.out[0]) * 3, 'From deep you hit ' + percent(us.shots.out) + '% (' + us.shots.out[0] + ' made). They hit ' + percent(them.shots.out) + '% (' + them.shots.out[0] + ').'],
    [(them.lost - us.lost) * 1.1, 'You lost the ball ' + us.lost + ' times. They lost it ' + them.lost + ' times.'],
    [(total(us, 'reb') - total(them, 'reb')) * 0.8, 'Rebounds: ' + total(us, 'reb') + ' to ' + total(them, 'reb') + '.'],
    [(legs(us) - legs(them)) * 0.35, legs(us) < legs(them) ? 'Your starters finished more tired than theirs.' : 'Your starters had fresher legs at the end.'],
  ]
  const won = us.score > them.score ? 1 : -1
  return rows.filter(([v]) => v * won > 1).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).slice(0, 3).map(([, text]) => text)
}

/** The play as a sentence. */
export function describe(m, e, nameOf) {
  const name = id => nameOf(id).split(' ').at(-1), club = nameOf
  if (e.kind === 'timeout') return 'Timeout, ' + club(m.sides[e.team].club) + '.'
  if (e.kind === 'sub') return name(e.on) + ' comes on for ' + name(e.out) + '.'
  if (e.kind === 'plan') return club(m.sides[e.team].club) + ' switch to: ' + ATTACKS[e.attack].name + ', ' + DEFENSES[e.defense].name.toLowerCase() + '.'
  if (e.kind === 'lost') return name(e.who) + (e.steal ? ' has it stolen by ' + name(e.steal) + '.' : ' throws it away.')
  const first = e.kind === 'line' ? name(e.who) + ' is fouled and makes ' + e.pts + ' of 2.'
    : e.made && !e.again ? name(e.who) + (e.kind === 'in' ? ' scores inside' : ' hits a 3') + (e.from ? ', pass by ' + name(e.from) : '') + '.'
      : name(e.who) + ' misses ' + (e.kind === 'in' ? 'inside' : 'from deep') + '.'
  if (e.again) return first + ' ' + name(e.again) + (e.line ? ' wins it back, is fouled and makes ' + e.pts + ' of 2.' : e.made ? ' puts it back in.' : ' misses again.')
  return e.made || e.kind === 'line' || !e.board ? first : first + ' Rebound ' + name(e.board) + '.'
}
