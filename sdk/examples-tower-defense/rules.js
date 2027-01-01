// The rules. No screen, clock or chance in here: the same commands at the same ticks always give the same game.
// The state is plain JSON, so a save in the middle of a wave goes on exactly where it stopped.
import { runtime, towerdefense } from './sdk.js'
import { AIMS, BREAK, FOES, LIVES, MODES, REFUND, TOWERS } from './data.js'
import { MAPS, STAND } from './maps.js'

export const TICKS = 30
const ticks = seconds => Math.round(seconds * TICKS)
const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

export const mapOf = run => MAPS[run.map]
export const levelOf = tower => TOWERS[tower.kind].levels[tower.level]
// Which levels this tower can become next.
export const nextLevels = tower => tower.level === 0 ? [1] : tower.level === 1 ? [2, 3] : []
export const refund = tower => Math.floor(tower.spent * REFUND)
export const starsFor = lives => lives >= LIVES - 2 ? 3 : lives >= LIVES / 2 ? 2 : lives > 0 ? 1 : 0
// Map 1 is open. Each win opens the next map and the hard version of the same one.
export const isOpen = (s, map, mode) => mode === 'stand' ? map === STAND && s.best[STAND].normal > 0
  : mode === 'hard' ? s.best[map].normal > 0 : map === 0 || s.best[map - 1].normal > 0

// ---- Waves ----
export const waveCount = run => run.mode === 'stand' ? Infinity : mapOf(run).waves.length
// Pests get a little tougher with every wave. The preview shows the exact number.
export const healthOf = (run, kind, wave) => Math.round(FOES[kind].health * MODES[run.mode].health * mapOf(run).tough * (run.mode === 'stand' ? 1.09 ** wave : 1 + wave * 0.04))
// Last Stand waves are made from the seed and the wave number, so the preview is always true.
function standWave(run, n) {
  const rng = runtime.makeRng(run.seed + n * 7919), kinds = ['beetle', 'strider', 'snail', 'moth', 'toad', 'shaman']
  const groups = []
  for (let g = 0; g < Math.min(3, 1 + Math.floor(n / 3)); g++) {
    const kind = kinds.splice(Math.floor(rng() * Math.min(kinds.length, 2 + n)), 1)[0]
    const many = kind === 'shaman' ? 3 : Math.round((520 + n * 45) / FOES[kind].health * (0.8 + rng() * 0.4))
    groups.push([kind, many, 14 / many, g * 4])
  }
  return groups
}
export const waveOf = (run, n) => run.mode === 'stand' ? standWave(run, n) : mapOf(run).waves[n]
// Every foe of a wave with the tick it comes out, soonest first.
function comingOut(run, n) {
  const map = mapOf(run), out = []
  for (const [kind, many, gap, start = 0, lane] of waveOf(run, n))
    for (let i = 0; i < many; i++) out.push({ kind, lane: lane ?? (map.split ? i % map.lanes.length : 0), at: ticks(start + i * gap) })
  return out.sort((a, b) => a.at - b.at)
}
// What the player is shown before a wave: counts, exact health and which way they come.
export function preview(run, n = run.wave) {
  if (n >= waveCount(run)) return []
  const rows = new Map()
  for (const { kind, lane } of comingOut(run, n)) {
    const row = rows.get(kind) ?? { kind, count: 0, lanes: [], health: healthOf(run, kind, n) }
    row.count++
    if (!row.lanes.includes(lane)) row.lanes.push(lane)
    rows.set(kind, row)
  }
  return [...rows.values()]
}
export const canCall = run => !run.done && run.wave < waveCount(run) && !run.queue.length
// Show the cheapest available branch. A future kill or clear bonus is never guaranteed.
export function upgradePlan(run) {
  let best=null
  for(const tower of run.towers)for(const level of nextLevels(tower)){
    const {cost,name}=TOWERS[tower.kind].levels[level]
    if(!best||cost<best.cost)best={cost,name,pad:tower.pad,level,short:Math.max(0,cost-Math.floor(run.coins))}
  }
  return best
}
// The timer starts on the tick of the final spawn, which also spends its first tick.
export function nextWaveSeconds(run) {
  if(run.done||!run.wave||run.wave>=waveCount(run))return null
  const wait=run.queue.length?run.queue.at(-1).at-run.t+ticks(BREAK)-1:run.timer
  return Math.ceil(wait/TICKS)
}
// One coin for each second the player does not wait.
export const earlyCoins = run => run.wave ? Math.ceil(run.timer / TICKS) : 0

