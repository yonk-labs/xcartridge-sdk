// Plays Dry Creek like a person with some practice: sees a foe, needs a moment, aims a little off, steps aside, drinks
// when hurt, buys gear with what it earns, then goes where the marker points. It knows what the screen shows and the map.
// Styles: 'decent', 'new' is slow to react, aims worse and never dodges a bullet, 'bare' never buys anything, 'main' skips the extra jobs, 'ride' takes the horse wherever it is far. It stands alone, because it also runs in the page.
import { changeLooks, titleLooks } from './looks.mjs'
import { takeOver } from './two-tabs.mjs'
export function player(fps, rules, run, memo, style = 'decent') {
  const s = run.fps, world = rules.worldOf(run), p = s.player, { map } = world, eye = fps.eyes(world, p), far = o => Math.hypot(o.x - p.x, o.y - p.y)
  const out = { wx: 0, wy: 0, turn: 0, look: 0, fire: false, reload: false, use: false, drink: false, gun: undefined, buy: null, take: null, kneel: false }
  const go = (x, y) => { const n = Math.hypot(x, y) || 1; out.wx = x / n; out.wy = y / n }
  const plan = { doors: map.doors.map(() => 1) }, here = Math.floor(p.y) * map.width + Math.floor(p.x)
  if (memo.map !== map || s.t < memo.last) Object.assign(memo, { map, ways: new Map(), known: {}, goal: null, think: 0, used: -99 })
  // The way to a square never changes within a place, so it is worked out once.
  const way = o => { const c = Math.floor(o.y) * map.width + Math.floor(o.x); if (!memo.ways.has(c)) memo.ways.set(c, fps.walkField(world, plan, o.x, o.y)); return memo.ways.get(c) }
  const cost = o => { const n = way(o)[here]; return n < 0 ? Infinity : n }
  memo.last = s.t
  const alive = s.foes.filter(f => f.mode !== 'broken')
  const seen = alive.filter(f => far(f) < 22 && fps.clearLine(world, s, eye, { x: f.x, y: f.y, z: f.z + 1 }) && (far(f) < 3 || Math.abs(fps.turnTo(p.yaw, fps.bearing(f.x - p.x, f.y - p.y))) < 0.7 || memo.known[f.id] > s.t - 90))
  for (const f of seen) memo.known[f.id] = s.t
  const pull = f => far(f) - (f.kind === 'knife' ? 2 : 0) - (f.id === memo.target ? 1 : 0), target = seen.sort((a, b) => pull(a) - pull(b))[0]
  if (memo.target !== target?.id) { memo.target = target?.id; memo.since = s.t }
  const raw = style.startsWith('new'), ready = s.t - memo.since >= (raw ? 38 : 22), full = world.player.hp, cash = p.ammo.cash ?? 0

  // ---- Where to go ----
  const offer = rules.offer(run), name = rules.nameAt(run), job = rules.onJob(run)
  const things = rules.thingsHere(run), out_ = things.find(t => t.kind === 'out'), up = things.find(t => t.kind === 'stairs' && t.to < run.at.level), down = things.find(t => t.kind === 'stairs' && t.to > run.at.level)
  const shopping = style === 'bare' ? [] : [['Blacksmith', 'shotgun'], ['General Store', 'tonic'], ['Blacksmith', 'vest'], ['Blacksmith', 'quick'], ['Blacksmith', 'rifle'], ['Blacksmith', 'work'], ...(p.guns.includes('shotgun') && p.ammo.shell < 10 ? [['General Store', 'shells']] : [])]
  const wants = shopping.filter(([shop, id]) => { const item = rules.SHOPS[shop].stock[id]; return cash >= rules.priceOf(run, item, id) + (id === 'work' ? 40 : 0) && !(item.most && run[id] >= item.most) && !(item.once && (run[id] || p.guns.includes(id))) && !(id === 'tonic' && p.ammo.tonic >= (cash > 40 ? 3 : 2)) })
  let goal = null
  if (alive.length) {
    // On to the next one, by the shortest walk.
    if (!(memo.think > s.t) || !alive.some(f => f.id === memo.goal)) { memo.goal = alive.map(f => [cost(f), f.id]).sort((a, b) => a[0] - b[0])[0][1]; memo.think = s.t + 40 }
    goal = alive.find(f => f.id === memo.goal)
    if (p.hp < full * 0.4 && p.ammo.tonic > 0) out.drink = true
  } else {
    const coins = s.items.filter(i => cost(i) < 25 && !(i.kind === 'tonic' && p.ammo.tonic >= 3)).sort((a, b) => cost(a) - cost(b))[0]
    // Most chests fill their square, so the way there ends beside them, and not on the far side of a wall.
    const beside = t => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ ...t, x: t.x + x, y: t.y + y })).filter(o => !map.walls[Math.floor(o.y) * map.width + Math.floor(o.x)]).sort((a, b) => cost(a) - cost(b))[0] ?? t
    const chest = style !== 'bare' && things.filter(t => t.kind === 'chest').map(beside).filter(t => t.kind === 'chest' && !run.opened.includes(t.id) && ((job ? run.at.door !== null && !run.away : ['Abandoned Mine', 'Cave', 'Jail'].includes(name) && !run.away)) && cost(t) < 40).sort((a, b) => cost(a) - cost(b))[0]
    // The dead keep what they had until somebody looks.
    const body = run.bodies.filter(b => cost(b) < 25).sort((a, b) => cost(a) - cost(b))[0]
    if (coins) goal = coins
    else if (body) goal = { ...body, id: 'body-' + body.id, use: 'search' }
    else if (chest) goal = { ...chest, use: 'chest' }
    else if (job || run.step === 5 && !(run.at.door === null && (wants.length || p.hp < full * 0.7 && cash >= 4) && !run.away) && !(rules.SHOPS[name] && (wants.some(w => w[0] === name) || name === 'Saloon' && p.hp < full * 0.8 && cash >= 4))) {
      // A contract: go where the marker points and do what is offered there.
      const g = rules.goal(run)
      if (g.x !== undefined) goal = { x: g.x, y: g.y, any: true }
      if (offer?.kind === 'board') { if (!run.job) out.take = memo.seed % 3 }
    }
    else if (rules.SHOPS[name] && wants.some(w => w[0] === name) && !(name === 'Saloon' && run.step < 2)) { goal = { ...rules.people(run).find(w => w.shop), use: 'talk' }; if (offer?.shop) out.buy = { shop: name, id: wants.find(w => w[0] === name)[1] } }
    else if (name === 'Saloon' && run.step > 1 && p.hp < full * 0.8 && cash >= 4) { goal = { ...rules.people(run).find(w => w.shop), use: 'talk' }; if (offer?.shop) out.buy = { shop: name, id: 'meal' } }
    else if (name === 'Sheriff' && [0, 4].includes(run.step)) goal = { ...rules.people(run)[0], use: 'talk' }
    else if (name === 'street') {
      const hurt = run.step > 1 && p.hp < full * 0.7 && cash >= 4, extra = style === 'main' ? null : rules.extras(run)[0]
      const to = run.step === 5 ? (hurt ? 'Saloon' : wants[0][0]) : run.step === 0 ? 'Sheriff' : hurt ? 'Saloon' : wants.length ? wants[0][0] : run.step === 3 && extra ? extra : rules.STEPS[run.step].at
      const door = rules.doorNamed(to)
      goal = { ...door.spot, id: door.id, use: 'enter' }
    } else {
      const more = down && !run.cleared.includes(`${run.at.door}/${run.at.level + 1}`) && ['Cave', 'Abandoned Mine'].includes(name)
      goal = more ? { ...down, use: 'leave' } : { ...(out_ ?? up), use: 'leave' }
    }
  }
  // The horse, when the walk is long or there are foes about. It goes as far as the door.
  const horse = style.startsWith('ride') && s.t >= (memo.afoot ?? 0) && rules.horseOf(run)
  // Once chosen it stays chosen, or it would dither between a body and the horse.
  if (horse && (memo.horse || cost(horse) < 30 && (alive.length || goal && cost(goal) > cost(horse) + 14))) { memo.horse = true; goal = { x: horse.x, y: horse.y, id: 'horse', use: 'mount' } } else memo.horse = false
  if (goal?.any && offer && offer.kind !== 'board' && offer.kind !== 'talk' && Math.hypot(offer.x - goal.x, offer.y - goal.y) < 0.6 || goal?.use && offer?.kind === goal.use && (offer.id === goal.id || goal.use === 'chest' || goal.use === 'search') && !out.buy) out.use = !(memo.used > s.t - 20)
  if (out.use) memo.used = s.t
  const step = goal && fps.walkStep(world, plan, way(goal), p.x, p.y)
  if (step) go(step.x, step.y); else if (goal && far(goal) > 0.3) go(goal.x - p.x, goal.y - p.y)
  let face = Math.atan2(out.wy, out.wx), rise = 0

  // ---- Fighting ----
  if (target) {
    const d = far(target), dx = (target.x - p.x) / (d || 1), dy = (target.y - p.y) / (d || 1)
    // A hand is never still: the aim drifts around the foe, more so far away.
    face = Math.atan2(dy, dx) + (Math.sin(s.t / 19 + memo.seed) + Math.sin(s.t / 7.3 + memo.seed * 3)) * (raw ? 0.055 : 0.035)
    rise = Math.atan2(target.z + 1 - eye.z, d) + Math.sin(s.t / 13 + memo.seed * 2) * 0.02
    const side = Math.floor((s.t + memo.seed * 50) / 80) % 2 ? 1 : -1, want = target.kind === 'knife' ? 2.4 : target.kind === 'bruiser' ? 5 : 4
    if (d < want) go(-dx - dy * side * 0.6, -dy + dx * side * 0.6)
    else if (d > 10 && step) go(step.x, step.y) // There may be water in between, so keep to the path.
    else if (raw) go(0, 0), out.wx = out.wy = 0
    else go(-dy * side, dx * side)
    const has = (g, store) => p.guns.includes(g) && ((p.ammo[store] ?? 0) > 0 || p.clip[g] > 0)
    out.gun = d < 6 && has('shotgun', 'shell') ? 'shotgun' : has('rifle', 'round') && d > 4 ? 'rifle' : 'revolver'
    out.fire = ready && Math.abs(fps.turnTo(p.yaw, face)) < 0.14 && Math.abs(rise - p.pitch) < 0.12
    // Somebody who is down behind a crate is no target. A beginner fires at the crate, others wait until the head comes up, or walk round.
    const down = fps.foeInCover(world, s, target)
    if (down && !raw) { out.fire = false; if (!style.endsWith('cover') && step && d > 2.4) go(step.x, step.y) }
  } else if (p.clip[p.gun] < (world.guns[p.gun].clip ?? 0) && !alive.length) out.reload = true
  // Styles 'cover' and 'new cover': with nobody close, kneel behind the nearest low thing and fire over it, but not while somebody warns of a shot.
  if (style.endsWith('cover')) {
    const awake = alive.filter(f => f.mode !== 'asleep' && memo.known[f.id] > s.t - 240), close = awake.some(f => far(f) < 4.5 && /rush|brute/.test(fps.foeKind(world, f).role)), guns = awake.filter(f => fps.foeKind(world, f).role === 'shoot').sort((a, b) => far(a) - far(b)), gun = guns[0]
    if (!gun || close || s.marks.some(m => fps.inMark(world, s, { ...m, r: m.r + 0.35 }, p))) memo.hide = null
    else {
      if (memo.hide && (s.t > memo.hide.until || Math.hypot(memo.hide.x - p.x, memo.hide.y - p.y) < 0.2 && s.t % 30 === 0 && !(p.peek > s.t) && p.low === 1 && fps.coverFrom(world, s, gun) === 'open')) { memo.hide = null; memo.next = s.t + 60 }
      if (!memo.hide && !(memo.next > s.t)) { const c = world.player.crouch, spot = fps.coverSpot(world, s, p, { x: gun.x, y: gun.y, z: gun.z + 0.75 }, { down: c.tall * 0.6, up: c.eye, radius: world.player.radius, steps: 6 }); memo.hide = spot && { ...spot, until: s.t + 900 }; memo.next = s.t + 20 }
    }
    if (memo.hide) {
      const hx = memo.hide.x - p.x, hy = memo.hide.y - p.y, there = Math.hypot(hx, hy) < 0.2, by = there ? null : fps.walkStep(world, plan, way(memo.hide), p.x, p.y)
      if (!target) { face = fps.bearing(gun.x - p.x, gun.y - p.y); rise = 0 }
      if (!there) { if (by && Math.hypot(hx, hy) > 0.7) go(by.x, by.y); else go(hx, hy) }
      else {
        out.wx = out.wy = 0; out.kneel = true
        if (guns.some(f => f.mode === 'windup')) out.fire = false
        if (p.clip[p.gun] < (world.guns[p.gun].clip ?? 0) / 2 && !out.fire) out.reload = true
      }
    }
  }
  let warned = false
  for (const m of s.marks) {
    if (s.t - m.born < (raw ? 34 : 20) || !fps.inMark(world, s, { ...m, r: m.r + 0.35 }, p)) continue
    const lx = m.x2 - m.x, ly = m.y2 - m.y, at = lx || ly ? Math.max(0, Math.min(1, ((p.x - m.x) * lx + (p.y - m.y) * ly) / (lx * lx + ly * ly))) : 0
    const ax = p.x - m.x - lx * at, ay = p.y - m.y - ly * at
    if (Math.hypot(ax, ay) > 0.1) go(ax, ay); else go(-ly || 1, lx || 0)
    warned = true
  }
  for (const b of s.shots) {
    // Two bullets in five are noticed too late.
    if (b.mine || raw || Math.floor(Math.abs(b.vx + b.vy) * 1e5) % 5 < 2) continue
    const rx = p.x - b.x, ry = p.y - b.y, v = Math.hypot(b.vx, b.vy), along = (rx * b.vx + ry * b.vy) / v, off = (rx * -b.vy + ry * b.vx) / v
    if (along > 0.3 && along < 4 && Math.abs(off) < 0.5) go(-b.vy * (off < 0 ? -1 : 1), b.vx * (off < 0 ? -1 : 1))
  }
  // Slide off a wall instead of pushing at it.
  if (memo.x !== undefined && Math.hypot(p.x - memo.x, p.y - memo.y) < 0.004 && (out.wx || out.wy)) memo.stuck = (memo.stuck ?? 0) + 1; else memo.stuck = 0
  if (memo.stuck > 25) { const a = memo.seed * 7 + s.t / 20; go(Math.cos(a), Math.sin(a)); if (memo.stuck > 50) memo.stuck = 0 }
  memo.x = p.x; memo.y = p.y
  if (out.buy) go(0, 0), out.wx = out.wy = 0
  // In the saddle the stick is the reins: turn to where you want to go, slower for a sharp turn. The eyes stay on the target.
  if (p.ride) {
    let hx = out.wx, hy = out.wy
    if (!warned && !target && goal) { let x = p.x, y = p.y; for (let i = 0; i < 5; i++) { const next = fps.walkStep(world, plan, way(goal), x, y); if (!next) break; x += next.x; y += next.y } hx = x - p.x; hy = y - p.y }
    const off = fps.turnTo(p.ride.yaw, Math.atan2(hy, hx)), slow = goal && !target && far(goal) < 2.5
    out.reins = hx || hy ? { x: Math.max(-1, Math.min(1, off * 1.7)), y: Math.abs(off) > 1.3 ? 0.25 : Math.abs(off) > 0.5 || slow ? 0.45 : 1, run: !target && !slow && Math.abs(off) < 0.3 && far(goal ?? p) > 9 } : { x: 0, y: 0 }
  }
  // Between two crates there may be room for a walker and not for a horse. Then it gets off and walks for a while.
  if (!p.ride || !memo.rode || Math.hypot(p.x - memo.rode.x, p.y - memo.rode.y) > 0.4 || s.t < memo.rode.t) memo.rode = { x: p.x, y: p.y, t: s.t }
  else if (s.t - memo.rode.t > 100 && offer?.kind === 'off') { out.use = true; memo.afoot = s.t + 900 }
  out.crouch = !p.ride && out.kneel !== !!p.duck
  out.turn = Math.max(-0.075, Math.min(0.075, fps.turnTo(p.yaw, face) * 0.2))
  out.look = Math.max(-0.05, Math.min(0.05, (rise - p.pitch) * 0.2))
  return out
}
/** The same as the whole numbers a `go` command carries. */
export function keys(out, yaw, guns, aid) {
  const c = Math.cos(yaw), s = Math.sin(yaw), y = out.reins ? out.reins.y : out.wx * c + out.wy * s, x = out.reins ? out.reins.x : out.wy * c - out.wx * s
  return [Math.round(x * 100), Math.round(y * 100), Math.round(out.turn * 1e4), Math.round(out.look * 1e4), (out.fire ? 1 : 0) | (out.reload ? 2 : 0) | (out.use ? 4 : 0) | (out.drink ? 8 : 0) | (out.reins?.run ? 16 : 0) | (out.crouch ? 32 : 0), guns.indexOf(out.gun), aid]
}

