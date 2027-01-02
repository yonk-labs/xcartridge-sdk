// Optional objectives. Destroying the red command post still wins either mission.
import { rts } from './sdk.js'

const duration = 180 * rts.RULES.hz
// When each raid leaves the enemy base, in seconds after the refinery is done, and who is in it. It walks for about 50 seconds.
// Only rockets are quick to bring a refinery down. Without them, nobody would have to defend it.
const RAIDS = [[35, ['rifles', 'rockets']], [70, ['rifles', 'rockets']], [105, ['rifles', 'rockets', 'rockets']]]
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
  const age = b.tick - since, out = RAIDS.filter(([seconds]) => age >= seconds * rts.RULES.hz).length
  return { text: out ? `Raid ${out} of ${RAIDS.length}: defend the refinery` : 'Get ready to defend the refinery', at: centre(rts.thing(b, target)), left: duration - age }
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
  const raid = RAIDS.find(([seconds]) => age === seconds * rts.RULES.hz)
  if (!raid) return
  const [x, y] = centre(homeOf(b, 1)), [tx, ty] = centre(unit)
  for (const kind of raid[1]) {
    const q = rts.reinforce(b, land, 1, kind, x, y)
    if (q) rts.obey(b, land, { side: 1, type: 'charge', args: { ids: [q.id], x: tx, y: ty } })
  }
}