function call(run, events) {
  const bonus = earlyCoins(run)
  run.coins += bonus
  run.queue = comingOut(run, run.wave).map(out => ({ ...out, at: out.at + run.t + 1 }))
  run.wave++
  run.timer = 0
  events.push({ type: 'wave', wave: run.wave, bonus })
}

// ---- Foes ----
function place(run, foe) {
  const at = mapOf(run).tracks[foe.lane].at(foe.distance)
  foe.distance = at.distance; foe.x = at.x; foe.y = at.y; foe.remaining = at.remaining; foe.escaped = at.escaped
}
function addFoe(run, kind, lane, distance, wave = run.wave - 1) {
  const health = healthOf(run, kind, wave)
  const limit = Math.max(0, mapOf(run).tracks[lane].length - 1e-3)
  // slow and freeze count down in ticks. warm: no new freeze until it is 0.
  const foe = { id: ++run.n, kind, lane, distance: Math.min(limit, Math.max(0, distance)), moved: 0, hp: health, max: health, slow: 0, cold: 0, freeze: 0, warm: 0, hit: 0, beat: 0, phase: 0 }
  place(run, foe)
  run.foes.push(foe)
}
function hurt(run, foe, damage, tower, fire, events) {
  if (foe.hp <= 0) return
  const armour = fire || foe.freeze ? 0 : FOES[foe.kind].armour ?? 0
  const lamp = run.towers.find(t => t !== tower && levelOf(t).boost && away(t, tower) <= levelOf(t).range)
  const plain = Math.min(foe.hp, Math.max(1, damage - armour)), full = lamp ? Math.min(foe.hp, Math.max(1, damage * (1 + levelOf(lamp).boost) - armour)) : plain
  foe.hp -= full
  // Lamps burn all the time, so only real hits flash.
  if (!fire) foe.hit = 4
  tower.done += plain
  // The extra is the lamp's work, and its card says so.
  if (lamp) lamp.done += full - plain
  if (foe.hp > 1e-6) return
  foe.hp = 0
  tower.kills++
  const coins = FOES[foe.kind].coins
  run.coins += coins
  events.push({ type: 'fall', kind: foe.kind, x: foe.x, y: foe.y, coins })
  for (let i = 0; i < (FOES[foe.kind].bursts ?? 0); i++) addFoe(run, 'tadpole', foe.lane, foe.distance + 0.35 - i * 0.25)
}
function chill(foe, level) {
  // The boss shrugs off half of the cold.
  const strength = level.slow * (foe.kind === 'king' ? 0.5 : 1)
  if (!foe.slow || strength >= foe.cold) { foe.cold = strength; foe.slow = ticks(level.lasts) }
  if (level.freeze && !foe.warm) {
    foe.freeze = ticks(level.freeze * (foe.kind === 'king' ? 0.4 : 1))
    foe.warm = foe.freeze + ticks(1.8)
  }
}
const pace = foe => foe.freeze ? 0 : FOES[foe.kind].speed / TICKS * (foe.slow ? 1 - foe.cold : 1) * (foe.kind === 'king' ? 1 + foe.phase * 0.3 : 1)

function moveFoes(run, events) {
  const map = mapOf(run)
  for (const foe of [...run.foes]) {
    const def = FOES[foe.kind]
    if (foe.hit) foe.hit--
    foe.moved = pace(foe)
    foe.distance = map.tracks[foe.lane].advance(foe.distance, foe.moved).distance
    place(run, foe)
    if (foe.freeze) foe.freeze--
    if (foe.warm) foe.warm--
    if (foe.slow && !--foe.slow) foe.cold = 0
    if (def.heals && !foe.freeze && ++foe.beat % ticks(1.6) === 0) {
      const helped = run.foes.filter(f => f !== foe && f.hp < f.max && f.kind !== 'king' && away(f, foe) < 1.7)
      for (const f of helped) f.hp = Math.min(f.max, f.hp + f.max * def.heals)
      if (helped.length) events.push({ type: 'heal', x: foe.x, y: foe.y })
    }
    if (foe.kind === 'king' && foe.phase < 2 && foe.hp < foe.max * (foe.phase ? 1 / 3 : 2 / 3)) {
      foe.phase++
      const [kind, many] = foe.phase === 1 ? ['tadpole', 10] : ['strider', 10]
      for (let i = 0; i < many; i++) addFoe(run, kind, foe.lane, foe.distance + 1.2 - i * 0.3)
      events.push({ type: 'rage', phase: foe.phase, x: foe.x, y: foe.y })
    }
    if (foe.escaped) {
      const cost = Math.min(run.lives, def.cost ?? 1)
      run.lives -= cost
      run.leaks[foe.kind] = (run.leaks[foe.kind] ?? 0) + cost
      events.push({ type: 'leak', kind: foe.kind, cost, x: foe.x, y: foe.y })
    }
  }
  run.foes = run.foes.filter(f => !f.escaped)
}