/** For `change`: the player and one foe who shoots, with something low between them and room for both. */
const COVER = `const w = rules.worldOf(s.run), F = s.run.fps, p = F.player, f = F.foes.find(f => f.low === 1 && f.sees), from = { x: f.x, y: f.y, z: f.z + 0.75 }; let best = 99, q = null
  for (let y = 1; y < w.map.height - 1; y++) for (let x = 1; x < w.map.width - 1; x++) {
    const o = fps.coverSpot(w, F, { x: x + 0.5, y: y + 0.5 }, from, { down: 0.57, up: 0.82, steps: 0, near: 4, far: 10 }), d = o && Math.hypot(o.x - f.x, o.y - f.y)
    if (o && d < best && fps.lieRoom(w, F, fps.bearing(f.x - o.x, f.y - o.y), { ...o, z: f.z }).far > 1.7) { best = d; q = o }
  }
  Object.assign(p, { x: q.x, y: q.y, z: f.z, hp: 100, yaw: fps.bearing(f.x - q.x, f.y - q.y), pitch: 0, duck: false, flat: false, low: 0 }); F.foes = [f]; F.shots = []; F.marks = []`
const HIDDEN = 's.run.fps.foes.some(f => f.low === 1 && f.sees && f.mode === "walk" && s.run.at.door !== null && f.hp > 30)'

