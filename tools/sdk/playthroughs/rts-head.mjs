// How a careful beginner plays Supply Line: one thing at a time, only what they can see, and a simple plan. It decides, and somebody else acts: the
// playthrough by tapping, and the balance check straight through the rules. `rts` is the SDK module.
const PLAN = ['power', 'barracks', 'refinery', 'tent', 'motorpool', 'tent', 'turret', 'lab', 'tent', 'power', 'tent', 'turret', 'tent', 'airfield', 'tent'], TECH = ['tools', 'medics', 'plates', 'vests', 'quick']
const MOTORS = ['car', 'tank', 'heavy', 'heli', 'plane', 'motorpool']

/** Gives a function that returns the next order, as the rules take it, or null when there is nothing to do. Call it once for every action a person would have time for.
 *  `hidden` are squares nobody can tap, such as a rock behind a building. `go` and `back`: the army room with which they attack and go home again. */
export function beginner(rts, hidden = new Set(), { go = 45, back = 18, engineers = 7, plan = PLAN } = {}) {
  const { HOUSES, SQUADS, GROUND } = rts; let step = 0, moved = 0, out = false, sent = -999, study = 0
  return (s, land) => {
    const W = land.width, me = s.sides[0], mine = s.squads.filter(q => q.side === 0), crews = mine.filter(q => q.kind === 'engineers'), army = mine.filter(q => q.kind !== 'engineers'), houses = s.houses.filter(h => h.side === 0), home = houses.find(h => h.kind === 'command')
    if (!home) return null
    const order = (type, args) => ({ type, args }), all = army.map(q => q.id), sees = q => me.seen[Math.floor(q.y) * W + Math.floor(q.x)] === 2, foes = s.squads.filter(q => q.side === 1 && sees(q))
    const nearest = (kind, cost) => { let best = -1, least = Infinity; for (let k = 0; k < land.ground.length; k++) if (land.ground[k] === kind && s.left[k] !== 0 && me.seen[k] && !hidden.has(k)) { const d = cost(k % W, Math.floor(k / W)); if (d < least) { least = d; best = k } } return best }
    // The base is under attack: everybody there.
    const near = foes.find(q => houses.some(h => rts.away(h, q.x, q.y) < 10))
    if (near && all.length && s.tick - sent > 160) { sent = s.tick; out = false; return order('charge', { ids: all, x: near.x, y: near.y }) }
    // Nobody stands about. Whatever is short comes first.
    const lazy = crews.find(q => q.order.do === 'stand')
    if (lazy) for (const kind of me.ore < me.wood * 0.8 ? [GROUND.rock, GROUND.tree] : [GROUND.tree, GROUND.rock]) { const at = nearest(kind, (x, y) => Math.hypot(x - lazy.x, y - lazy.y) + Math.hypot(x - home.x, y - home.y) * 0.4); if (at >= 0) return order('gather', { ids: [lazy.id], at }) }
    // Plenty of one thing and none of the other: somebody changes jobs.
    const from = me.ore > me.wood * 2.5 + 120 ? GROUND.rock : me.wood > me.ore * 2.5 + 120 ? GROUND.tree : 0
    if (from && s.tick - moved > 200) { const q = crews.find(c => c.order.do === 'gather' && !c.carries && land.ground[c.order.at] === from), at = q ? nearest(from === GROUND.rock ? GROUND.tree : GROUND.rock, (x, y) => Math.hypot(x - home.x, y - home.y)) : -1; if (at >= 0) { moved = s.tick; return order('gather', { ids: [q.id], at }) } }
    if (crews.length < engineers && !home.queue.length && !rts.untrained(s, 0, home, 'engineers')) return order('train', { id: home.id, kind: 'engineers' })
    // One building after the other. What was lost is built again.
    const sites = houses.filter(h => h.done < 1), lost = plan.slice(0, step).findIndex(k => k !== 'tent' && k !== 'turret' && !houses.some(h => h.kind === k)); if (lost >= 0 && !sites.length) step = lost
    const kind = plan[step]
    if (kind && !sites.length && !rts.locked(s, 0, kind)) { step++; const at = spot(s, land, kind, home), crew = at && crews.slice().sort((a, b) => Math.hypot(a.x - at[0], a.y - at[1]) - Math.hypot(b.x - at[0], b.y - at[1]))[0]; if (crew) return order('build', { ids: [crew.id], kind, x: at[0], y: at[1] }) }
    const left = sites.find(h => !crews.some(q => q.order.do === 'build' && q.order.id === h.id)); if (left && crews.length) return order('help', { ids: [crews[0].id], id: left.id })
    // Soldiers with what the next building leaves over: rockets when there is armour about, and rifles.
    const saving = kind && !sites.length && army.length > 3 ? HOUSES[kind].cost : {}, metal = [...foes, ...me.known].some(q => MOTORS.includes(q.kind)), rockets = army.filter(q => q.kind === 'rockets').length < army.length * (metal ? 0.45 : 0.25)
    const wants = { motorpool: ['tank', 'car'], barracks: rockets ? ['rockets', 'rifles'] : ['rifles', 'rockets'], airfield: ['heli'] }
    for (const h of houses) if (h.done >= 1 && h.queue.length < 2) for (const k of wants[h.kind] ?? []) if (!rts.untrained(s, 0, h, k) && ['wood', 'ore', 'fuel'].every(g => me[g] - (saving[g] ?? 0) >= (SQUADS[k].cost[g] ?? 0))) return order('train', { id: h.id, kind: k })
    if (!me.study && TECH[study] && houses.some(h => h.kind === 'lab' && h.done >= 1) && !rts.unready(s, 0, TECH[study])) return order('study', { tech: TECH[study++] })
    // Out with everybody at once, to the nearest building of theirs, and home again when few are left.
    const room = army.reduce((n, q) => n + SQUADS[q.kind].room, 0); if (room < (out ? back : go)) { out = false; return null }
    if (s.tick - sent < 240 || !army.some(q => q.order.do === 'stand' && !q.target)) return null
    const x = army.reduce((n, q) => n + q.x, 0) / army.length, y = army.reduce((n, q) => n + q.y, 0) / army.length, t = me.known.filter(h => !HOUSES[h.kind].line).sort((a, b) => rts.away(a, x, y) - rts.away(b, x, y))[0]
    out = true; sent = s.tick; return order('charge', { ids: all, x: t ? t.x + t.w / 2 : land.starts[1][0], y: t ? t.y + t.h + 1 : land.starts[1][1] })
  }
  /** Close to home, off the oil, and where there is little to clear. A refinery goes on the nearest oil. */
  function spot(s, land, kind, home) {
    const { w, h } = HOUSES[kind], W = land.width, far = ([x, y]) => Math.hypot(x - home.x, y - home.y); let best = null, least = Infinity
    if (kind === 'refinery') { for (const [x, y] of land.oil.filter(([x, y]) => s.sides[0].seen[y * W + x]).sort((a, b) => far(a) - far(b))) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!rts.unfit(s, land, 0, kind, x - i, y - j)) return [x - i, y - j]; return null }
    for (let y = 1; y < land.height - h; y++) for (let x = 1; x < W - w; x++) { const d = Math.hypot(x + w / 2 - home.x - 3, y + h / 2 - home.y - 4); if (d >= least || land.oil.some(([a, b]) => a > x - 5 && a < x + w + 5 && b > y - 5 && b < y + h + 5) || rts.unfit(s, land, 0, kind, x, y)) continue; const cost = d + rts.groundwork(s, land, kind, x, y).time * 0.3; if (cost < least) { least = cost; best = [x, y] } }
    return best
  }
}
/** Somebody else for every seed: how they play, for `beginner`, and `wait()` with the steps until their next order. One fixed player measures lucky timing. */
export function person(seed) {
  let a = Math.imul(seed, 2654435761); const roll = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const plan = PLAN.slice(), go = 30 + roll() * 45; for (let i = 0; i < 4; i++) { const k = 2 + Math.floor(roll() * (plan.length - 3)); [plan[k], plan[k + 1]] = [plan[k + 1], plan[k]] }
  const pace = 30 + roll() * 50; return { how: { go, back: go * 0.4, engineers: 5 + Math.floor(roll() * 4), plan }, wait: () => Math.round(pace * (0.5 + roll())) }
}