// ---- Towers ----
const reaches = (tower, foe) => foe.hp > 0 && !foe.escaped && away(tower, foe) <= levelOf(tower).range && (levelOf(tower).air || !FOES[foe.kind].flies)
const strike = (run, tower, foe, extra = {}) => run.shots.push({ kind: tower.kind, level: tower.level, pad: tower.pad, x: tower.x, y: tower.y, foe: foe.id, tx: foe.x, ty: foe.y, t: 0, ...extra })

function act(run, tower, events) {
  const level = levelOf(tower)
  if (tower.wait > 0) { tower.wait--; return }
  // selectTarget comes from the SDK. It never picks a foe the filter refuses.
  const pick = taken => towerdefense.selectTarget({ x: tower.x, y: tower.y, range: level.range }, run.foes, tower.aim, foe => reaches(tower, foe) && !taken.includes(foe.id))
  if (level.all) {
    const inside = run.foes.filter(foe => reaches(tower, foe))
    if (!inside.length) return
    for (const foe of inside) {
      if (level.slow) { if (!foe.slow) tower.chilled++; chill(foe, level) }
      hurt(run, foe, level.damage, tower, level.fire, events)
    }
    tower.wait = ticks(level.every) - 1
    return
  }
  if (level.beam) {
    let foe = run.foes.find(f => f.id === tower.held && reaches(tower, f))
    if (!foe) { foe = pick([]); tower.heat = 0 }
    tower.held = foe?.id ?? 0
    if (!foe) return
    // Full heat after four seconds on the same foe.
    tower.heat = Math.min(1, tower.heat + level.every / 4)
    hurt(run, foe, level.damage * (1 + (level.beam - 1) * tower.heat), tower, true, events)
    tower.wait = ticks(level.every) - 1
    return
  }
  const taken = []
  for (let i = 0; i < (level.arrows ?? 1); i++) {
    const foe = pick(taken) ?? (tower.kind === 'bow' && taken.length ? run.foes.find(f => f.id === taken[0]) : null)
    if (!foe) break
    taken.push(foe.id)
    if (tower.kind === 'heron') {
      for (const f of run.foes.filter(f => f.hp > 0 && away(f, foe) <= level.breath)) {
        if (!f.slow) tower.chilled++
        chill(f, level)
        hurt(run, f, level.damage, tower, false, events)
      }
      strike(run, tower, foe, { time: 9 })
    } else if (tower.kind === 'pot') {
      // A pot is thrown at where the foe will be.
      const time = 18, at = mapOf(run).tracks[foe.lane].at(foe.distance + pace(foe) * time)
      strike(run, tower, foe, { time, tx: at.x, ty: at.y, foe: 0 })
    } else strike(run, tower, foe, { time: Math.max(3, Math.round(away(tower, foe) * (level.damage > 50 ? 1.6 : 3))) })
  }
  if (!taken.length) return
  events.push({ type: 'shot', kind: tower.kind, level: tower.level })
  tower.wait = ticks(level.every) - 1
}

function moveShots(run, events) {
  for (const shot of run.shots) {
    const foe = shot.foe && run.foes.find(f => f.id === shot.foe)
    if (foe) { shot.tx = foe.x; shot.ty = foe.y }
    if (++shot.t < shot.time || shot.kind === 'heron') continue
    // The tower may have been sold or raised while the shot was in the air.
    const tower = run.towers.find(t => t.pad === shot.pad) ?? { x: shot.x, y: shot.y, done: 0, kills: 0 }, level = TOWERS[shot.kind].levels[shot.level]
    if (shot.kind === 'pot') {
      events.push({ type: 'splash', x: shot.tx, y: shot.ty, blast: level.blast })
      for (const f of [...run.foes]) if (f.hp > 0 && !FOES[f.kind].flies && away(f, { x: shot.tx, y: shot.ty }) <= level.blast) hurt(run, f, level.damage, tower, false, events)
    } else if (foe) hurt(run, foe, level.damage, tower, false, events)
  }
  run.shots = run.shots.filter(shot => shot.t < shot.time)
}

