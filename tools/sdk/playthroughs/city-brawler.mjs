// A player for Alley Kings, used by the balance test and by the browser. It sees what a person sees, a little late.
import { changeLooks, titleLooks } from './looks.mjs'
import { takeOver } from './two-tabs.mjs'
const S = 40
/** `skill`: how many ticks late it sees things, how often it steps out of the way, and what it uses. */
export const SKILLS = {
  good: { late: 13, dodge: 0.8, grab: 0.5, kick: 0.45, spin: true, weapons: true },
  fair: { late: 18, dodge: 0.55, grab: 0.25, kick: 0.35, spin: true, weapons: true },
  masher: { late: 18, dodge: 0, grab: 0, kick: 0, spin: false, weapons: false },
  still: { late: 18, idle: true },
}
export function player(rules, skill = SKILLS.fair, seed = 1) {
  const seen = []
  let was = { x: 0, y: 0 }, still = 0, round = 0, dice = seed >>> 0, side = 1, step = 0, lastPress = 0, mood = { id: '', dodge: false }
  const roll = () => { dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0; return dice / 4294967296 }
  /** What to do now: a stick and the buttons, as whole numbers for a `go` command. */
  return run => {
    seen.push(JSON.parse(JSON.stringify({ foes: run.foes, shots: run.shots, items: run.items, boxes: run.boxes })))
    if (seen.length > skill.late) seen.shift()
    if (skill.idle) return [0, 0, 0]
    const old = seen[0], h = run.hero, out = { x: 0, y: 0, bits: 0 }, press = bit => { if (run.t - lastPress > 4) { out.bits |= bit; lastPress = run.t } }
    if (run.wait || h.state !== 'idle') return [0, 0, 0]
    const foes = old.foes.filter(f => f.hp > 0 && f.state !== 'dead'), dist = f => Math.hypot(f.x - h.x, (f.y - h.y) * 1.6)
    const near = [...foes].filter(f => f.state !== 'down' && f.state !== 'getup').sort((a, b) => dist(a) - dist(b)), to = (x, y, last) => { if (round > 0) ({ x, y } = rules.wayTo(run, h, { x, y }) ?? (last && rules.wayTo(run, h, last)) ?? { x, y }); const d = Math.hypot(x - h.x, y - h.y) || 1; if (d > 4) { out.x = (x - h.x) / d; out.y = (y - h.y) / d } }
    // Something is in the way: go round it.
    still = h.attack || h.hop ? still : Math.hypot(h.x - was.x, h.y - was.y) < 0.5 ? still + 1 : Math.max(0, still - 0.2); was = { x: h.x, y: h.y }
    if (still > 10) { round = 60; still = 0 } else round--
    if (run.hold) { if (roll() < 0.12) press(run.hold.knees < 2 && near.length < 3 ? 1 : 8); return [Math.round(h.facing * 100), 0, out.bits] }
    // Out of the way of what is coming, if it was noticed.
    const threat = foes.find(f => (f.attack && f.attack.frame <= f.attack.move.startup + f.attack.move.active && Math.abs(f.x - h.x) < f.attack.move.range + 45 && Math.abs(f.y - h.y) < 22 && (h.x - f.x) * f.facing > -10) || (f.bull && Math.abs(f.y - h.y) < 26))
    const falls = old.shots.find(s => s.kind === 'bottle' && Math.hypot(s.to.x - h.x, s.to.y - h.y) < 34) ?? old.shots.find(s => s.kind === 'lid' && Math.abs(s.y - h.y) < 24 && Math.abs(s.x - h.x) < 170), quake = old.shots.find(s => s.kind === 'quake' && Math.hypot(s.x - h.x, s.y - h.y) - s.far < 60)
    const danger = threat ? threat.id + threat.wait : falls ? 'shot' + Math.round(falls.vx) : ''
    if (danger && danger !== mood.id) mood = { id: danger, dodge: roll() < skill.dodge }
    if (quake && roll() < skill.dodge) press(4)
    const target = near[0]
    if (danger && mood.dodge && !h.attack) {
      const at = threat ?? falls, { map } = rules.groundOf(run), y = Math.floor(h.y / S), clear = d => { for (let k = 1; k < 3; k++) if (!rules.groundOf(run).open[y + d * k]?.[Math.floor(h.x / S)]) return false; return y + d * 2 < map.height }
      const dir = h.y < at.y ? -1 : 1
      out.y = clear(dir) ? dir : -dir
      // Behind them as they miss.
      if (threat && !threat.bull && Math.abs(threat.y - h.y) > 16) out.x = Math.sign(threat.x - h.x) * 0.4
      return [Math.round(out.x * 100), Math.round(out.y * 100), out.bits]
    }
    if (skill.spin && run.heat >= 100 && near.filter(f => dist(f) < 62).length >= 2) press(16)
    // Food when it is needed, a weapon when there is none, money on the way.
    const want = old.items.filter(i => i.kind === 'cash' ? near.length === 0 : ['pie', 'apple', 'whole-ham'].includes(i.kind) ? h.hp < 62 : skill.weapons && !run.weapon && near.every(f => dist(f) > 90)).filter(i => !run.lock || i.x > run.lock.l * S && i.x < run.lock.r * S).sort((a, b) => dist(a) - dist(b))[0]
    if (want && (dist(want) < 170 || !near.length)) { to(want.x, want.y); if (dist(want) < 24 && skill.weapons) press(8); return [Math.round(out.x * 100), Math.round(out.y * 100), out.bits] }
    if (!target) {
      const beside = b => [-28, 28].map(d => ({ x: b.x + d, y: b.y })).filter(p => rules.canStand(run, p.x, p.y)).sort((a, b) => dist(a) - dist(b))[0], box = skill.weapons && old.boxes.filter(b => dist(b) < 260 && (!run.lock || b.x > run.lock.l * S && b.x < run.lock.r * S) && beside(b)).sort((a, b) => dist(a) - dist(b))[0]
      if (box) { if (Math.abs(box.x - h.x) < 36 && Math.abs(box.y - h.y) < 14) { h.facing === Math.sign(box.x - h.x) || (out.x = Math.sign(box.x - h.x)); press(1) } else to(beside(box).x, box.y); return [Math.round(out.x * 100), Math.round(out.y * 100), out.bits] }
      if (!run.lock) {
        // On along the alley, round whatever stands in it.
        const goal = rules.wayOn(run)
        to(goal.x, goal.y)
      }
      return [Math.round(out.x * 100), Math.round(out.y * 100), out.bits]
    }
    const dx = target.x - h.x, dy = target.y - h.y, kind = rules.FOES[target.kind], reach = run.weapon ? 58 : 36
    if (Math.abs(dx) < reach && Math.abs(dy) < 15) {
      if (Math.sign(dx || 1) !== h.facing && !h.attack) out.x = Math.sign(dx)
      if (target.held || h.hop) return [0, 0, 0]
      if (h.attack) { if (h.attack.connected) press(h.attack.move.id === 'cross' && roll() < skill.kick ? 2 : 1) }
      else if (roll() < 0.35) { const guard = kind.guards && !target.open && !target.bare; press(roll() < skill.grab && rules.inReach(run) ? 8 : guard && skill.kick || roll() < skill.kick * 0.5 ? 2 : 1) }
    } else {
      if (step-- <= 0) { step = 50; side = dx < 0 ? 1 : -1 }
      const off = reach * 0.8, way = kind.charges && !target.tired && Math.abs(dx) > 90 ? { x: h.x + dx * 0.3, y: target.y + (h.y < target.y ? -34 : 34) } : { x: target.x + side * off, y: target.y }
      to(way.x, way.y, target)
      if (target.state === 'idle' && Math.abs(dx) > 90 && Math.abs(dy) < 12 && Math.abs(dx) < 130 && skill.kick && roll() < 0.02) press(4)
    }
    return [Math.round(out.x * 100), Math.round(out.y * 100), out.bits]
  }
}
/** Buys what a player would, in this order. */
export const SHOPPING = ['breakfast', 'arm', 'boots', 'breakfast', 'wind', 'coffee', 'barge', 'pan']

