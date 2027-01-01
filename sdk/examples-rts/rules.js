// The rules of the game around a battle: which map, who won, and the best results. The battle itself is the SDK's `rts`.
import { rts } from './sdk.js'
import { advance } from './missions.js'
import { MAPS, MISSIONS, STYLES } from './data.js'
import { forget, worldOf } from './land.js'

const LEVELS = ['easy', 'normal', 'hard'], fresh = () => Object.fromEntries(LEVELS.map(l => [l, { won: 0, lost: 0, best: 0 }]))
const okAsk = a => a && (a.map === null || Number.isInteger(a.map) && !!MAPS[a.map]) && Number.isSafeInteger(a.seed) && a.seed >= 0 && LEVELS.includes(a.level)
  && (a.style === undefined || Number.isInteger(a.style) && !!STYLES[a.style])
  && (a.mission === undefined || Number.isInteger(a.mission) && MISSIONS[a.mission]?.map === a.map && MISSIONS[a.mission].level === a.level && MISSIONS[a.mission].seed === a.seed)
/** Engineers know what to do at the start: two for wood, one for ore. */
function begin(ask) {
  const { land } = worldOf(ask), b = rts.makeBattle(land, { seed: ask.seed, minds: [null, ask.level] }), crews = b.squads.filter(q => q.side === 0 && q.kind === 'engineers')
  if (ask.style !== undefined) b.sides[1].mind.style = ask.style
  crews.forEach((q, i) => {
    const want = i < 2 ? rts.GROUND.tree : rts.GROUND.rock; let at = -1, least = Infinity
    for (let k = 0; k < land.ground.length; k++) if (land.ground[k] === want && b.sides[0].seen[k]) { const d = (k % land.width - q.x) ** 2 + (Math.floor(k / land.width) - q.y) ** 2; if (d < least) { least = d; at = k } }
    if (at >= 0) rts.obey(b, land, { side: 0, type: 'gather', args: { ids: [q.id], at } })
  })
  return b
}
// Older recordings used a hold without arguments to mark a paused step.
const freezesTime = c => c.type === 'freezeTick' || (c.type === 'hold' && c.args == null)
const progress = () => ({ completed: 0, target: 0, since: 0, surrendered: false })
export const rules = {
  init: () => ({ ...progress(), ask: null, battle: null, scored: false, record: fresh() }),
  step(s, commands) {
    const orders = []
    for (const c of commands) {
      if (c.type === 'begin' && okAsk(c.args) && (c.args.mission ?? 0) <= s.completed) {
        const { map, seed, level, style, mission } = c.args
        forget(); s.ask = { map, seed, level, ...(style !== undefined && { style }), ...(mission !== undefined && { mission }) }
        s.battle = begin(s.ask); s.scored = s.surrendered = false; s.target = s.since = 0
      }
      else if (c.type === 'leave') { s.ask = s.battle = null; s.target = s.since = 0 }
      else if (c.type === 'yield' && s.battle && s.battle.won === null) { s.surrendered = true; rts.finishBattle(s.battle, 1) }
      else if (!freezesTime(c)) orders.push({ side: 0, type: c.type, args: c.args ?? {} })
    }
    if (!s.battle || s.battle.won !== null) return score(s)
    const { land } = worldOf(s.ask)
    if (commands.some(freezesTime)) {
      for (const o of orders) {
        const reason = rts.obey(s.battle, land, o)
        if (reason) s.battle.events.push({ tick: s.battle.tick, is: 'refused', side: 0, command: o.type, reason })
      }
      if (s.target && !rts.thing(s.battle, s.target)) rts.finishBattle(s.battle, 1)
    } else {
      rts.step(s.battle, land, orders)
      advance(s, land)
    }
    return score(s)
  },
  project: s => s,
  encode: ({ battle, ...rest }) => ({ ...structuredClone(rest), battle: battle && rts.encode(battle) }),
  decode(v) {
    if (!v || typeof v !== 'object' || !v.record || LEVELS.some(l => !v.record[l] || ![v.record[l].won, v.record[l].lost, v.record[l].best].every(n => Number.isInteger(n) && n >= 0)) || (v.ask !== null && !okAsk(v.ask)) || !!v.ask !== !!v.battle) throw new Error('Broken save: game')
    const { battle, ...rest } = v
    const s = { ...progress(), ...structuredClone(rest), battle: battle && rts.decode(battle, worldOf(v.ask).land) }
    const mission = s.ask?.mission
    if (![s.completed, s.target, s.since].every(n => Number.isSafeInteger(n) && n >= 0) || s.completed > MISSIONS.length || mission > s.completed || s.since > (battle?.tick ?? 0) || typeof s.surrendered !== 'boolean' || typeof s.scored !== 'boolean') throw new Error('Broken save: mission')
    if (s.target && s.battle?.won === null) {
      const t = rts.thing(s.battle, s.target)
      if (mission === undefined || !t || t.side || t.kind !== (mission ? 'refinery' : 'engineers')) throw new Error('Broken save: objective')
    }
    return s
  },
}
function score(s) {
  if (!s.battle || s.battle.won === null || s.scored) return s
  s.scored = true
  if (s.ask.mission !== undefined) {
    if (s.battle.won === 0) s.completed = Math.max(s.completed, s.ask.mission + 1)
    return s
  }
  const r = s.record[s.ask.level], minutes = Math.max(1, Math.round(s.battle.tick / rts.RULES.hz / 60))
  if (s.battle.won === 0) { r.won++; r.best = r.best ? Math.min(r.best, minutes) : minutes } else r.lost++
  return s
}
