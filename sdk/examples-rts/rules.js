// The rules of the game around a battle: which map, who won, and the best results. The battle itself is the SDK's `rts`.
import { rts } from './sdk.js'
import { MAPS } from './data.js'
import { forget, worldOf } from './land.js'

const LEVELS = ['easy', 'normal', 'hard'], fresh = () => Object.fromEntries(LEVELS.map(l => [l, { won: 0, lost: 0, best: 0 }]))
const okAsk = a => a && (a.map === null || Number.isInteger(a.map) && !!MAPS[a.map]) && Number.isInteger(a.seed) && a.seed >= 0 && LEVELS.includes(a.level)
/** Engineers know what to do at the start: two for wood, one for ore. */
function begin(ask) {
  const { land } = worldOf(ask), b = rts.makeBattle(land, { seed: ask.seed, minds: [null, ask.level] }), crews = b.squads.filter(q => q.side === 0 && q.kind === 'engineers')
  crews.forEach((q, i) => {
    const want = i < 2 ? rts.GROUND.tree : rts.GROUND.rock; let at = -1, least = Infinity
    for (let k = 0; k < land.ground.length; k++) if (land.ground[k] === want && b.sides[0].seen[k]) { const d = (k % land.width - q.x) ** 2 + (Math.floor(k / land.width) - q.y) ** 2; if (d < least) { least = d; at = k } }
    if (at >= 0) rts.obey(b, land, { side: 0, type: 'gather', args: { ids: [q.id], at } })
  })
  return b
}
export const rules = {
  init: () => ({ ask: null, battle: null, scored: false, record: fresh() }),
  step(s, commands) {
    const orders = []
    for (const c of commands) {
      if (c.type === 'begin' && okAsk(c.args)) { forget(); s.ask = { map: c.args.map, seed: c.args.seed, level: c.args.level }; s.battle = begin(s.ask); s.scored = false }
      else if (c.type === 'leave') { s.ask = s.battle = null }
      else if (c.type === 'yield' && s.battle && s.battle.won === null) s.battle.won = 1
      else if (c.type !== 'hold') orders.push({ side: 0, type: c.type, args: c.args ?? {} })
    }
    if (!s.battle || commands.some(c => c.type === 'hold')) { if (s.battle) for (const o of orders) rts.obey(s.battle, worldOf(s.ask).land, o); return score(s) }
    rts.step(s.battle, worldOf(s.ask).land, orders)
    return score(s)
  },
  project: s => s,
  encode: s => ({ ...s, battle: s.battle && rts.encode(s.battle) }),
  decode(v) {
    if (!v || typeof v !== 'object' || !v.record || LEVELS.some(l => !v.record[l] || ![v.record[l].won, v.record[l].lost, v.record[l].best].every(n => Number.isInteger(n) && n >= 0)) || (v.ask !== null && !okAsk(v.ask)) || !!v.ask !== !!v.battle) throw new Error('Broken save: game')
    return { ...v, battle: v.battle && rts.decode(v.battle, worldOf(v.ask).land) }
  },
}
function score(s) {
  if (!s.battle || s.battle.won === null || s.scored) return s
  s.scored = true
  const r = s.record[s.ask.level], minutes = Math.max(1, Math.round(s.battle.tick / rts.RULES.hz / 60))
  if (s.battle.won === 0) { r.won++; r.best = r.best ? Math.min(r.best, minutes) : minutes } else r.lost++
  return s
}