// Puts the player above into the page. `cityHand()` says what it would do now, `cityAhead(...)` plays on quickly.
const teach = code => {
  window.cityReady = (async () => {
    const { fps, storage } = await import('./sdk.js'), rules = await import('./rules.js'), { player, keys } = new Function('return {' + code + '}')()
    const manifest = await (await fetch('./game.manifest.json')).json(), guns = rules.GUN_LIST
    let memo = { seed: 2 }, hand = null
    window.cityHand = () => {
      const game = window.dryCreek, { run } = game.view(), screen = game.screen()
      if (screen !== 'play' || game.moving() || !run || run.over || run.wait) return { idle: true, screen, over: run?.over }
      if (hand?.t === run.fps.t && hand.moves === run.moves) return hand
      const p = run.fps.player, out = player(fps, rules, run, memo, window.cityStyle)
      return hand = { ...out, t: run.fps.t, moves: run.moves, args: keys(out, p.yaw, guns, 0), gun: out.gun && out.gun !== p.gun && p.guns.includes(out.gun) ? out.gun : null }
    }
    // Plays on without the screen until `test` is true, puts the result into the save slot and returns the state.
    window.cityAhead = async ({ mode = 'normal', free = false, seed = 5, until, change = '' }) => {
      const test = new Function('s', 'rules', 'return ' + until), edit = new Function('s', 'rules', 'fps', change)
      memo = { seed: 2 }
      let s = rules.town.step(rules.town.init(seed), [{ type: 'start', args: { mode, free } }])
      for (let i = 0; !test(s, rules); i++) {
        if (i > 90000 || s.run.over) throw Error('Never got there: ' + until)
        const o = player(fps, rules, s.run, memo)
        s = rules.town.step(s, [o.take !== null ? { type: 'take', args: { index: o.take } } : o.buy ? { type: 'buy', args: o.buy } : { type: 'go', args: keys(o, s.run.fps.player.yaw, guns, 1) }])
      }
      edit(s, rules, fps)
      await window.cityPlant(s)
    }
    // Leaves a save behind, as an older session would have. The game may save between the look and the write. Then look again.
    window.cityPlant = async state => {
      const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
      let done = 'conflict'
      for (let i = 0; i < 9 && done === 'conflict'; i++) {
        const revision = (await slot.load())?.revision ?? 0
        done = await slot.commit({ gameId: manifest.id, seed: 7, tick: 40, pending: [], backlog: 0, revision: revision + 1, saveVersion: manifest.saveVersion ?? 1, state }, revision)
      }
      slot.close()
      if (done !== 'ok') throw Error('Could not plant a save: ' + done)
    }
  })()
}
const tools = p => {
  const view = () => p.evaluate(() => window.dryCreek.view())
  const screen = (name, timeout = 15000) => p.waitForFunction(n => window.dryCreek?.screen() === n && !window.dryCreek.moving(), name, { timeout }).catch(async e => {
    throw Error(`No ${name} screen: ` + await p.evaluate(() => JSON.stringify({ screen: window.dryCreek?.screen(), moving: window.dryCreek?.moving(), at: window.dryCreek?.view().run?.at, note: document.querySelector('#save').textContent })), { cause: e })
  })
  const ready = () => p.waitForSelector('#play:enabled', { timeout: 40000 }).catch(async e => { throw Error('Not ready: ' + await p.locator('#play').textContent(), { cause: e }) })
  return { view, screen, ready, open: async () => { await p.reload(); await ready() }, saved: () => p.waitForFunction(() => document.querySelector('#save').textContent === 'Saved' && !window.dryCreek.saving()) } // The label still says so from the save before.
}

