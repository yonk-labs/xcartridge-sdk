// How foes think. `plan` rolls no dice, so the screen can show a foe's intent before the turn ends.
import { tactics } from './sdk.js'
import { MAPS } from './maps.js'
import { attack, blocked, coverAt, fighters, inReach, isThing, living, near, newFoe, odds, pathTo, reach, smash, steps, unitAt, walk } from './battle.js'

// What each kind likes in a target, on top of damage and kills.
const taste = {
  wolf: (b, f, t) => isThing(t) ? -4 : (16 - t.hp) * 0.4,
  crossbow: (b, f, t, from) => coverAt(b, from, t.cell) / 10 + Math.min(steps(b, from, t.cell), 4) * 0.4,
  shaman: (b, f, t, from) => steps(b, from, t.cell) * 0.5,
}
const chase = (b, f, t) => -steps(b, f.cell, t.cell) * 0.6

export function plan(b, f) {
  const r = reach(b, f), prey = living(b, 'hero')
  let best = null
  if (!f.numb && f.kind !== 'golem') for (const from of r.stops) for (const t of prey) {
    if (!inReach(b, f, 'strike', from, t.cell)) continue
    const o = odds(b, f, t, 'strike', from), hit = o.chance / 100
    const score = hit * Math.min(o.damage, t.hp) + (o.damage >= t.hp ? hit * 4 : 0) + (taste[f.kind] ?? chase)(b, f, t, from) +
      (isThing(t) && MAPS[b.map].goal === 'hold' ? 1.5 : 0) + (b.land[from] === '^' ? 0.5 : 0) - r.found.get(String(from)).cost * 0.05
    if (!best || score > best.score) best = { from, target: t.id, score }
  }
  if (best || f.hold) return { from: f.cell, ...best, r }
  // Nobody in range: take the tile closest to a hero, by walking distance.
  const field = tactics.distanceField(prey.map(t => t.cell), c => near(b, c), String, { passable: c => !blocked(b, c) })
  let from = f.cell, close = Infinity
  for (const c of r.stops) {
    const d = (field.get(String(c)) ?? 99) - (f.range > 1 && near(b, c).some(n => b.props[n]) ? 0.6 : 0)
    if (d < close) { close = d; from = c }
  }
  return { from, target: null, r }
}

const mark = (s, f, center, damage) => {
  // A tile is only marked once, so the number on it is what it does.
  const cells = [center, ...near(s.b, center)].filter(c => !s.b.props[c] && !s.b.marks.some(m => m.cells.includes(c)))
  s.b.marks.push({ by: f.id, cells, damage })
  s.events.push({ type: 'mark', cells })
}

export function foeTurn(s, f) {
  const { b } = s, go = p => { if (p.from !== f.cell) walk(s, f, pathTo(p.r, p.from)) }
  const close = () => fighters(b, 'hero').sort((x, y) => steps(b, f.cell, x.cell) - steps(b, f.cell, y.cell))

  if (f.kind === 'shaman' && !f.numb) {
    const friend = fighters(b, 'foe').filter(o => o !== f && !o.boost && o.kind !== 'golem' && o.kind !== 'shaman' && steps(b, f.cell, o.cell) <= 5 && plan(b, o).target)
      .sort((x, y) => y.damage - x.damage)[0]
    if (friend) {
      f.hold = false
      friend.boost = 2
      s.events.push({ type: 'cast', id: f.id, skill: 'chant', at: friend.cell }, { type: 'note', id: friend.id, text: 'War chant' })
      return
    }
  }
  if (f.kind === 'golem') {
    if (f.hold && !close().some(h => steps(b, f.cell, h.cell) <= 4)) return
    f.hold = false
    go(plan(b, f))
    const prey = close().concat(living(b, 'hero').filter(isThing))[0]
    if (f.hp > 0 && prey && !f.numb && steps(b, f.cell, prey.cell) <= 2) mark(s, f, prey.cell, f.damage)
    return
  }
  if (f.kind === 'warlord') {
    f.beat = (f.beat ?? 0) + 1
    if (!f.angry && f.hp <= f.max / 2) {
      f.angry = true
      s.events.push({ type: 'note', id: f.id, text: 'To me!' })
      for (const c of [0, b.w - 1]) {
        const cell = [c + b.w, c, c + 2 * b.w].find(x => !b.props[x] && !unitAt(b, x) && b.land[x] !== '!')
        if (cell === undefined) continue
        const help = newFoe(b, 'raider', cell, s.level)
        b.units.push(help)
        s.events.push({ type: 'spawn', unit: structuredClone(help) })
      }
    }
    if (f.angry || f.beat % 2 === 0) {
      s.events.push({ type: 'cast', id: f.id, skill: 'fire', at: f.cell })
      for (const h of close().slice(0, 2)) mark(s, f, h.cell, 4)
      if (!f.angry) return
    }
  }
  const p = plan(b, f)
  if (p.target) f.hold = false
  go(p)
  if (f.hp <= 0) return
  const t = p.target && living(b).find(u => u.id === p.target)
  if (t && inReach(b, f, 'strike', f.cell, t.cell)) attack(s, f, t, 'strike')
  else if (f.kind === 'crossbow' && !f.numb) f.watch = 1
  if (f.kind === 'brute' && f.hp > 0 && !f.hold) smash(s, f)
}
