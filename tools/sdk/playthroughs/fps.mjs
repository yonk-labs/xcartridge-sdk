// Plays Signal Station like a person with some practice: sees a foe, needs a moment, aims a little off, steps out of
// marked floor, picks the tool that fits, looks up and down at ledges, and looks for cards and patch kits. It knows only what a player can see and the map.
// `style` 'hold' only walks on and holds the fire button. It has to stand alone, because it also runs inside the page.
// Returns what `go` commands use: walking in the world, a turn in radians, and buttons.
export function player(fps, world, s, memo, style = 'decent') {
  const p = s.player, { map } = world, eye = fps.eyes(world, p), far = o => Math.hypot(o.x - p.x, o.y - p.y)
  const out = { wx: 0, wy: 0, turn: 0, look: 0, fire: false, reload: false, gun: undefined }
  const go = (x, y) => { const n = Math.hypot(x, y) || 1; out.wx = x / n; out.wy = y / n }
  // Doors the player could open count as open when planning a way.
  const plan = { doors: map.doors.map((d, i) => (s.doors[i] >= 1 || !d.key || p.keys.includes(d.key) ? 1 : 0)) }
  const seen = s.foes.filter(f => f.mode !== 'broken' && far(f) < 13 && fps.clearLine(world, s, eye, { x: f.x, y: f.y, z: f.z + world.foes[f.kind].tall / 2 })
    && (far(f) < 2.5 || Math.abs(fps.turnTo(p.yaw, fps.bearing(f.x - p.x, f.y - p.y))) < 0.7 || memo.known?.[f.id] > s.t - 90))
  memo.known ??= {}
  for (const f of seen) memo.known[f.id] = s.t
  // The nearest one, Mites first. Stay on it unless another is clearly nearer.
  const pull = f => far(f) - (f.kind === 'mite' ? 1 : 0) - (f.id === memo.target ? 0.8 : 0), target = seen.sort((a, b) => pull(a) - pull(b))[0]
  if (memo.target !== target?.id) { memo.target = target?.id; memo.since = s.t }
  const ready = s.t - memo.since >= 24

  // ---- Where to go ----
  const steps = new Map(), way = o => { const k = o.x + ',' + o.y; if (!steps.has(k)) steps.set(k, fps.walkField(world, plan, o.x, o.y)); return steps.get(k) }
  const here = Math.floor(p.y) * map.width + Math.floor(p.x), cost = o => { const n = way(o)[here]; return n < 0 ? Infinity : n }
  // Heaters not yet lit. A new map, or a clock that went back, starts the list again.
  if (memo.map !== map || s.t < memo.last) { memo.lit = memo.map === map ? memo.lit : []; memo.map = map; memo.goal = null; memo.think = 0; memo.known = {} }
  memo.last = s.t
  const heaters = map.things.filter(t => t.kind === 'heater' && !memo.lit.includes(t.x * 99 + t.y))
  for (const l of heaters) if (far(l) < 1) memo.lit.push(l.x * 99 + l.y)
  if (!(memo.think > s.t) || !memo.goal || far(memo.goal) < 0.45) {
    const wants = s.items.map(i => {
      const what = world.items[i.kind]
      const worth = what.key ? 6 : what.gun ? (p.guns.includes(what.gun) ? 99 : 0) : what.heal ? (p.hp > 80 ? 99 : p.hp < 50 ? -8 : 5) : p.guns.length < 2 || p.ammo.cells > 18 ? 99 : 7
      return { x: i.x, y: i.y, cost: worth === 99 ? Infinity : cost(i) + worth }
    }).filter(w => w.cost < Infinity)
    const exit = map.things.find(t => t.kind === 'exit'), boss = s.foes.find(f => f.kind === 'array' && f.mode !== 'broken')
    if (exit && cost(exit) < Infinity) wants.push({ x: exit.x, y: exit.y, cost: cost(exit) + 14 })
    for (const l of heaters) if (far(l) < 6 && cost(l) < 9) wants.push({ x: l.x, y: l.y, cost: 0 })
    if (boss) wants.push({ x: boss.x, y: boss.y, cost: 60 })
    memo.goal = wants.sort((a, b) => a.cost - b.cost)[0] ?? null
    memo.think = s.t + 45
  }
  const step = memo.goal && fps.walkStep(world, plan, way(memo.goal), p.x, p.y)
  if (step) go(step.x, step.y)
  else if (memo.goal) go(memo.goal.x - p.x, memo.goal.y - p.y)
  let face = Math.atan2(out.wy, out.wx), rise = 0

  // ---- Fighting ----
  if (target) {
    const d = far(target), dx = (target.x - p.x) / (d || 1), dy = (target.y - p.y) / (d || 1)
    // A hand is never still: the aim drifts around the foe.
    face = Math.atan2(dy, dx) + (Math.sin(s.t / 19 + memo.seed) + Math.sin(s.t / 7.3 + memo.seed * 3)) * 0.06
    // Level where it can be, else at the nearest part that is well inside the foe.
    const tall = world.foes[target.kind].tall
    rise = Math.atan2(Math.max(target.z + tall * 0.3, Math.min(target.z + tall * 0.7, eye.z)) - eye.z, d) + Math.sin(s.t / 13 + memo.seed * 2) * 0.03
    if (style === 'decent') {
      const side = Math.floor((s.t + memo.seed * 50) / 70) % 2 ? 1 : -1, want = target.kind === 'mite' ? 1.9 : 4
      // One that has not noticed is shot on the way past.
      if (target.mode !== 'asleep') {
        if (d < want) go(-dx * 1.2 - dy * side * 0.5, -dy * 1.2 + dx * side * 0.5)
        else if (d > 6.5) go(dx - dy * side * 0.7, dy + dx * side * 0.7)
        else go(-dy * side, dx * side)
      }
      const crowd = seen.filter(f => Math.hypot(f.x - target.x, f.y - target.y) < 1.4).length
      if (p.ammo.flares > 0 && p.guns.includes('flare') && d > 2.4 && d < 9 && (target.hp > 70 || crowd > 1)) out.gun = 'flare'
      else if (p.ammo.cells > 0 && p.guns.includes('arc') && d < 2.8) out.gun = 'arc'
      else out.gun = 'bolt'
    }
    out.fire = ready && Math.abs(fps.turnTo(p.yaw, face)) < 0.3 && Math.abs(rise - p.pitch) < 0.2 && (style === 'hold' || d < 9)
    if (out.gun === 'flare' && d < 2) out.fire = false
  } else if (style === 'decent' && p.clip.bolt < 7 && p.gun === 'bolt') out.reload = true
  if (style === 'decent') {
    // Get out of marked floor, a moment after seeing it.
    for (const m of s.marks) {
      if (s.t - m.born < 24 || !fps.inMark(world, s, { ...m, r: m.r + 0.3 }, p)) continue
      const lx = m.x2 - m.x, ly = m.y2 - m.y, at = lx || ly ? Math.max(0, Math.min(1, ((p.x - m.x) * lx + (p.y - m.y) * ly) / (lx * lx + ly * ly))) : 0
      const ax = p.x - m.x - lx * at, ay = p.y - m.y - ly * at
      if (Math.hypot(ax, ay) > 0.1) go(ax, ay); else go(-ly || 1, lx || 0)
    }
    for (const b of s.shots) {
      // Two bolts in five are noticed too late.
      if (b.mine || Math.floor(Math.abs(b.vx + b.vy) * 1e5) % 5 < 2) continue
      const rx = p.x - b.x, ry = p.y - b.y, v = Math.hypot(b.vx, b.vy), along = (rx * b.vx + ry * b.vy) / v, off = (rx * -b.vy + ry * b.vx) / v
      if (along > 0.3 && along < 3 && Math.abs(off) < 0.45) go(-b.vy * (off < 0 ? -1 : 1), b.vx * (off < 0 ? -1 : 1))
    }
  } else out.fire = true
  // Slide off a wall instead of pushing at it.
  if (memo.x !== undefined && Math.hypot(p.x - memo.x, p.y - memo.y) < 0.004 && (out.wx || out.wy)) memo.stuck = (memo.stuck ?? 0) + 1; else memo.stuck = 0
  if (memo.stuck > 25) { const a = memo.seed * 7 + s.t / 20; go(Math.cos(a), Math.sin(a)); if (memo.stuck > 50) memo.stuck = 0 }
  memo.x = p.x; memo.y = p.y
  const turn = fps.turnTo(p.yaw, face)
  out.turn = Math.max(-0.06, Math.min(0.06, turn * 0.18))
  out.look = Math.max(-0.04, Math.min(0.04, (rise - p.pitch) * 0.18))
  return out
}
/** The same as the whole numbers a `go` command carries. */
export function keys(out, yaw, tools, aid) {
  const c = Math.cos(yaw), s = Math.sin(yaw), y = out.wx * c + out.wy * s, x = out.wy * c - out.wx * s
  return [Math.round(x * 100), Math.round(y * 100), Math.round(out.turn * 1e4), Math.round(out.look * 1e4), (out.fire ? 1 : 0) | (out.reload ? 2 : 0), tools.indexOf(out.gun), aid]
}

