// Optional objectives. Destroying the red command post still wins either mission.
import { rts } from './sdk.js'

const duration = 180 * rts.RULES.hz
const homeOf = (b, side) => b.houses.find(h => h.side === side && h.kind === 'command')
const centre = h => [h.x + h.w / 2, h.y + h.h / 2]
const rescue = (b, land) => rts.freeNear(b, land, 0, 32, 26)

export function objective({ battle: b, ask, target, since }, land) {
  if (ask.mission === undefined || b.won !== null) return null
  const home = homeOf(b, 0)
  if (ask.mission === 0) return target
    ? { text: 'Bring the engineers home', at: centre(home) }
    : { text: 'Send rifles to the gold ring', at: rescue(b, land) }
  if (!target) {
    const oil = land.oil.slice().sort(([x,y], [a,c]) => rts.away(home,x,y) - rts.away(home,a,c))[0]
    return { text: 'Build a refinery on oil', at: oil ?? centre(home) }
  }
  return { text: 'Defend the refinery', at: centre(rts.thing(b, target)), left: duration - (b.tick - since) }
}

export function advance(s, land) {
  const { battle: b, ask, target } = s
  if (ask.mission === undefined || b.won !== null) return
  const unit = rts.thing(b, target)
  if (target && !unit) return rts.finishBattle(b, 1)
  if (ask.mission === 0) {
    if (unit && rts.away(homeOf(b, 0), unit.x, unit.y) < 6) return rts.finishBattle(b, 0)
    if (unit && unit.order.do !== 'stand') return
    const [x, y] = unit ? [unit.x, unit.y] : rescue(b, land)
    const escort = b.squads.find(q => !q.side && q.kind === 'rifles' && (q.x - x) ** 2 + (q.y - y) ** 2 <= 16)
    if (!escort) return
    const crew = unit ?? rts.reinforce(b, land, 0, 'engineers', x, y)
    if (!crew) return
    s.target = crew.id
    rts.obey(b, land, { side: 0, type: 'follow', args: { ids: [crew.id], id: escort.id } })
    return
  }
  if (!target) {
    const refinery = b.houses.find(h => !h.side && h.kind === 'refinery' && h.done >= 1)
    if (refinery) { s.target = refinery.id; s.since = b.tick }
    return
  }
  const age = b.tick - s.since
  if (age >= duration) return rts.finishBattle(b, 0)
  if (age === 45 * rts.RULES.hz || age === 110 * rts.RULES.hz) {
    const [x, y] = centre(homeOf(b, 1)), [tx, ty] = centre(unit)
    for (const kind of ['rifles', age < 60 * rts.RULES.hz ? 'rifles' : 'rockets']) {
      const q = rts.reinforce(b, land, 1, kind, x, y)
      if (q) rts.obey(b, land, { side: 1, type: 'charge', args: { ids: [q.id], x: tx, y: ty } })
    }
  }
}