// ---- One tick ----
function tick(s, events) {
  const run = s.run
  if (!run || run.done) return
  run.t++
  while (run.queue.length && run.queue[0].at <= run.t) {
    const { kind, lane } = run.queue.shift()
    addFoe(run, kind, lane, 0)
    if (!s.met.includes(kind)) { s.met.push(kind); events.push({ type: 'meet', kind }) }
    if (!run.queue.length && run.wave < waveCount(run)) run.timer = ticks(BREAK)
  }
  moveFoes(run, events)
  if (run.lives > 0) {
    for (const tower of run.towers) act(run, tower, events)
    moveShots(run, events)
    run.foes = run.foes.filter(f => f.hp > 0)
  }
  const clear = !run.foes.length && !run.queue.length
  if (clear && run.paid < run.wave && run.lives > 0) {
    // Clearing the field pays once for each wave.
    const coins = (mapOf(run).pay + run.wave * 2) * (run.wave - run.paid)
    run.coins += coins
    run.paid = run.wave
    events.push({ type: 'clear', wave: run.wave, coins })
  }
  if (run.lives <= 0 || (clear && run.wave >= waveCount(run))) {
    run.done = run.lives > 0 ? 'won' : 'lost'
    run.stars = run.mode === 'stand' ? 0 : starsFor(run.lives)
    const best = s.best[run.map]
    run.record = run.mode === 'stand' ? run.wave - 1 > best.stand : run.stars > best[run.mode]
    if (run.record) best[run.mode] = run.mode === 'stand' ? run.wave - 1 : run.stars
    events.push({ type: run.done })
  } else if (run.timer && !--run.timer) call(run, events)
}

// ---- Commands ----
const towerAt = (s, pad) => s.run?.towers.find(t => t.pad === pad)
const playing = s => !!s.run && !s.run.done
const commands = {
  start: {
    ok: (s, a) => !!a && Number.isInteger(a.map) && !!MAPS[a.map] && Object.hasOwn(MODES, a.mode) && isOpen(s, a.map, a.mode),
    do(s, { map, mode }) {
      s.games++
      s.run = {
        map, mode, seed: s.seed + s.games * 101, t: 0, n: 0, wave: 0, paid: 0, timer: 0, queue: [], coins: MAPS[map].coins, lives: LIVES,
        foes: [], towers: [], shots: [], leaks: {}, done: null, stars: 0, record: false,
      }
    },
  },
  leave: { ok: s => !!s.run, do(s) { s.run = null } },
  call: { ok: s => playing(s) && canCall(s.run), do(s) { call(s.run, s.events) } },
  build: {
    ok: (s, a) => playing(s) && !!a && !!mapOf(s.run).pads[a.pad] && !towerAt(s, a.pad) && Object.hasOwn(TOWERS, a.kind) && s.run.coins >= TOWERS[a.kind].levels[0].cost,
    do(s, { pad, kind }) {
      const cost = TOWERS[kind].levels[0].cost
      s.run.coins -= cost
      s.run.towers.push({ pad, kind, level: 0, ...mapOf(s.run).pads[pad], aim: 'first', wait: 0, spent: cost, done: 0, kills: 0, chilled: 0, heat: 0, held: 0 })
      s.events.push({ type: 'build', pad })
    },
  },
  raise: {
    ok(s, a) {
      const tower = playing(s) && a && towerAt(s, a.pad)
      return !!tower && nextLevels(tower).includes(a.level) && s.run.coins >= TOWERS[tower.kind].levels[a.level].cost
    },
    do(s, { pad, level }) {
      const tower = towerAt(s, pad), cost = TOWERS[tower.kind].levels[level].cost
      s.run.coins -= cost
      Object.assign(tower, { level, wait: 0, heat: 0, held: 0, spent: tower.spent + cost })
      s.events.push({ type: 'build', pad })
    },
  },
  sell: {
    ok: (s, a) => playing(s) && !!a && !!towerAt(s, a.pad),
    do(s, { pad }) {
      s.run.coins += refund(towerAt(s, pad))
      s.run.towers = s.run.towers.filter(t => t.pad !== pad)
      s.events.push({ type: 'sell', pad })
    },
  },
  aim: { ok: (s, a) => playing(s) && !!a && !!towerAt(s, a.pad) && Object.hasOwn(AIMS, a.aim), do(s, { pad, aim }) { towerAt(s, pad).aim = aim } },
  // Sent with every tap. It stops the clock for that tick, so tapping never moves the foes and building works while paused.
  hold: { ok: () => true, do() {} },
}