// Puts the player above into the page. `fpsHand()` says what it would do now, `fpsAhead(...)` plays a level quickly.
const teach = code => {
  window.fpsReady = (async () => {
    const { fps, storage } = await import('./sdk.js'), rules = await import('./rules.js'), { player, keys } = new Function('return {' + code + '}')()
    const manifest = await (await fetch('./game.manifest.json')).json(), tools = rules.TOOL_LIST
    let memo = { seed: 2 }, hand = null
    window.fpsHand = () => {
      const { run } = window.signalStation.view()
      if (window.signalStation.screen() !== 'play' || !run || run.over || run.wait) return { idle: true, screen: window.signalStation.screen(), over: run?.over }
      // Asked twice in one tick, it has not moved on, and that is not the same as being stuck.
      if (hand?.t === run.fps.t) return hand
      const p = run.fps.player, out = player(fps, rules.worldOf(run), run.fps, memo)
      return hand = { ...out, t: run.fps.t, args: keys(out, p.yaw, tools, 0), gun: out.gun && out.gun !== p.gun && p.guns.includes(out.gun) ? out.gun : null }
    }
    // Plays on without the screen until `test` is true, puts the result into the save slot and returns it.
    window.fpsAhead = async ({ level, mode = 'normal', seed = 5, until, change = '' }) => {
      const test = new Function('s', 'rules', 'return ' + until), edit = new Function('s', 'rules', 'fps', change)
      let s = { ...rules.station.init(seed), open: 2 }
      memo = { seed: 2 }
      s = rules.station.step(s, [{ type: 'start', args: { level, mode } }])
      for (let i = 0; !test(s, rules); i++) {
        if (i > 30000 || s.run.over) throw Error('Never got there: level ' + (level + 1) + ' ' + until)
        s = rules.station.step(s, [{ type: 'go', args: keys(player(fps, rules.worldOf(s.run), s.run.fps, memo), s.run.fps.player.yaw, tools, 1) }])
      }
      edit(s, rules, fps)
      await window.fpsPlant(s)
    }
    // Leaves a save behind, as an older session would have.
    window.fpsPlant = async state => {
      const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
      // The game may save between the look and the write. Then look again.
      let done = 'conflict'
      for (let i = 0; i < 5 && done === 'conflict'; i++) {
        const revision = (await slot.load())?.revision ?? 0
        done = await slot.commit({ gameId: manifest.id, seed: 7, tick: 40, pending: [], backlog: 0, revision: revision + 1, saveVersion: manifest.saveVersion ?? 1, state }, revision)
      }
      slot.close()
      if (done !== 'ok') throw Error('Could not plant a save: ' + done)
    }
  })()
}

