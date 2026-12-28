// The campaign: camp, squad, promotions, supplies and which battle comes next. battle.js holds the fighting.
// Every player choice is one command, so the same seed and commands always give the same campaign.
import { CLASSES, FOES, LEVELS, PAY, PERKS, PROPS, SHOP, SKILLS, XP } from './data.js'
import { MAPS, STAGES } from './maps.js'
import { endTurn, fighters, isThing, living, newBattle, pathTo, reach, ready, settle, skillsOf, targets, unit, useSkill, walk } from './battle.js'

const recruit = (id, xp = 0) => ({ id, xp, rank: 0, perks: [], hurt: 0, dead: false, kills: 0, battles: 0 })
// Null at a fork until a road is picked. After the last battle there is no next map.
export const nextMap = s => !STAGES[s.stage] ? null : STAGES[s.stage].length === 1 ? STAGES[s.stage][0] : s.way
export const alive = s => s.heroes.filter(h => !h.dead)
export const maxHp = h => h.perks.reduce((n, p) => n + (PERKS[p].add?.hp ?? 0), CLASSES[h.id].hp)
export const canPromote = h => !h.dead && h.rank < 2 && h.xp >= XP.ranks[h.rank]
export const squadSize = s => MAPS[nextMap(s) ?? STAGES[s.stage][0]].squad

// Strongest and healthiest first, for a squad the player can then change.
function pickSquad(s) {
  const kept = s.squad.filter(id => alive(s).some(h => h.id === id))
  const rest = alive(s).filter(h => !kept.includes(h.id)).sort((a, b) => a.hurt / maxHp(a) - b.hurt / maxHp(b))
  s.squad = [...kept, ...rest.map(h => h.id)].slice(0, squadSize(s))
}

function deploy(s) {
  const heroes = s.squad.map(id => s.heroes.find(h => h.id === id))
  s.b = newBattle(nextMap(s), heroes, s.level, s.buff)
  s.buff = {}
  s.phase = 'battle'
  s.events.push({ type: 'begin' })
}

function finish(s) {
  const { b } = s, map = MAPS[b.map], won = b.result === 'won', level = LEVELS[s.level]
  const report = { won, map: b.map, rounds: b.round, fell: [], heroes: [], supplies: 0, medals: 0, joined: null, last: false }
  for (const h of alive(s)) {
    const u = unit(b, h.id)
    if (!u) { h.hurt = 0; h.xp += XP.bench; report.heroes.push({ id: h.id, xp: XP.bench, bench: true }); continue }
    const xp = XP.battle + u.kills * XP.kill, max = maxHp(h)
    h.battles++
    h.kills += u.kills
    if (u.hp > 0) h.hurt = Math.floor(Math.max(0, max - u.hp) / 2)
    else { report.fell.push(h.id); h.hurt = Math.ceil(max * 0.6); if (level.forever) h.dead = true }
    if (!h.dead) h.xp += xp
    report.heroes.push({ id: h.id, xp: h.dead ? 0 : xp, kills: u.kills, hurt: h.hurt, dead: h.dead })
  }
  if (won) {
    const clean = !report.fell.length, quick = b.round <= map.par
    report.supplies = PAY.win + (clean ? PAY.clean : 0) + (quick ? PAY.quick : 0)
    report.medals = 1 + clean + quick
    Object.assign(report, { clean, quick })
    s.supplies += report.supplies
    s.medals += report.medals
    s.done.push(b.map)
    const join = map.joins.find(id => !s.heroes.some(h => h.id === id))
    if (join) {
      // A newcomer is as seasoned as the least seasoned hero.
      s.heroes.push(recruit(join, Math.min(...alive(s).map(h => h.xp), Infinity) || 0))
      report.joined = join
    }
    s.stage++
    s.way = null
    report.last = s.stage === STAGES.length
  } else {
    s.banners--
    report.last = s.banners < 0 || !alive(s).length
  }
  s.report = report
  s.phase = 'report'
}