// ---- Saves ----
function check(s) {
  const fail = what => { throw Error('Bad save: ' + what) }
  const whole = (v, max = 1e9, min = 0) => Number.isInteger(v) && v >= min && v <= max
  const real = (v, max = 1e9) => Number.isFinite(v) && v >= 0 && v <= max
  if (!s || typeof s !== 'object' || s.v !== 2 || !whole(s.seed, 2 ** 32) || !whole(s.games) || !Array.isArray(s.events)) fail('header')
  if (!Array.isArray(s.met) || s.met.some(kind => !Object.hasOwn(FOES, kind))) fail('met')
  if (!Array.isArray(s.best) || s.best.length !== MAPS.length || s.best.some(b => !b || !whole(b.normal, 3) || !whole(b.hard, 3) || !whole(b.stand))) fail('best')
  if (s.run === null) return
  const run = s.run, map = MAPS[run?.map]
  if (!map || !Object.hasOwn(MODES, run.mode) || ![null, 'won', 'lost'].includes(run.done)) fail('run')
  if (!whole(run.t) || !whole(run.n) || !whole(run.seed, 2 ** 32) || !whole(run.wave, waveCount(run)) || !whole(run.paid, run.wave) || !whole(run.timer) || !whole(run.lives, LIVES) || !real(run.coins) || !whole(run.stars, 3)) fail('numbers')
  for (const list of [run.queue, run.foes, run.towers, run.shots]) if (!Array.isArray(list) || list.some(x => !x || typeof x !== 'object')) fail('lists')
  if (!run.leaks || Object.keys(run.leaks).some(kind => !FOES[kind])) fail('leaks')
  if (run.queue.some(q => !Object.hasOwn(FOES, q.kind) || !map.lanes[q.lane] || !whole(q.at))) fail('queue')
  for (const f of run.foes) if (!Object.hasOwn(FOES, f.kind) || !map.lanes[f.lane] || !real(f.distance, map.tracks[f.lane].length) || !real(f.hp, f.max) || !real(f.max) || ![f.x, f.y, f.remaining, f.moved, f.cold].every(v => real(v)) || ![f.id, f.slow, f.freeze, f.warm, f.hit, f.beat, f.phase].every(v => whole(v))) fail('foe')
  const taken = new Set()
  for (const t of run.towers) {
    const pad = map.pads[t.pad]
    if (!pad || taken.has(t.pad) || t.x !== pad.x || t.y !== pad.y || !Object.hasOwn(TOWERS, t.kind) || !whole(t.level, 3) || !Object.hasOwn(AIMS, t.aim) || ![t.wait, t.kills, t.chilled, t.held].every(v => whole(v)) || ![t.spent, t.done, t.heat].every(v => real(v))) fail('tower')
    taken.add(t.pad)
  }
  for (const shot of run.shots) if (!Object.hasOwn(TOWERS, shot.kind) || !whole(shot.level, 3) || ![shot.x, shot.y, shot.tx, shot.ty].every(v => real(v)) || ![shot.t, shot.time, shot.foe, shot.pad].every(v => whole(v))) fail('shot')
}

export const watch = {
  init: seed => ({ v: 2, seed, games: 0, best: MAPS.map(() => ({ normal: 0, hard: 0, stand: 0 })), met: [], run: null, events: [] }),
  legal: (s, { type, args }) => Object.hasOwn(commands, type) && commands[type].ok(s, args),
  step(s, batch) {
    s.events = []
    for (const command of batch) if (watch.legal(s, command)) commands[command.type].do(s, command.args)
    if (!batch.some(c => c.type === 'hold')) tick(s, s.events)
    return s
  },
  project: s => s,
  encode: s => s,
  // Version 1 was a small demo with the same name. Nothing in it fits, so those players start fresh.
  decode(raw, version = 2) {
    if (version < 2) return watch.init(1)
    check(raw)
    return structuredClone(raw)
  },
}