export default async ({ page, context, url, width, height, shot, layout, assert }) => {
  const code = `player: ${player}, keys: ${keys}`.replace('player: function player', 'player: function').replace('keys: function keys', 'keys: function')
  const { view, screen, ready, open, saved } = tools(page)
  page.setDefaultTimeout(15000)
  await page.addInitScript(teach, code)
  await page.goto(url); await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // Every live control is on the screen and nothing covers it.
  const check = async name => {
    await layout()
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled).flatMap(b => {
      const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      return r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth ? b.closest('.card, .it-rack, .it-rows, .it-grid') ? [] : ['off screen: ' + (b.id || b.textContent)] : hit !== b && !b.contains(hit) ? ['covered: ' + (b.id || b.textContent)] : []
    })), [], name)
    await shot(name)
  }

  // ---- Real fingers. Each has an id, so three can be down at once. ----
  const cdp = await context.newCDPSession(page), fingers = new Map()
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, { x, y }]) => ({ id, x: Math.round(x), y: Math.round(y) })) })
  const put = async (id, x, y) => { const known = fingers.has(id); fingers.set(id, { x, y }); await send(known ? 'touchMove' : 'touchStart') }
  const lift = async id => { const at = fingers.get(id); if (!fingers.delete(id)) return; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x: Math.round(at.x), y: Math.round(at.y) }] }) }
  const liftAll = async () => { for (const id of [...fingers.keys()]) await lift(id) }
  const stick = { x: width * 0.2, y: height * 0.7 }, rest = { x: width * 0.66, y: height * 0.36 }
  const hint = text => page.waitForFunction(t => document.querySelector('#hint').textContent.includes(t), text)

  // ---- Title and the first minute ----
  await check('01-title')
  await page.locator('#settings-open').tap(); await screen('settings')
  assert.match(await page.locator('[data-option=aid]').textContent(), /Aim help.*Strong/)
  await page.locator('[data-option=music]').tap(); await check('02-settings')
  await page.locator('#settings-back').tap(); await screen('title')
  await titleLooks({ page, assert, screen })
  await page.locator('#play').tap(); await screen('setup'); await check('03-new-game')
  await page.locator('[data-mode=normal]').tap(); await page.locator('#story-start').tap(); await screen('play')
  await hint('right side to look'); await page.waitForTimeout(250); await check('04-street')
  const start = (await view()).run.fps.player
  await put(2, rest.x, rest.y); for (let i = 1; i <= 20; i++) await put(2, rest.x + i * 5, rest.y); await lift(2)
  const turned = (await view()).run.fps.player.yaw - start.yaw
  assert.ok(turned > 0.45 && turned < 0.95, 'a drag of 100 pixels turned ' + turned)
  await put(2, rest.x, rest.y); for (let i = 1; i <= 20; i++) await put(2, rest.x - i * 5, rest.y); await lift(2)
  await hint('left side to walk')
  await put(1, stick.x, stick.y); await put(1, stick.x + 4, stick.y - 50); await page.waitForTimeout(500); await check('05-walking'); await liftAll()
  const walked = (await view()).run.fps.player
  assert.ok(Math.hypot(walked.x - start.x, walked.y - start.y) > 0.8, 'the stick walks')

  // Three fingers play on: the player above decides, the fingers do it. Doors, talk, shops and the board are tapped.
  const fire = async () => { const b = await page.locator('#fire').boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }, button = await fire(), seen = new Set(), bought = []
  const once = async (name, test = true) => { if (test && !seen.has(name)) { seen.add(name); await check(name) } }
  // In a shop: tap the thing, then the button that names the price. The smith keeps gear and guns apart.
  const buy = async id => {
    const row = page.locator(`[data-key="shop ${id}"]`)
    if (!await row.isVisible()) await page.locator('.items [data-tab][aria-pressed=false]').first().tap()
    await row.tap(); await page.locator('.it-card .it-main').tap()
  }
  const shut = () => page.locator('.items > header .it-btn').tap()
  const play = async (done, most = 200000) => {
    const from = Date.now()
    let last = 0
    for (;;) {
      const hand = await page.evaluate(() => window.cityHand())
      if (hand.idle) {
        if (fingers.size) await liftAll()
        if (hand.screen === 'talk') { await once('talk'); await page.locator('#talk-done').tap() }
        else if (hand.screen === 'goods') await shut()
        else if (hand.screen === 'board') { await once('board'); await page.locator('[data-poster="1"]').tap() }
        else if (hand.screen !== 'play') return hand
        else await page.waitForTimeout(30)
      } else if (hand.use || hand.buy || hand.take !== null) {
        await liftAll()
        // The button follows the player ten times a second, so it may be gone again. The next look decides.
        await page.locator('#offer').tap({ timeout: 700 }).catch(() => {})
        await page.waitForTimeout(120)
        if (hand.buy && await page.evaluate(() => window.dryCreek.screen()) === 'goods') {
          await once('shop'); await buy(hand.buy.id); bought.push(hand.buy.id)
          await shut()
        }
      } else {
        const ticks = Math.min(4, Math.max(1, hand.t - last)), [x, y] = hand.args
        last = hand.t
        // With a finger of its own: the test tool's own tap would make the browser forget the others.
        const tonic = hand.drink && await page.locator('#tonic').boundingBox()
        if (tonic) { await put(4, tonic.x + tonic.width / 2, tonic.y + tonic.height / 2); await lift(4) }
        if (hand.crouch) { const b = await page.locator('#crouch').boundingBox(); await put(5, b.x + b.width / 2, b.y + b.height / 2); await lift(5) }
        if (x || y) { if (!fingers.has(1)) await put(1, stick.x, stick.y); await put(1, stick.x + x * 0.52, stick.y - y * 0.52) } else await lift(1)
        let at = fingers.get(2)
        if (at && (at.x < width * 0.35 || at.x > width - 8 || at.y < 70 || at.y > height * 0.6)) { await lift(2); at = null }
        if (!at) { await put(2, rest.x, rest.y); at = rest }
        await put(2, at.x + hand.turn * ticks / 0.0068, at.y - hand.look * ticks / 0.0068)
        if (hand.fire) { if (!fingers.has(3)) await put(3, button.x, button.y) } else await lift(3)
        if (hand.gun) { await liftAll(); await page.locator(`[data-gun=${hand.gun}]`).tap({ timeout: 700 }).catch(() => {}) }
      }
      if (await done?.(await view())) { await liftAll(); return hand }
      if (Date.now() - from > most) { await shot('stuck'); throw Error('Took too long: ' + JSON.stringify([hand, [...fingers], await page.evaluate(() => { const { run } = window.dryCreek.view(), p = run.fps.player; return { at: run.at, step: run.step, t: run.fps.t, x: p.x, y: p.y, screen: window.dryCreek.screen(), offer: document.querySelector('#offer').textContent } })])) }
    }
  }
  await play(s => s.run.step === 1, 45000)
  await play(s => s.run.fps.foes.some(f => f.mode === 'windup' || f.mode === 'walk')); await shot('06-saloon')
  await play(s => s.run.stopped > 0)
  await page.locator('#chart-open').tap(); await page.waitForTimeout(150); await shot('07-map'); await page.locator('#chart-open').tap()

  // ---- Pause, then reload in the middle of the fight, also without a network ----
  await page.locator('#pause').tap(); await screen('paused')
  const held = await view()
  await page.waitForTimeout(300)
  assert.deepEqual(await view(), held, 'a pause holds the clock')
  await check('08-paused'); await changeLooks({ page, assert, shot, screen, view }); await saved(); await open()
  assert.deepEqual((await view()).run, held.run, 'a reload goes on from the same moment')
  await context.setOffline(true); await open()
  assert.deepEqual((await view()).run, held.run, 'and so does one without a network')
  assert.equal(await page.locator('#play').textContent(), 'Continue')
  assert.match(await page.evaluate(() => Object.values(localStorage).join()), /"music":false/)
  await page.locator('#play').tap(); await screen('play')
  await play(s => s.run.step === 2 && s.run.at.door === null)
  await context.setOffline(false)

  // ---- Later moments, from saves made by the same player ----
  const jump = async (name, plan) => {
    await page.evaluate(p => window.cityReady.then(() => window.cityAhead(p)), plan)
    await open(); await page.locator('#play').tap(); await screen('play')
    await page.waitForTimeout(300); await check(name)
  }
  const at = name => `rules.nameAt(s.run) === '${name}'`
  await jump('09-street-fight', { until: `${at('street')} && s.run.ambush && s.run.fps.foes.some(f => f.mode === 'windup')` })
  // Riders in the same fight, one of them about to shoot.
  await jump('09-riders', { until: `${at('street')} && s.run.ambush && s.run.fps.foes.some(f => f.kind === 'rider' && f.mode === 'windup' && f.sees && Math.hypot(f.x - s.run.fps.player.x, f.y - s.run.fps.player.y) < 9)`, change: "const p = s.run.fps.player, f = s.run.fps.foes.find(f => f.kind === 'rider' && f.mode === 'windup'); p.hp = 100; p.yaw = fps.bearing(f.x - p.x, f.y - p.y); p.pitch = 0" })
  // On the horse: the stick is the reins, the other thumb looks and shoots, a reload goes on in the saddle, and the button gets off.
  await jump('09-horse', { until: `${at('street')} && s.run.step === 2 && !s.run.ambush && s.run.horse && !rules.trouble(s.run)`, change: "const p = s.run.fps.player, h = s.run.horse, side = [1, -1].map(n => ({ x: h.x - n * Math.sin(h.yaw) * 1.1, y: h.y + n * Math.cos(h.yaw) * 1.1 })).find(o => !rules.worldOf(s.run).map.walls[Math.floor(o.y) * rules.worldOf(s.run).map.width + Math.floor(o.x)]); Object.assign(p, side, { yaw: h.yaw, pitch: 0, hp: 100 }); s.run.bodies = []" })
  assert.equal(await page.locator('#offer').textContent(), 'Get on your horse')
  await page.locator('#offer').tap(); await page.waitForFunction(() => window.dryCreek.view().run.fps.player.ride); await hint('to ride'); await page.waitForTimeout(600); await check('09-in-the-saddle')
  assert.ok(await page.locator('#dodge').isHidden() && await page.locator('#crouch').isHidden(), 'nobody ducks or dodges on a horse')
  const mounted = (await view()).run.fps.player
  await put(1, stick.x, stick.y); await put(1, stick.x + 6, stick.y - 90); await page.waitForTimeout(1300)
  await put(2, rest.x, rest.y); for (let i = 1; i <= 10; i++) await put(2, rest.x + i * 6, rest.y); await put(3, button.x, button.y); await page.waitForTimeout(150); await shot('09-gallop'); await lift(3); await lift(2)
  const rode = (await view()).run.fps.player
  assert.ok(Math.hypot(rode.x - mounted.x, rode.y - mounted.y) > 5 && rode.ride.pace > 0.03, 'the stick rides: ' + JSON.stringify([mounted.x, mounted.y, rode.x, rode.y, rode.ride]))
  assert.ok(rode.clip.revolver < mounted.clip.revolver || rode.reload, 'and the gun fires from the saddle')
  await liftAll(); await page.waitForTimeout(900); await page.locator('#pause').tap(); await screen('paused'); await saved(); const saddle = (await view()).run; await open(); assert.deepEqual((await view()).run, saddle, 'a reload goes on in the saddle')
  await page.locator('#play').tap(); await screen('play'); await page.waitForTimeout(300); assert.equal(await page.locator('#offer').textContent(), 'Get off'); await page.locator('#offer').tap()
  await page.waitForFunction(() => !window.dryCreek.view().run.fps.player.ride && window.dryCreek.view().run.horse); await page.waitForTimeout(500); await check('09-off-again')
  // Behind something low, with somebody who hides as well. Kneel, lie, up on the knees, fire over it, and beat them.
  await jump('09-cover', { until: HIDDEN, change: COVER })
  const sign = word => page.waitForFunction(w => document.querySelector('.stance').dataset.cover === w, word, { timeout: 9000, polling: 30 }), low = n => page.waitForFunction(n => window.dryCreek.view().run.fps.player.low === n, n)
  assert.ok(await page.locator('#prone').isHidden(), 'Lie is there once the player kneels')
  await page.locator('#crouch').tap(); await low(1); await sign('Covered'); await check('09-kneeling')
  await page.locator('#prone').tap(); await low(2); await sign('Covered'); await page.waitForFunction(() => document.querySelector('.stance').dataset.blocked === 'true'); await check('09-lying')
  await page.locator('#crouch').tap(); await low(1)
  await put(3, button.x, button.y); await page.waitForTimeout(120); await lift(3); await sign('Head up')
  await page.evaluate(() => { window.cityStyle = 'cover' })
  await play(s => s.run.fps.foes.every(f => f.mode === 'broken') || s.run.wait > 0, 60000)
  assert.ok((await view()).run.fps.foes.every(f => f.mode === 'broken'), 'beaten from behind cover'); await shot('09-beaten')
  await page.evaluate(() => { window.cityStyle = undefined })
  await jump('10-shop', { until: `${at('Blacksmith')} && rules.offer(s.run)?.shop`, change: 's.run.fps.player.ammo.cash = 90; s.run.shotgun = undefined; delete s.run.shotgun' })
  const cash = (await view()).run.fps.player.ammo.cash
  await page.locator('#offer').tap(); await screen('goods'); await check('11-counter')
  await buy('vest')
  assert.ok((await view()).run.fps.player.ammo.cash < cash, 'the smith took the money')
  assert.match(await page.locator('.it-card').textContent(), /Yours/)
  await shut(); await screen('play')
  // Somebody else is shopping too.
  await page.waitForFunction(() => /“/.test(document.querySelector('#hint').textContent), undefined, { timeout: 60000 }); await shot('12-customer')
  // The locker at the office, and the pack.
  await jump('11-office', { until: `${at('Sheriff')} && s.run.step > 0`, change: 'Object.assign(s.run.fps.player, { x: rules.SAFE.x, y: rules.SAFE.y + 1, hp: 40 }); Object.assign(s.run.fps.player.ammo, { tonic: 3, shell: 30 })' })
  await page.locator('#offer').tap(); await screen('goods'); await check('11-locker')
  await page.locator('[data-key="bag shell"]').tap(); await page.locator('.it-card .it-main').tap()
  assert.equal((await view()).run.locker.shell, 30); assert.equal((await view()).run.fps.player.ammo.shell, 0)
  await page.locator('[data-key="vault shell"]').tap(); await page.locator('.it-card .it-main').tap()
  assert.equal((await view()).run.fps.player.ammo.shell, 30); await shut(); await screen('play')
  await page.locator('#pack-open').tap(); await screen('goods')
  await page.locator('[data-key="bag tonic"]').tap(); await page.locator('.it-card .it-main').tap()
  assert.ok((await view()).run.fps.player.hp > 40, 'a tonic from the pack'); await check('11-pack'); await shut(); await screen('play')
  // Another tab took the save while the locker was open. The game stops, instead of going on without saving.
  await page.locator('#offer').tap(); await screen('goods'); await takeOver(page); await page.locator('[data-key="bag shell"]').tap(); await page.locator('.it-card .it-main').tap()
  await page.waitForFunction(() => document.querySelector('#save.bad')); await shut(); await screen('paused')
  await jump('12-door', { until: `${at('street')} && rules.offer(s.run)?.kind === 'enter' && !rules.offer(s.run).shut` }); await takeOver(page)
  // The game saves by itself every few seconds as well. When that comes before the tap it has stopped already, and the button is gone.
  await page.locator('#offer').tap({ timeout: 6000 }).catch(() => {}); await page.waitForFunction(() => document.querySelector('#save.bad')); await screen('paused')
  await jump('13-boss', { until: "s.run.fps.foes.some(f => f.kind === 'harrow' && f.phase === 1) && s.run.fps.marks.length > 1" })
  // A fight in real time.
  await page.evaluate(() => { window.gaps = []; let last = 0; const each = now => { if (last) window.gaps.push(now - last); last = now; requestAnimationFrame(each) }; requestAnimationFrame(each) })
  const stop = Date.now() + 6000
  await play(() => Date.now() > stop)
  const gaps = (await page.evaluate(() => window.gaps)).sort((a, b) => a - b), picture = await page.evaluate(() => window.dryCreek.picture())
  assert.ok(picture.calls < 120, picture.calls + ' draw calls')

  // Knocked out: patched up at the door, and the story goes on.
  await jump('14-before-fall', { until: `${at('Jail')} && s.run.fps.foes.some(f => f.mode === 'windup')`, change: 's.run.fps.player.hp = 1' })
  await page.waitForFunction(() => window.dryCreek.view().run.wait > 0, undefined, { timeout: 30000 }); await shot('15-down')
  await page.waitForFunction(() => window.dryCreek.view().run.falls === 1 && !window.dryCreek.view().run.wait)
  await hint('Patched up')

  // The end of the story, and on to the contract board by hand.
  await jump('16-tell-june', { until: "s.run.step === 4 && rules.offer(s.run)?.id === 'june'" })
  await page.locator('#offer').tap(); await screen('talk'); await page.locator('#talk-done').tap(); await screen('result')
  await check('17-finished')
  await page.locator('#stay').tap(); await screen('play')
  await jump('18-contract', { free: true, seed: 8, until: "rules.offer(s.run)?.kind === 'board'" })
  // By hand from the board to the first fight, and the way home once the job is done. The middle goes quickly.
  await play(s => s.run.job && s.run.at.door !== null && s.run.fps.foes.some(f => f.mode === 'broken'), 120000); await shot('18-on-a-job')
  await jump('19-job-done', { free: true, seed: 8, until: 's.run.job?.done && !s.run.fps.shots.length' })
  const paid = (await view()).run.fps.player.ammo.cash
  await play(s => s.run.jobs === 1 && !s.run.job, 240000)
  const back = (await view()).run
  assert.ok(!back.away && back.fps.player.ammo.cash >= paid, 'home again, with the money'); await shot('19-paid')

  // ---- The graphics chip goes away: say so, and nothing is lost ----
  await jump('20-before-loss', { until: 's.run.t > 300' })
  await page.evaluate(() => document.querySelector('#view canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await screen('paused')
  assert.match(await page.locator('#save').textContent(), /graphics stopped/i)
  assert.ok(await page.locator('#resume').isDisabled())

  // ---- A whole save these rules refuse: say so, and only start again when asked ----
  await page.evaluate(() => window.cityPlant({ games: 'many' }))
  await page.reload(); await page.waitForSelector('#fresh:visible')
  assert.match(await page.locator('#play').textContent(), /cannot be opened/)
  await check('21-unreadable')
  await page.locator('#fresh').tap(); await ready()
  assert.equal((await view()).run, null)

  const report = { width, bought, falls: (await view()).run?.falls ?? 0, ...picture, frameMs: { median: Math.round(gaps[gaps.length >> 1]), p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]) } }
  // Finish touch play first so a page closing on failure cannot mask it with a desktop error.
  if (width < height) report.desk = await desk({ context, url, code, assert })
  return report
}