const countLinks = () => {
  window.links = 0
  const { linkProgram } = WebGL2RenderingContext.prototype
  WebGL2RenderingContext.prototype.linkProgram = function (program) { window.links++; return linkProgram.call(this, program) }
}

export default async ({ page, context, url, width, height, shot, layout, assert }) => {
  const code = `player: ${player}, keys: ${keys}`.replace('player: function player', 'player: function').replace('keys: function keys', 'keys: function')
  const tools = p => {
    const view = () => p.evaluate(() => window.signalStation.view()), screen = (name, timeout = 8000) => p.waitForFunction(n => window.signalStation?.screen() === n, name, { timeout }).catch(async e => {
      throw Error(`No ${name} screen: ` + await p.evaluate(() => JSON.stringify({ screen: window.signalStation?.screen(), level: window.signalStation?.view().run?.level, over: window.signalStation?.view().run?.over, note: document.querySelector('#save').textContent, resume: document.querySelector('#resume').textContent, noPicture: document.querySelector('#view').getContext('webgl2')?.isContextLost(), focus: document.hasFocus() })), { cause: e })
    })
    const ready = async () => { await p.waitForSelector('#play:enabled').catch(async e => { throw Error('Not ready: ' + await p.evaluate(() => document.querySelector('#play')?.textContent + ' / ' + document.querySelector('#save')?.textContent), { cause: e }) }); await p.evaluate(() => { window.linksAtReady ??= window.links; return window.fpsReady }) }
    const open = async () => { await p.reload(); await ready() }
    return { view, screen, ready, open, saved: () => p.waitForFunction(() => document.querySelector('#save').textContent === 'Saved') }
  }
  const { view, screen, ready, open, saved } = tools(page)
  // Every shader has to be built while loading.
  await page.addInitScript(countLinks)
  const noLinks = async when => assert.deepEqual(await page.evaluate(() => [window.links > 0, window.links - window.linksAtReady]), [true, 0], 'shaders built during ' + when)
  await page.addInitScript(teach, code)
  await page.goto(url); await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // Every live control is on the screen and nothing covers it.
  const check = async name => {
    await layout()
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.closest('#levels') && !b.disabled).flatMap(b => {
      const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      return r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth ? ['off screen: ' + (b.id || b.textContent)] : hit !== b && !b.contains(hit) ? ['covered: ' + (b.id || b.textContent)] : []
    })), [], name)
    await shot(name)
  }

  // ---- Real fingers. Each has an id, so three can be down at once. ----
  const cdp = await context.newCDPSession(page), fingers = new Map()
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, { x, y }]) => ({ id, x: Math.round(x), y: Math.round(y) })) })
  const put = async (id, x, y) => { const known = fingers.has(id); fingers.set(id, { x, y }); await send(known ? 'touchMove' : 'touchStart') }
  // `touchEnd` names the finger that goes up. One that is only left out of a move stays down.
  const lift = async id => { const at = fingers.get(id); if (!fingers.delete(id)) return; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x: Math.round(at.x), y: Math.round(at.y) }] }) }
  const liftAll = async () => { for (const id of [...fingers.keys()]) await lift(id) }
  const stick = { x: width * 0.2, y: height * 0.72 }, rest = { x: width * 0.7, y: height * 0.42 }

  // ---- Title and the first minute ----
  await check('01-title')
  await page.locator('#settings-open').tap(); await screen('settings')
  assert.match(await page.locator('[data-option=aid]').textContent(), /Aim help.*Strong/)
  await page.locator('[data-option=music]').tap()
  await check('02-settings')
  await page.locator('#settings-back').tap(); await screen('title')
  await page.locator('#play').tap(); await screen('play')
  const hint = text => page.waitForFunction(t => document.querySelector('#hint').textContent.includes(t), text)
  await hint('right side to look')
  await page.waitForTimeout(200); await check('03-first-look')
  const start = (await view()).run.fps.player
  await put(2, rest.x, rest.y)
  for (let i = 1; i <= 20; i++) await put(2, rest.x + i * 8, rest.y)
  await lift(2)
  await hint('left side to walk')
  const turned = (await view()).run.fps.player.yaw - start.yaw
  assert.ok(turned > 0.8 && turned < 1.4, 'a drag of 160 pixels turned ' + turned)
  await put(2, rest.x, rest.y)
  for (let i = 1; i <= 20; i++) await put(2, rest.x - i * 8, rest.y)
  await lift(2)
  await put(1, stick.x, stick.y)
  await put(1, stick.x + 4, stick.y - 50)
  await page.waitForTimeout(350)
  await check('04-walking')
  await hint('Hold Fire')
  await liftAll()
  const walked = (await view()).run.fps.player
  assert.ok(Math.hypot(walked.x - start.x, walked.y - start.y) > 0.8, 'the stick walks')
  const button = await page.locator('#fire').boundingBox(), fire = { x: button.x + button.width / 2, y: button.y + button.height / 2 }
  await put(3, fire.x, fire.y)
  await page.waitForFunction(() => window.signalStation.view().run.fps.player.clip.bolt < 11)
  await lift(3)

  // Three fingers play on: the player above decides, the fingers do it. A lost level is tried again.
  let tries = 1
  const play = async done => {
    const from = Date.now()
    let last = 0
    for (;;) {
      const hand = await page.evaluate(() => window.fpsHand())
      if (hand.idle) {
        if (fingers.size) await liftAll()
        if (hand.over === 'lost' && tries < 4) { tries++; await screen('result'); await page.locator('#next').tap(); await screen('play'); continue }
        if (hand.screen !== 'play') return hand
      } else {
        const ticks = Math.min(4, Math.max(1, hand.t - last)), [x, y] = hand.args
        last = hand.t
        if (x || y) { if (!fingers.has(1)) await put(1, stick.x, stick.y); await put(1, stick.x + x * 0.52, stick.y - y * 0.52) } else await lift(1)
        let at = fingers.get(2)
        if (at && (at.x < width * 0.35 || at.x > width - 8 || at.y < 8 || at.y > height - 8)) { await lift(2); at = null }
        if (!at) { await put(2, rest.x, rest.y); at = rest }
        await put(2, at.x + hand.turn * ticks / 0.0068, at.y - hand.look * ticks / 0.0068)
        if (hand.fire) { if (!fingers.has(3)) await put(3, fire.x, fire.y) } else await lift(3)
        if (hand.gun) { await liftAll(); await page.locator(`[data-tool=${hand.gun}]`).tap() }
      }
      if (await done?.()) { await liftAll(); return hand }
      if (Date.now() - from > 280000) { await shot('stuck'); throw Error('Level 1 took too long') }
    }
  }
  let pictured = 0
  await play(async () => {
    const { run } = await view()
    if (!pictured && run.fps.foes.some(f => f.mode === 'walk' || f.mode === 'windup')) { pictured = 1; await shot('05-first-foe') }
    return run.broken > 0
  })
  await page.locator('#chart-open').tap(); await page.waitForTimeout(100); await shot('06-map')
  await page.locator('#chart-open').tap()

  // ---- Pause, then reload in the middle of the level without a network ----
  await page.locator('#pause').tap(); await screen('paused')
  const held = await view()
  await page.waitForTimeout(300)
  assert.deepEqual(await view(), held, 'a pause holds the clock')
  await check('07-paused')
  await saved()
  await open()
  assert.deepEqual((await view()).run, held.run, 'a reload goes on from the same moment')
  await context.setOffline(true)
  await open()
  assert.deepEqual((await view()).run, held.run, 'and so does one without a network')
  assert.match(await page.locator('#play').textContent(), /Continue level 1/)
  assert.match(await page.evaluate(() => Object.values(localStorage).join()), /"music":false/)
  await check('08-continue')
  await page.locator('#play').tap(); await screen('play')

  // ---- To the lift ----
  const end = await play()
  await noLinks('level 1')
  assert.equal(end.over, 'won'); await screen('result')
  const first = (await view()).run
  await check('09-level-done')
  assert.match(await page.locator('#result-title').textContent(), /The Hangar is quiet/)
  await context.setOffline(false)
  await page.locator('#next').tap(); await screen('play')
  assert.equal((await view()).run.level, 1)
  await page.waitForTimeout(200); await check('10-level-2')
  await page.locator('#pause').tap(); await screen('paused')
  await page.locator('#again').tap()
  assert.match(await page.locator('#again').textContent(), /Tap again/)
  await page.locator('#leave').tap(); await screen('title')
  await page.locator('#levels-open').tap(); await screen('levels')
  assert.equal(await page.locator('#cards button:enabled').count(), 2)
  await check('11-levels')
  // A level under way is not dropped by one tap.
  await page.locator('[data-level="0"]').tap()
  assert.match(await page.locator('[data-level="0"]').textContent(), /Tap again to drop level 2/)
  assert.equal((await view()).run.level, 1)

  // ---- Later levels, from saves made by the same player ----
  const jump = async (name, plan) => {
    await page.evaluate(p => window.fpsAhead(p), plan)
    await open(); await page.locator('#play').tap(); await screen('play')
    await page.waitForTimeout(120); await check(name)
  }
  await jump('12-shells', { level: 1, until: 's.run.fps.marks.length && s.run.fps.t - s.run.fps.marks[0].born > 25' })
  await jump('13-hauler', { level: 1, until: "s.run.fps.foes.some(f => f.kind === 'hauler' && f.mode === 'windup')" })
  await jump('14-locked-door', { level: 1, until: 's.run.fps.t > 60', change: 's.run.fps.foes = []; Object.assign(s.run.fps.player, { x: 22.4, y: 8.5, z: 0, yaw: 0, pitch: 0 })' })
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('needs the orange card'))
  await jump('15-ledge', { level: 2, until: "s.run.fps.foes.some(f => f.mode !== 'asleep' && f.mode !== 'broken' && f.z > s.run.fps.player.z + 1)" })
  await jump('16-boss-bolts', { level: 2, until: "s.run.fps.foes.some(f => f.kind === 'array' && !f.phase && f.mode === 'windup')" })
  await jump('17-boss-shells', { level: 2, until: "s.run.fps.marks.length > 3 && s.run.fps.t - s.run.fps.marks[0].born > 25" })
  await jump('18-boss-charge', { level: 2, until: "s.run.fps.foes.some(f => f.kind === 'array' && f.phase === 2 && f.mode === 'windup' && s.run.fps.t > f.until - 25)" })
  // A fight in real time, after which no shader may have been built.
  await page.evaluate(() => { window.gaps = []; let last = 0; const each = now => { if (last) window.gaps.push(now - last); last = now; requestAnimationFrame(each) }; requestAnimationFrame(each) })
  const until = Date.now() + 8000
  await play(() => Date.now() > until)
  const gaps = (await page.evaluate(() => window.gaps)).sort((a, b) => a - b), picture = await page.evaluate(() => window.signalStation.picture())
  await noLinks('the boss fight')
  assert.ok(picture.calls < 100, picture.calls + ' draw calls')
  // One more hit ends it.
  await jump('19-last-hit', { level: 2, until: "s.run.fps.events.some(e => e.type === 'hit' && e.kind === 'array') && s.run.fps.player.clip.bolt > 4", change: "const f = s.run.fps.foes.find(f => f.kind === 'array'), p = s.run.fps.player; f.hp = 1; s.run.fps.foes = [f]; f.mode = 'walk'; f.ready = s.run.fps.t + 600; p.gun = 'bolt'; p.hp = 100; p.reload = 0; p.yaw = fps.bearing(f.x - p.x, f.y - p.y); p.pitch = 0.1; s.run.fps.shots = []; s.run.fps.marks = []" })
  await put(3, fire.x, fire.y)
  await screen('result'); await liftAll()
  assert.match(await page.locator('#result-title').textContent(), /The signal is off/)
  await check('20-finished')

  // Out of heat packs.
  await page.evaluate(() => window.fpsAhead({ level: 0, until: 's.run.fps.foes.some(f => f.mode === "windup")', change: 's.run.packs = 0; s.run.fps.player.hp = 1' }))
  await open(); await page.locator('#play').tap(); await screen('play')
  await page.waitForFunction(() => window.signalStation.view().run.wait > 0, undefined, { timeout: 20000 })
  await page.waitForTimeout(300); await shot('21-knocked-out')
  await screen('result')
  assert.match(await page.locator('#result-title').textContent(), /Out of heat packs/)
  await check('22-lost')

  // ---- The graphics chip goes away and comes back ----
  await jump('23-before-loss', { level: 0, until: 's.run.t > 300' })
  await page.evaluate(() => { window.chip = document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context'); window.chip.loseContext() })
  await screen('paused')
  assert.match(await page.locator('#resume').textContent(), /Picture lost/)
  assert.ok(await page.locator('#resume').isDisabled())
  // Restarting must not start a level nobody can see.
  await page.locator('#again').tap(); await page.locator('#again').tap(); await page.waitForTimeout(300)
  await screen('paused')
  await page.evaluate(() => window.chip.restoreContext())
  await page.waitForSelector('#resume:enabled')
  const built = await page.evaluate(() => window.links)
  await page.locator('#resume').tap(); await screen('play')
  await page.waitForTimeout(200); await shot('24-after-loss')
  assert.ok((await page.evaluate(() => window.signalStation.picture())).calls > 10)
  assert.equal(await page.evaluate(() => window.links), built, 'shaders built after resuming')

  // ---- A whole save these rules refuse: say so, and only start again when asked ----
  await page.evaluate(() => window.fpsPlant({ open: 99 }))
  await page.reload()
  await page.waitForSelector('#fresh:visible')
  assert.match(await page.locator('#play').textContent(), /cannot be opened/)
  await check('25-unreadable')
  await page.locator('#fresh').tap()
  await ready()
  assert.deepEqual([(await view()).open, (await view()).run], [0, null])

  const report = { width, seconds: Math.round(first.t / 60), falls: first.falls, broken: first.broken, tries, ...picture, softwareFrameMs: { median: Math.round(gaps[gaps.length >> 1]), p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]) } }
  if (width < height) report.desk = await desk({ context, url, code, tools, assert })
  return report
}