const act = {
  begin: {
    ok: (s, a) => s.phase === 'new' && !!LEVELS[a?.level],
    run(s, { level }) { s.level = level; s.banners = LEVELS[level].banners; pickSquad(s); deploy(s) },
  },
  move: {
    ok(s, a) {
      const u = s.b && unit(s.b, a?.id)
      return s.phase === 'battle' && !s.b.result && u?.side === 'hero' && !isThing(u) && u.hp > 0 && u.actions > 0 && a.to !== u.cell && reach(s.b, u).stops.includes(a.to)
    },
    run(s, { id, to }) {
      const { b } = s, u = unit(b, id), step = { id, from: u.cell }, before = b.undo
      u.actions--
      b.did.move = true
      // Walking can draw a shot, and a roll clears the undo list.
      if (walk(s, u, pathTo(reach(b, u), to))) b.undo = [...before, step]
      else b.undo = []
      settle(s)
    },
  },
  undo: {
    ok: s => s.phase === 'battle' && !s.b.result && s.b.undo.length > 0,
    run(s) {
      const { id, from } = s.b.undo.pop(), u = unit(s.b, id)
      s.events.push({ type: 'move', id, path: [u.cell, from], undone: true })
      u.cell = from
      u.actions++
    },
  },
  use: {
    ok(s, a) {
      const u = s.b && unit(s.b, a?.id)
      return s.phase === 'battle' && !s.b.result && u?.side === 'hero' && !isThing(u) && (a.skill === 'strike' || skillsOf(u).includes(a.skill)) &&
        !ready(u, a.skill) && targets(s.b, u, a.skill).includes(a.to)
    },
    run(s, { id, skill, to }) { useSkill(s, unit(s.b, id), skill, to); settle(s) },
  },
  end: { ok: s => s.phase === 'battle' && !s.b.result, run: endTurn },
  retreat: {
    ok: s => s.phase === 'battle' && !s.b.result,
    run(s) { s.b.result = 'lost'; s.events.push({ type: 'end', result: 'lost' }) },
  },
  // Leave a finished battle for its report, then the report for the camp.
  next: {
    ok: s => (s.phase === 'battle' && !!s.b.result) || s.phase === 'report',
    run(s) {
      if (s.phase === 'battle') return finish(s)
      s.b = null
      s.phase = s.report.last ? 'over' : 'camp'
      if (s.phase === 'camp') pickSquad(s)
    },
  },
  way: { ok: (s, a) => s.phase === 'camp' && STAGES[s.stage].length > 1 && STAGES[s.stage].includes(a?.to), run(s, { to }) { s.way = to; pickSquad(s) } },
  squad: {
    ok(s, a) {
      const h = s.phase === 'camp' && alive(s).find(x => x.id === a?.id)
      return !!h && (s.squad.includes(h.id) ? s.squad.length > 1 : s.squad.length < squadSize(s))
    },
    run(s, { id }) { s.squad = s.squad.includes(id) ? s.squad.filter(x => x !== id) : [...s.squad, id] },
  },
  promote: {
    ok(s, a) {
      const h = s.phase === 'camp' && s.heroes.find(x => x.id === a?.id)
      return !!h && canPromote(h) && CLASSES[h.id].perks[h.rank].includes(a.perk)
    },
    run(s, { id, perk }) { const h = s.heroes.find(x => x.id === id); h.perks.push(perk); h.rank++ },
  },
  buy: {
    ok(s, a) {
      const item = SHOP[a?.item], h = item?.who && alive(s).find(x => x.id === a.id)
      if (s.phase !== 'camp' || !item || s.supplies < item.cost || (item.who && !h) || s.buff[a.item]) return false
      return a.item === 'bandage' ? h.hurt > 0 : a.item === 'banner' ? s.banners < 3 : a.item === 'drill' ? h.xp < XP.ranks[1] : true
    },
    run(s, { item, id }) {
      const h = s.heroes.find(x => x.id === id)
      s.supplies -= SHOP[item].cost
      if (item === 'bandage') h.hurt = 0
      else if (item === 'drill') h.xp += 40
      else if (item === 'banner') s.banners++
      else s.buff[item] = true
    },
  },
  deploy: { ok: s => s.phase === 'camp' && !!nextMap(s) && s.squad.length > 0, run: deploy },
}