// ---- A desk with a mouse, keys and a gamepad ----
async function desk({ context, url, code, assert }) {
  const wide = await context.browser().newContext({ viewport: { width: 1300, height: 871 } }), page = await wide.newPage(), errors = []
  page.setDefaultTimeout(15000)
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(teach, code)
  const { view, screen, ready, open, saved } = tools(page), shot = name => page.screenshot({ path: `dist/xcartridge-sdk/browser/city-fps-desk-${name}.png` })
  await page.goto(url); await ready(); await shot('title')
  await page.locator('#play').click(); await screen('setup'); await page.locator('#story-start').click(); await screen('play')
  await page.waitForFunction(() => document.pointerLockElement?.id === 'front')
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('Move the mouse'))
  let x = 650, y = 400, down = false
  const held = new Set(), key = async (code, on) => { if (on === held.has(code)) return; on ? held.add(code) : held.delete(code); await page.keyboard[on ? 'down' : 'up'](code) }
  const still = async () => { for (const k of [...held]) await key(k, false); if (down) { down = false; await page.mouse.up() } }
  const play = async done => {
    const from = Date.now()
    let last = 0
    for (;;) {
      const hand = await page.evaluate(() => window.cityHand())
      if (hand.idle) {
        await still()
        if (['talk', 'board', 'goods'].includes(hand.screen)) { await page.keyboard.press('KeyE'); await page.waitForTimeout(80) } else if (hand.screen !== 'play') return hand; else await page.waitForTimeout(30)
      } else if (hand.use || hand.buy) {
        await still(); await page.keyboard.press('KeyE'); await page.waitForTimeout(150)
        if (hand.buy && await page.evaluate(() => window.dryCreek.screen()) === 'goods') {
          const row = page.locator(`[data-key="shop ${hand.buy.id}"]`)
          if (!await row.isVisible()) await page.locator('.items [data-tab][aria-pressed=false]').first().click()
          await row.click(); await page.locator('.it-card .it-main').click(); await page.keyboard.press('KeyE'); await page.waitForTimeout(80) }
      }
      else {
        const ticks = Math.min(4, Math.max(1, hand.t - last)), [ax, ay] = hand.args
        last = hand.t
        await key('KeyD', ax > 38); await key('KeyA', ax < -38); await key('KeyW', ay > 38); await key('KeyS', ay < -38)
        if (x < 100 || x > 1200) await page.mouse.move(x = 650, y)
        await page.mouse.move(x += Math.round(hand.turn * ticks / 0.0023), y = Math.max(20, Math.min(850, y - Math.round(hand.look * ticks / 0.0023))))
        if (hand.fire !== down) { down = hand.fire; await page.mouse[down ? 'down' : 'up']() }
        if (hand.gun) await page.keyboard.press({ revolver: '1', shotgun: '2', rifle: '3' }[hand.gun] ?? 'KeyQ')
      }
      if (await done(await view())) { await still(); return hand }
      if (Date.now() - from > 200000) { await shot('stuck'); throw Error('The desk player took too long') }
    }
  }
  await play(s => s.run.step === 1)
  await play(s => s.run.stopped > 0); await shot('saloon')
  // Letting the mouse go pauses the game, and Resume takes it back.
  await page.evaluate(() => document.exitPointerLock()); await screen('paused'); await shot('paused')
  await page.locator('#resume').click(); await screen('play')
  await page.waitForFunction(() => document.pointerLockElement?.id === 'front', undefined, { timeout: 5000 })
  await play(s => s.run.step === 2)
  await page.keyboard.press('Escape'); await page.evaluate(() => document.exitPointerLock()); await screen('paused'); await saved()

  // The browser says no to the mouse: drag to look, the right button to fire.
  await page.evaluate(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new DOMException('No', 'NotAllowedError')) })
  await page.locator('#resume').click(); await screen('play')
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('mouse stays free'), undefined, { timeout: 5000 })
  const yaw = (await view()).run.fps.player.yaw
  await page.mouse.move(600, 400); await page.mouse.down(); await page.mouse.move(700, 400, { steps: 8 }); await page.mouse.up()
  await page.waitForTimeout(80)
  const swung = (await view()).run.fps.player.yaw - yaw
  assert.ok(Math.abs(swung - 0.5) < 0.12, 'dragging 100 pixels turned ' + swung)
  // A gamepad: left stick walks, right stick turns, right trigger fires, A opens doors, Start pauses and goes on.
  await page.evaluate(() => {
    const button = on => ({ pressed: on, value: +on, touched: on })
    window.pad = { axes: [0, 0, 0, 0], down: [] }
    navigator.getGamepads = () => [{ id: 'Test pad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: window.pad.axes, buttons: Array.from({ length: 17 }, (_, i) => button(window.pad.down.includes(i))) }]
  })
  const press = async (axes, buttons, ms = 120) => { await page.evaluate(p => { window.pad = p }, { axes, down: buttons }); await page.waitForTimeout(ms) }, rest = [0, 0, 0, 0]
  await press(rest, [])
  const seen = { walks: false, turns: false, fires: false }
  let last = (await view()).run.fps.player
  for (let i = 0; i < 40 && !(seen.walks && seen.turns && seen.fires); i++) {
    await press([0, -1, 0.9, 0], i % 3 ? [7] : [])
    const now = (await view()).run.fps.player
    seen.turns ||= now.yaw !== last.yaw; seen.walks ||= Math.hypot(now.x - last.x, now.y - last.y) > 0.05; seen.fires ||= now.clip[now.gun] < last.clip[last.gun]
    last = now
  }
  await press(rest, [])
  assert.deepEqual(seen, { walks: true, turns: true, fires: true }, 'the gamepad plays')
  // Down on the knees, down on the ground, up to the knees and up again: with the gamepad, then with the keys.
  const low = async () => { await page.waitForTimeout(80); await page.evaluate(async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame) }); /* a busy computer draws slower than 80 ms */ const p = (await view()).run.fps.player; return p.flat ? 2 : p.duck ? 1 : 0 }, stances = []
  if (await low()) { await press(rest, [13]); await press(rest, []) }
  for (const b of [13, 14, 13, 13]) { await press(rest, [b]); await press(rest, []); stances.push(await low()) }
  for (const k of ['KeyC', 'KeyZ', 'KeyC', 'KeyC']) { await page.keyboard.press(k); stances.push(await low()) }
  assert.deepEqual(stances, [1, 2, 1, 0, 1, 2, 1, 0], 'kneeling and lying by gamepad and keys')
  await press(rest, [9]); await screen('paused'); await press(rest, []); await press(rest, [9]); await screen('play'); await press(rest, []); await press(rest, [9]); await screen('paused'); await press(rest, []); await saved()
  await page.evaluate(() => window.cityAhead({ until: "rules.nameAt(s.run) === 'street' && rules.offer(s.run)?.kind === 'enter'" }))
  await open(); await page.locator('#play').click(); await screen('play')
  await page.keyboard.press('KeyE'); await page.waitForFunction(() => window.dryCreek.view().run.at.door !== null)
  assert.deepEqual(errors, [])
  // A browser without WebGL says so, and what is saved stays.
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : get.call(this, kind, ...more) } })
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#play').textContent === 'No 3D here')
  assert.match(await page.locator('#story').textContent(), /needs 3D graphics/)
  await wide.close()
  return 'mouse, keys and gamepad'
}