// ---- A desk with a mouse ----
async function desk({ context, url, code, tools, assert }) {
  const wide = await context.browser().newContext({ viewport: { width: 1300, height: 871 } }), page = await wide.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(teach, code)
  const { view, screen, ready, saved } = tools(page), shot = name => page.screenshot({ path: `dist/xcartridge-sdk/browser/fps-desk-${name}.png` })
  await page.goto(url); await ready()
  await shot('title')
  await page.mouse.move(650, 400)
  await page.locator('#play').click(); await screen('play')
  await page.waitForFunction(() => document.pointerLockElement?.id === 'front')
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('Move the mouse'))
  let x = 650, y = 400, down = false, tries = 1
  const held = new Set(), key = async (code, on) => { if (on === held.has(code)) return; on ? held.add(code) : held.delete(code); await page.keyboard[on ? 'down' : 'up'](code) }
  const still = async () => { for (const k of [...held]) await key(k, false); if (down) { down = false; await page.mouse.up() } }
  const play = async done => {
    const from = Date.now()
    let last = 0
    for (;;) {
      const hand = await page.evaluate(() => window.fpsHand())
      if (hand.idle) {
        await still()
        if (hand.over === 'lost' && tries < 4) { tries++; await screen('result'); await page.locator('#next').click(); await screen('play'); continue }
        if (hand.screen !== 'play') return hand
      } else {
        const ticks = Math.min(4, Math.max(1, hand.t - last)), [ax, ay] = hand.args
        last = hand.t
        await key('KeyD', ax > 38); await key('KeyA', ax < -38); await key('KeyW', ay > 38); await key('KeyS', ay < -38)
        // A real locked mouse never reaches the edge. This one is put back in the middle, and the game takes a jump
        // that long for a browser fault and leaves the view alone.
        if (x < 100 || x > 1200) await page.mouse.move(x = 650, y)
        await page.mouse.move(x += Math.round(hand.turn * ticks / 0.0023), y = Math.max(20, Math.min(850, y - Math.round(hand.look * ticks / 0.0023))))
        if (hand.fire !== down) { down = hand.fire; await page.mouse[down ? 'down' : 'up']() }
        if (hand.gun) await page.keyboard.press({ bolt: '1', arc: '2', flare: '3' }[hand.gun])
      }
      if (await done?.()) { await still(); return hand }
      if (Date.now() - from > 280000) { await shot('stuck'); throw Error('The desk player took too long') }
    }
  }
  await play(async () => (await view()).run.fps.foes.some(f => f.mode === 'windup'))
  await shot('play')
  await play(async () => (await view()).run.broken > 0)
  // Letting the mouse go pauses the game, and Resume takes it back.
  await page.evaluate(() => document.exitPointerLock())
  await screen('paused')
  await shot('paused')
  await page.locator('#resume').click(); await screen('play')
  await page.waitForFunction(() => document.pointerLockElement?.id === 'front', undefined, { timeout: 5000 })
  const end = await play()
  assert.equal(end.over, 'won'); await screen('result')
  await shot('result')
  const { run } = await view()

  // The browser says no to the mouse: drag to look, Space to fire.
  await page.evaluate(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new DOMException('No', 'NotAllowedError')) })
  await page.locator('#next').click(); await screen('play')
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('mouse stays free'), undefined, { timeout: 5000 })
  const yaw = (await view()).run.fps.player.yaw
  await page.mouse.move(600, 400); await page.mouse.down(); await page.mouse.move(700, 400, { steps: 8 }); await page.mouse.up()
  await page.waitForTimeout(80)
  const swung = (await view()).run.fps.player.yaw - yaw
  assert.ok(Math.abs(swung - 0.5) < 0.12, 'dragging 100 pixels turned ' + swung)
  // An empty clip loads first. Then one press has to be one shot, however slow the frames are.
  await page.keyboard.press('Digit1')
  await page.waitForFunction(() => { const s = window.signalStation.view().run.fps; return s.player.gun === 'bolt' && s.player.clip.bolt > 0 && !s.player.reload && s.t >= s.player.ready }, undefined, { timeout: 5000 })
  const loaded = (await view()).run.fps.player.clip.bolt
  await page.keyboard.press('Space')
  await page.waitForFunction(n => window.signalStation.view().run.fps.player.clip.bolt === n - 1, loaded, { timeout: 2000 })
  await shot('no-lock')
  await page.locator('#pause').click(); await screen('paused')
  // Keys only.
  await page.waitForTimeout(400); await page.keyboard.press('KeyP'); await screen('play')
  const before = (await view()).run.fps.player
  // Each key is held until the game shows it, because a slow frame can hold it back.
  const holds = async (key, test, message) => {
    await page.keyboard.down(key)
    await page.waitForFunction(test, before, { timeout: 5000 }).catch(() => { throw Error(message) })
    await page.keyboard.up(key)
  }
  await holds('ArrowRight', b => window.signalStation.view().run.fps.player.yaw - b.yaw > 0.2, 'the arrows turn')
  await holds('ArrowUp', b => { const p = window.signalStation.view().run.fps.player; return Math.hypot(p.x - b.x, p.y - b.y) > 0.3 }, 'the arrows walk')
  // A gamepad: left stick walks, right stick turns, right trigger fires, Start pauses, and Start again goes on.
  await page.evaluate(() => {
    const button = on => ({ pressed: on, value: +on, touched: on })
    window.pad = { axes: [0, 0, 0, 0], down: [] }
    navigator.getGamepads = () => [{ id: 'Test pad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: window.pad.axes, buttons: Array.from({ length: 17 }, (_, i) => button(window.pad.down.includes(i))) }]
  })
  const press = async (axes, down, ms = 350) => { await page.evaluate(p => { window.pad = p }, { axes, down }); await page.waitForTimeout(ms) }
  await press([0, 0, 0, 0], [], 100)
  // Held until all three were seen, because a slow frame, a wall or a reload can hold one back for a while.
  const seen = { walks: false, turns: false, fires: false }
  let last = (await view()).run.fps.player
  for (let i = 0; i < 30 && !(seen.walks && seen.turns && seen.fires); i++) {
    await press([0, -1, 0.9, 0], [7], 120)
    const now = (await view()).run.fps.player
    seen.turns ||= now.yaw !== last.yaw; seen.walks ||= Math.hypot(now.x - last.x, now.y - last.y) > 0.05; seen.fires ||= now.clip.bolt < last.clip.bolt
    last = now
  }
  await press([0, 0, 0, 0], [], 100)
  assert.deepEqual(seen, { walks: true, turns: true, fires: true }, 'the gamepad plays')
  await press([0, 0, 0, 0], [9], 100); await screen('paused')
  await press([0, 0, 0, 0], [], 100); await press([0, 0, 0, 0], [9], 100); await screen('play'); await press([0, 0, 0, 0], [], 100)
  await page.keyboard.press('Escape'); await screen('paused'); await saved()
  assert.deepEqual(errors, [])
  // A browser without WebGL says so, and what is saved stays.
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : get.call(this, kind, ...more) } })
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#play').textContent === 'No 3D here')
  assert.match(await page.locator('#story').textContent(), /needs 3D graphics/)
  assert.ok((await view()).run)
  await shot('no-webgl')
  await wide.close()
  return { seconds: Math.round(run.t / 60), falls: run.falls, tries }
}