// ---- In the browser. The page is served with the rules in it, and gets the player above as text. ----
const NAMES = ['punch', 'kick', 'jump', 'grab', 'spin']
const teach = code => {
  window.alleyReady = (async () => {
    const { storage } = await import('./sdk.js'), rules = await import('./rules.js'), { player, SKILLS, SHOPPING } = new Function('const S = 40\nreturn {' + code + '}')()
    const manifest = await (await fetch('./game.manifest.json')).json()
    let act = player(rules, SKILLS.good, 3), hand = null
    /** What the player would do now. */
    window.alleyHand = () => {
      const { state, screen, moving } = window.alleys, { run } = state
      if (screen !== 'play' || moving || !run || run.over) return { idle: true, screen }
      if (hand?.t === run.t) return { ...hand, bits: 0 }
      const [x, y, bits] = act(run)
      return hand = { t: run.t, x, y, bits }
    }
    // Plays on without the screen until `test` is true, puts the result into the save slot and returns the state.
    window.alleyAhead = async ({ mode = 'normal', shift = false, seed = 5, until, change = '' }) => {
      const test = new Function('r', 'rules', 'return ' + until), edit = new Function('r', 'rules', change), step = (s, type, args = null) => rules.brawl.step(s, [{ type, args }])
      let s = step(rules.brawl.init(seed), 'start', { mode, shift }), i = 0
      const ahead = player(rules, SKILLS.good, seed)
      for (; !test(s.run, rules); i++) {
        if (i > 150000 || s.run.over === 'won') throw Error('Never got there: ' + until)
        if (s.run.over) { for (const id of SHOPPING) s = step(s, 'buy', { id }); s = step(s, 'next') }
        s = step(s, 'go', ahead(s.run))
      }
      edit(s.run, rules)
      act = player(rules, SKILLS.good, 3)
      await window.alleyPlant(s)
    }
    window.alleyPlant = async state => {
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
  const view = () => p.evaluate(() => window.alleys.state)
  const screen = (name, timeout = 15000) => p.waitForFunction(n => window.alleys?.screen === n && !window.alleys.moving, name, { timeout }).catch(async e => { throw Error(`No ${name} screen: ` + await p.evaluate(() => JSON.stringify({ screen: window.alleys?.screen, moving: window.alleys?.moving, note: document.querySelector('#save').textContent })), { cause: e }) })
  const ready = () => p.waitForSelector('#play:enabled', { timeout: 40000 }).catch(async e => { throw Error('Not ready: ' + await p.locator('#play').textContent(), { cause: e }) })
  const hint = text => p.waitForFunction(t => document.querySelector('#hint').textContent.includes(t), text)
  return { view, screen, ready, hint, open: async () => { await p.reload(); await ready() }, saved: () => p.waitForFunction(() => document.querySelector('#save').textContent === 'Saved') }
}
export default async ({ page, context, url, width, height, shot, layout, assert }) => {
  const code = `player: ${player}, SKILLS: ${JSON.stringify(SKILLS)}, SHOPPING: ${JSON.stringify(SHOPPING)}`.replace('player: function player', 'player: function')
  const { view, screen, ready, open, saved, hint } = tools(page)
  page.setDefaultTimeout(15000)
  await page.addInitScript(teach, code)
  await page.goto(url); await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // Every live control is on the screen and nothing covers it.
  const check = async name => {
    await layout()
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled).flatMap(b => {
      const look = () => { const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth ? 'off screen' : hit !== b && !b.contains(hit) ? 'covered' : '' }
      const card = b.closest('.card, .it-rack, .it-rows, .it-grid'), at = card?.scrollTop
      let bad = look()
      if (bad && card) { b.scrollIntoView({ block: 'center' }); bad = look(); card.scrollTop = at }
      return bad ? [bad + ': ' + (b.id || b.textContent)] : []
    })), [], name)
    await shot(name)
  }
  // ---- Real fingers. One holds the stick while another presses. ----
  const cdp = await context.newCDPSession(page), fingers = new Map(), stick = { x: width * 0.2, y: height * 0.75 }
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, { x, y }]) => ({ id, x: Math.round(x), y: Math.round(y) })) })
  const put = async (id, x, y) => { const known = fingers.has(id); fingers.set(id, { x, y }); await send(known ? 'touchMove' : 'touchStart') }
  const lift = async id => { const at = fingers.get(id); if (!fingers.delete(id)) return; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x: Math.round(at.x), y: Math.round(at.y) }] }) }
  const press = async name => {
    // Report a missing button here. A dropped press looks like a broken jump later.
    const b = await page.locator(`[data-do=${name}]`).boundingBox()
    // The press before this one may have used the charge, and then the button goes away as it should.
    if (!b && name === 'spin' && await page.evaluate(() => alleys.state.run.heat < 100)) return
    assert.ok(b, 'visible action ' + name)
    await put(2, b.x + b.width / 2, b.y + b.height / 2)
    await lift(2)
  }
  const play = async (done, most = 120000) => {
    const from = Date.now()
    for (;;) {
      const hand = await page.evaluate(() => window.alleyHand())
      if (hand.idle) { await lift(1); if (hand.screen !== 'play') return hand; await page.waitForTimeout(30) } else {
        if (hand.x || hand.y) { if (!fingers.has(1)) await put(1, stick.x, stick.y); await put(1, stick.x + hand.x * 0.5, stick.y + hand.y * 0.5) } else await lift(1)
        for (const [i, name] of NAMES.entries()) if (hand.bits & 1 << i) await press(name)
      }
      if (await done?.(await view())) { await lift(1); return hand }
      if (Date.now() - from > most) { await shot('stuck'); throw Error('Took too long: ' + JSON.stringify([hand, (await view()).run?.stop])) }
    }
  }

  // ---- Title, settings and the first minute ----
  await check('01-title')
  await page.locator('#settings-open').tap(); await screen('settings'); await page.locator('[data-option=music]').tap(); await check('02-settings')
  await page.locator('#settings-back').tap(); await screen('title')
  await titleLooks({ page, assert, screen })
  await page.locator('#play').tap(); await screen('setup'); await check('03-new-game')
  assert.ok(await page.locator('#shift-start').isDisabled(), 'the Late Shift opens after the story')
  await page.locator('[data-mode=easy]').tap(); await page.locator('#story-start').tap(); await screen('play')
  await page.waitForTimeout(400); await shot('04-banner')
  await hint('left side to walk'); await check('05-start')
  const start = (await view()).run.hero
  await put(1, stick.x, stick.y); await put(1, stick.x + 48, stick.y); await page.waitForTimeout(500)
  // A second thumb on a button, while the first one walks. Browsers make no click of that.
  await press('jump'); await page.waitForFunction(() => window.alleys.state.run.hero.hop, undefined, { timeout: 2000 }); await lift(1)
  assert.ok((await view()).run.hero.x > start.x + 30, 'the stick walks')
  await page.waitForFunction(() => !window.alleys.state.run.hero.hop)
  await play(s => s.run.tally.stopped > 0); await check('06-fight')
  await play(s => s.run.stop > 0); await page.waitForTimeout(200)
  assert.ok(await page.locator('#go').isVisible(), 'it says where to go'); await shot('07-go')

  // ---- Pause, then reload in the middle of a fight, also without a network ----
  await play(s => s.run.foes.some(f => f.attack))
  await page.locator('#pause').tap(); await screen('paused')
  const held = await view()
  await page.waitForTimeout(300)
  assert.deepEqual(await view(), held, 'a pause holds the clock')
  await check('08-paused'); await changeLooks({ page, assert, shot, screen, view }); await saved(); await open()
  assert.deepEqual((await view()).run, held.run, 'a reload goes on from the same moment')
  await context.setOffline(true); await open()
  assert.deepEqual((await view()).run, held.run, 'and so does one without a network')
  assert.equal(await page.locator('#play').textContent(), 'Continue')
  await page.locator('#play').tap(); await screen('play'); await play(s => s.run.stop > 1)
  await context.setOffline(false)

  // ---- Later moments, from saves made by the same player ----
  const jump = async (name, plan) => {
    await page.evaluate(p => window.alleyReady.then(() => window.alleyAhead(p)), plan)
    await open(); await page.locator('#play').tap(); await screen('play', 30000)
    await page.waitForTimeout(300); await check(name)
  }
  await jump('09-knuckles', { mode: 'easy', until: 'r.alley === 0 && r.foes.some(f => f.kind === "knuckles" && f.hp < 60)' })
  await play(null); await screen('diner'); await check('10-diner')
  const { cash } = (await view()).run
  await page.locator('[data-key="shop breakfast"]').tap()
  assert.equal((await view()).run.cash, cash - 60, 'the diner took the money')
  await page.locator('#next').tap(); await screen('play', 30000); await page.waitForTimeout(300); await shot('11-laundry-lane')
  await jump('12-door', { until: 'r.alley === 2 && r.stop === 3 && rules.goal(r).startsWith("Go into")' })
  await play(s => s.run.inside); await screen('play', 30000); await page.waitForTimeout(400); await check('13-bar')
  await jump('14-king', { until: 'r.foes.some(f => f.kind === "king" && f.angry)' })
  // A fight in real time.
  await page.evaluate(() => { window.gaps = []; let last = 0; const each = now => { if (last) window.gaps.push(now - last); last = now; requestAnimationFrame(each) }; requestAnimationFrame(each) })
  const stop = Date.now() + 6000
  await play(() => Date.now() > stop)
  const gaps = (await page.evaluate(() => window.gaps)).sort((a, b) => a - b)
  await jump('15-before-fall', { until: 'r.alley === 1 && r.foes.some(f => f.attack)', change: 'r.hero.hp = 1; r.saved = false' })
  await page.waitForFunction(() => window.alleys.state.run.wait > 0, undefined, { timeout: 30000 }); await shot('16-down')
  await page.waitForFunction(() => window.alleys.state.run.tally.falls > 0 && !window.alleys.state.run.wait); await hint('Up again')

  // ---- The end, and the Late Shift ----
  await jump('17-last-blow', { until: 'r.alley === 4 && r.done === 60' })
  await screen('result'); await check('18-home')
  // Another tab took the save while the next alley was loading. The game stops, instead of going on without saving.
  await takeOver(page); await page.locator('#late').tap(); await page.waitForFunction(() => document.querySelector('#save.bad')); await screen('paused', 30000)
  await jump('17-last-blow', { until: 'r.alley === 4 && r.done === 60' }); await screen('result')
  await page.locator('#late').tap(); await screen('play', 30000); await page.waitForTimeout(300); await check('19-late-shift')
  assert.equal((await view()).run.shift, 1)

  // ---- The graphics chip goes away: say so, and nothing is lost ----
  await page.evaluate(() => document.querySelector('#view canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await screen('paused')
  assert.match(await page.locator('#save').textContent(), /graphics stopped/i)
  assert.ok(await page.locator('#resume').isDisabled())
  // ---- A whole save these rules refuse: say so, and only start again when asked ----
  await page.evaluate(() => window.alleyPlant({ games: 'many' }))
  await page.reload(); await page.waitForSelector('#fresh:visible')
  assert.match(await page.locator('#play').textContent(), /cannot be opened/)
  await check('20-unreadable')
  await page.locator('#fresh').tap(); await ready()
  assert.equal((await view()).run, null)
  const report = { width, frameMs: { median: Math.round(gaps[gaps.length >> 1]), p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]) } }
  if (width < height) report.desk = await desk({ context, url, code, assert })
  return report
}

