// Picks a reasonable move for whoever is up: for the Auto button in small fights, and for the balance tests.
// It only reads what a player can see: the foes' plans and the numbers from `preview`.
import { SKILLS, STATUSES } from './data.js'
import { BATTLE, blocked, party } from './rules.js'

const status = id => STATUSES.find(x => x.id === id)
const share = f => f.hp / f.stats.maxHp

/** The move with the best score: `{ skill, target }`. */
export function suggest(s, { items = true } = {}) {
  const { b } = s.fight, up = party.upNow(b), foes = party.standing(b, 'foe'), heroes = party.standing(b, 'hero'), find = id => b.fighters.find(f => f.id === id)
  // How much each friend stands to lose from what the foes have planned.
  const danger = {}
  let wide = false
  for (const p of party.foePlans(BATTLE, b)) { for (const e of p.effects) if (find(e.id).side === 'hero') danger[e.id] = (danger[e.id] ?? 0) + e.damage + e.soaked; wide ||= p.effects.length > 1 }
  const total = Object.values(danger).reduce((n, x) => n + x, 0), size = Math.max(...heroes.map(h => h.stats.maxHp)), boss = foes.some(f => f.maxStagger > 4)
  // The longer a fight goes on, the less healing is worth: otherwise two patient sides never finish.
  const patience = Math.max(0.2, 1 - b.round / 40)

  // What a skill is worth against one foe, and to one friend.
  const against = (def, e, f) => {
    let score = e.damage * (1.3 - 0.5 * share(f))
    if (e.falls) return score + 0.35 * f.stats.attack + 6
    if (e.reels) score += f.stats.attack * (boss ? 2 : 1)
    else if (e.weak) score += f.stats.attack * 0.12
    for (const { id, stacks = 1 } of def.status ?? []) {
      const { tick } = status(id), had = f.statuses.some(y => y.id === id)
      if (tick) score += Math.min(f.hp - e.damage, tick * stacks * 1.6) * 0.7
      else if (id === 'stun') score += f.stats.attack * 1.6
      else if (id === 'mark' && !had) score += heroes.length * f.stats.maxHp * 0.05 + 3
      else if (id === 'chill' && !had) score += f.stats.attack * 0.35
    }
    return score
  }
  const helping = (def, e, f) => {
    if (f.hp <= 0) return f.stats.maxHp * 0.9
    const plan = danger[e.id] ?? 0, left = f.hp + f.ward - plan, more = Math.min(plan, f.ward + e.ward) - Math.min(plan, f.ward), saved = e.heal + more
    let score = patience * e.heal * (share(f) < 0.35 ? 1.5 : share(f) < 0.65 ? 0.8 : 0.25) + more * 0.9 + (saved && left <= 0 && left + saved > 0 ? f.stats.maxHp * 0.4 : 0)
    for (const { id, self } of def.status ?? []) {
      if (self || f.statuses.some(y => y.id === id && y.stacks > 1)) continue
      if (id === 'mend') score += Math.min(f.stats.maxHp - f.hp, 60) * 0.35
      if (id === 'bold') score += Math.max(f.stats.attack, f.stats.power) * 0.45
      if (id === 'haste') score += 2
    }
    return score
  }
  let best = { score: -Infinity }
  for (const skill of up.skills) {
    const item = skill.startsWith('item:'), def = SKILLS[skill]
    if (blocked(s, skill) || (item && !items)) continue
    const targets = ['foe', 'ally', 'fallen'].includes(def.target) ? party.skillTargets(BATTLE, b, up.id, skill) : [undefined]
    for (const target of targets) {
      let score = def.gain ? 0.5 : 0
      const effects = party.preview(BATTLE, b, up.id, skill, target)
      for (const e of effects) { const f = find(e.id); score += f.side === 'foe' ? against(def, e, f) : helping(def, e, f) }
      if (def.status?.some(x => x.id === 'guard') && heroes.length > 1) score += (total - (danger[up.id] ?? 0)) * (wide ? 0.15 : 0.35) * share(up)
      if (skill === 'item:blue') score = up.focus < 3 ? 6 + up.stats.maxFocus : 0
      // Things from the bag are for when it matters.
      if (item) score = score * (boss ? 0.9 : 0.45) - size * 0.05
      score -= (def.cost ?? 0) * 0.8
      if (score > best.score) best = { score, skill, target }
    }
  }
  return best.skill ? { skill: best.skill, ...(best.target && { target: best.target }) } : { pass: true }
}