const int = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi
function check(s) {
  const need = (ok, what) => { if (!ok) throw Error('Unreadable Stone Pass save: ' + what) }
  const list = (v, ok) => Array.isArray(v) && v.every(ok), known = id => Object.hasOwn(CLASSES, id)
  need(s && s.v === 1 && ['new', 'battle', 'report', 'camp', 'over'].includes(s.phase), 'phase')
  need(int(s.rng, 0, 2 ** 32) && int(s.stage, 0, STAGES.length) && int(s.supplies, 0, 999) && int(s.medals, 0, 99) && int(s.banners, -1, 3), 'numbers')
  need((s.phase === 'new' || Object.hasOwn(LEVELS, s.level)) && list(s.events, e => typeof e?.type === 'string') && list(s.done, id => Object.hasOwn(MAPS, id)), 'progress')
  need(s.way === null || STAGES[s.stage]?.includes(s.way), 'way')
  need(s.buff && Object.keys(s.buff).every(k => Object.hasOwn(SHOP, k)), 'buff')
  need(s.phase !== 'camp' || s.stage < STAGES.length, 'stage')
  need(list(s.heroes, h => h && known(h.id) && int(h.xp, 0, 1e6) && int(h.rank, 0, 2) && int(h.hurt, 0, 99) && int(h.kills, 0, 1e4) && int(h.battles, 0, 1e4) &&
    typeof h.dead === 'boolean' && list(h.perks, p => CLASSES[h.id].perks.flat().includes(p)) && h.perks.length === h.rank) && s.heroes.length > 0, 'heroes')
  need(new Set(s.heroes.map(h => h.id)).size === s.heroes.length && list(s.squad, id => alive(s).some(h => h.id === id) || s.phase !== 'camp'), 'squad')
  need(['report', 'over'].includes(s.phase) ? s.report && Object.hasOwn(MAPS, s.report.map) && list(s.report.heroes, h => known(h?.id)) : true, 'report')
  need((s.phase === 'battle') <= !!s.b, 'battle')
  if (!s.b) return
  const { b } = s, size = b.w * b.h, cell = c => int(c, 0, size - 1), map = Object.hasOwn(MAPS, b.map) && MAPS[b.map]
  need(map && b.w === map.on[0].length && b.h === map.on.length && int(b.round, 1, 99) && [null, 'won', 'lost'].includes(b.result), 'board')
  need(Array.isArray(b.land) && b.land.join('') === map.land.join('') && list(b.props, p => p === '' || Object.hasOwn(PROPS, p)) && b.props.length === size, 'ground')
  need(list(b.units, u => u && typeof u.id === 'string' && (u.side === 'hero' ? known(u.kind) || FOES[u.kind]?.ours : u.side === 'foe' && Object.hasOwn(FOES, u.kind)) &&
    cell(u.cell) && int(u.max, 1, 99) && int(u.hp, 0, u.max) && int(u.move, 0, 9) && int(u.range, 0, 9) && int(u.damage, 0, 99) && int(u.aim, 0, 200) &&
    (!known(u.kind) || (int(u.actions, 0, 9) && u.cd && Object.keys(u.cd).every(k => Object.hasOwn(SKILLS, k) && int(u.cd[k], 1, 9)) && list(u.perks, p => Object.hasOwn(PERKS, p))))), 'units')
  const standing = living(b).map(u => u.cell)
  need(new Set(standing).size === standing.length && new Set(b.units.map(u => u.id)).size === b.units.length && !standing.some(c => b.props[c]), 'places')
  need(list(b.traps, cell) && list(b.marks, m => m && int(m.damage, 0, 99) && list(m.cells, cell)) && b.did && int(b.nextId, 1, 1e4), 'marks')
  need(list(b.waves, w => w && int(w.round, 1, 99) && Object.hasOwn(FOES, w.kind) && cell(w.cell)) && list(b.undo, u => cell(u?.from) && unit(b, u.id)), 'waves')
}

export const campaign = {
  init: seed => ({ v: 1, rng: seed >>> 0, phase: 'new', level: null, stage: 0, way: null, done: [], medals: 0, supplies: 0, banners: 0, buff: {},
    heroes: ['captain', 'guard', 'archer'].map(id => recruit(id)), squad: [], b: null, report: null, events: [] }),
  legal: (s, { type, args }) => Object.hasOwn(act, type) && !!act[type].ok(s, args),
  step(s, commands) {
    for (const { type, args } of commands) { s.events = []; act[type].run(s, args) }
    return s
  },
  project: s => s,
  encode: s => s,
  // Never trust a save. A bad one throws here and is not offered to the player.
  // Version 1 was a one-board demo with nothing to carry over, so it starts a new campaign.
  decode(raw, version = 2) {
    if (version < 2) return campaign.init(1)
    check(raw)
    return structuredClone(raw)
  },
}
export { fighters }