// ---- A desk with keys and a gamepad ----
async function desk({ context, url, code, assert }) {
  const wide = await context.browser().newContext({ viewport: { width: 1300, height: 871 } }), page = await wide.newPage(), errors = []
  page.setDefaultTimeout(15000)
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(teach, code)
  const { view, screen, ready, saved } = tools(page), shot = name => page.screenshot({ path: `dist/xcartridge-sdk/browser/city-brawler-desk-${name}.png` })
  await page.goto(url); await ready(); await shot('title')
  await page.locator('#play').click(); await screen('setup'); await page.locator('#story-start').click(); await screen('play')
  const held = new Set(), key = async (code, on) => { if (on === held.has(code)) return; on ? held.add(code) : held.delete(code); await page.keyboard[on ? 'down' : 'up'](code) }
  const from = Date.now()
  while ((await view()).run.stop < 2) {
    const hand = await page.evaluate(() => window.alleyHand())
    if (!hand.idle) {
      await key('ArrowRight', hand.x > 38); await key('ArrowLeft', hand.x < -38); await key('ArrowUp', hand.y < -38); await key('ArrowDown', hand.y > 38)
      for (const [i, code] of ['KeyJ', 'KeyK', 'Space', 'KeyL', 'KeyI'].entries()) if (hand.bits & 1 << i) await page.keyboard.press(code)
    }
    if (Date.now() - from > 150000) { await shot('stuck'); throw Error('The desk player took too long') }
  }
  for (const code of [...held]) await key(code, false)
  await shot('alley'); await page.keyboard.press('Escape'); await screen('paused'); await shot('paused'); await saved()
  await page.keyboard.press('Escape').then(() => page.waitForTimeout(250)); if (await page.evaluate(() => window.alleys.screen) === 'paused') await page.keyboard.press('Escape')
  await screen('play')
  await page.evaluate(() => {
    const button = on => ({ pressed: on, value: +on, touched: on })
    window.pad = { axes: [0, 0, 0, 0], down: [] }
    navigator.getGamepads = () => [{ id: 'Test pad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: window.pad.axes, buttons: Array.from({ length: 17 }, (_, i) => button(window.pad.down.includes(i))) }]
  })
  const press = async (axes, buttons, ms = 120) => { await page.evaluate(p => { window.pad = p }, { axes, down: buttons }); await page.waitForTimeout(ms) }, rest = [0, 0, 0, 0]
  await press(rest, [], 250)
  const { x } = (await view()).run.hero
  await press([-1, 0, 0, 0], [], 500); assert.ok((await view()).run.hero.x < x - 20, 'the gamepad walks')
  await press(rest, [0], 60); await page.waitForFunction(() => window.alleys.state.run.hero.hop, undefined, { timeout: 2000 }); await press(rest, [], 900)
  await press(rest, [9]); await screen('paused'); await press(rest, []); await press(rest, [9]); await screen('play'); await press(rest, [])
  assert.deepEqual(errors, [])
  // A browser without WebGL says so, and what is saved stays.
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : get.call(this, kind, ...more) } })
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#play').textContent === 'No 3D here')
  assert.match(await page.locator('#story').textContent(), /needs 3D graphics/)
  await wide.close()
  return 'keys and gamepad'
}
