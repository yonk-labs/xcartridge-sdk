// Plays Reed Watch by tapping, as a person would: the first waves of the first map, building, raising, aiming, selling,
// a reload in the middle of a wave with and without a network, the end of a map, the boss, and every screen size.
export default async function ({ page, context, url, width, shot, layout, assert }) {
  const view = () => page.evaluate(() => window.reedWatch.view())
  const ready = () => page.waitForFunction(() => window.reedWatch)
  const press = async (what, more = '') => { await page.locator(`[data-do=${what}]${more}:visible`).first().tap() }
  const pad = i => page.locator(`[data-pad="${i}"]`).tap()
  const panel = async () => (await page.locator('#panel').textContent()).replace(/\s+/g, ' ')
  const saved = () => page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved')
  const until = (test, arg, timeout = 60000) => page.waitForFunction(test, arg, { timeout })
  // New pests stop the game with a card. A player reads it and goes on.
  const cards = async () => { let n = 0; while (await page.locator('#meet[open]').count()) { await press('met'); n++ } return n }
  // Every live control is on the screen, and nothing covers a build spot.
  const reachable = async size => assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#play button')].filter(b => b.offsetParent).flatMap(b => {
    const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    return r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth ? ['off screen: ' + (b.id || b.ariaLabel || b.textContent)] : hit !== b && !b.contains(hit) ? ['covered: ' + (b.id || b.ariaLabel || b.textContent)] : []
  })), [], size)
  // Nothing in the panel is cut off either.
  const whole = async what => assert.ok(await page.evaluate(() => { const p = document.querySelector('#panel'); return p.scrollHeight <= p.clientHeight + 1 }), 'panel text cut off: ' + what)
  const check = async name => { await layout(); await reachable(name); await shot(name); await whole(name) }
  // Puts a state into the save slot, as an older session would have left it.
  const plant = (saveVersion, state) => page.evaluate(async ([saveVersion, state]) => {
    const { storage } = await import('./sdk.js'), manifest = await (await fetch('./game.manifest.json')).json()
    const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 }), revision = (await slot.load())?.revision ?? 0
    const result = await slot.commit({ gameId: manifest.id, seed: 7, tick: 40, pending: [], backlog: 0, revision: revision + 1, saveVersion, state }, revision)
    slot.close()
    return result
  }, [saveVersion, state])
  const done = []

  // ---- Title and maps ----
  await page.goto(url); await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // The sample before this one used the same game id. Its players still have this save, and it must not stop the game.
  assert.equal(await plant(1, { lives: 3, gold: 20, wave: 1, running: false, enemies: [], towers: [] }), 'ok')
  await page.reload(); await ready()
  assert.equal((await view()).games, 0, 'the old sample starts fresh')
  assert.match(await page.locator('#page').textContent(), /Play/)
  await layout(); await shot('01-title')
  await press('maps')
  await layout(); await shot('02-maps')
  assert.match(await page.locator('.maps').textContent(), /Win Reed Bend to open/)
  done.push('old save')

  // ---- The first map ----
  await press('start')
  await page.waitForTimeout(250)
  assert.match(await panel(), /glowing deck/)
  await check('03-first-map')
  await pad(6)
  await page.waitForTimeout(80)
  await check('04-empty-deck')
  const before = await view()
  await press('pick', '[data-pick=pot]')
  assert.match(await panel(), /Cannot hit flyers.*Build for 80/)
  await press('pick', '[data-pick=bow]')
  await page.waitForTimeout(80)
  await check('05-bow-preview')
  assert.deepEqual((await view()).run.coins, before.run.coins, 'looking costs nothing')
  await press('buy')
  let s = await view()
  assert.equal(s.run.towers[0].kind, 'bow'); assert.equal(s.run.coins, before.run.coins - 60)
  await pad(8); await press('pick', '[data-pick=pot]'); await press('buy'); await press('unpick').catch(() => {})
  await page.locator('[data-pad="8"]').tap()
  assert.match(await panel(), /Start wave 1.*6 Beetles/)
  await press('foe'); await page.waitForTimeout(60); await check('06-pest-card'); await press('back')

  await page.locator('#speed').tap(); await page.locator('#speed').tap()
  assert.equal(await page.locator('#speed').textContent(), '3x')
  await page.locator('#call').tap()
  await page.locator('#meet[open]').waitFor()
  await page.waitForTimeout(150); await layout(); await shot('07-new-pest')
  const frozen = await view(); await page.waitForTimeout(250)
  assert.equal((await view()).run.t, frozen.run.t, 'the card stops the clock')
  assert.equal(await cards(), 1)
  await until(() => window.reedWatch.view().run.foes.length >= 4)
  await page.waitForTimeout(1500)
  await check('08-wave-1')
  await until(() => window.reedWatch.view().run.paid >= 1)
  s = await view()
  assert.equal(s.run.lives, 20); assert.ok(s.run.coins > 50)

  // Raise, aim, sell, and build while the game is paused.
  await page.locator('#pause').tap()
  await pad(6); await page.waitForTimeout(60); await check('09-guard')
  await press('pick', '[data-pick="1"]'); await page.waitForTimeout(60); await check('10-raise-preview')
  const poor = await view(), stopped = poor.run.t
  await press('buy')
  assert.equal((await view()).run.towers[0].level, 1)
  await press('aim', '[data-aim=strongest]')
  assert.equal((await view()).run.towers[0].aim, 'strongest')
  await pad(8); await press('pick', '[data-pick=sell]'); await page.waitForTimeout(60); await check('11-sell')
  await press('buy')
  s = await view()
  assert.equal(s.run.towers.length, 1); assert.equal(s.run.coins, poor.run.coins - 50 + 56); assert.equal(s.run.t, stopped, 'choices never move the clock')
  await press('pick', '[data-pick=bow]'); await press('buy')
  await page.locator('#pause').tap()
  done.push('build', 'raise', 'sell')

  // Waves 2 and 3, sent early.
  await page.locator('#call').tap()
  await until(() => window.reedWatch.view().run.paid >= 2)
  await page.locator('[data-pad="7"]').tap()
  if (await page.locator('[data-pick=lamp]').count()) { await press('pick', '[data-pick=lamp]'); if (await page.locator('[data-do=buy]:enabled').count()) await press('buy') }
  await page.waitForTimeout(100)
  const wait = Number(/\+(\d+)/.exec(await page.locator('#call').textContent())?.[1]), coins = (await view()).run.coins
  assert.ok(wait > 0, 'early coins are on the button')
  await page.locator('#call').tap()
  assert.ok((await view()).run.coins >= coins + wait - 1)
  await page.locator('#meet[open]').waitFor(); assert.equal(await cards(), 1)
  await until(() => window.reedWatch.view().run.foes.length >= 5)

  // ---- A reload in the middle of a wave ----
  await page.locator('#menu-open').tap(); await layout(); await shot('12-menu')
  await page.locator('[data-do=leave]:visible').scrollIntoViewIfNeeded()
  const leave = await page.locator('[data-do=leave]:visible').boundingBox()
  for (let i = 0; i < 2; i++) { await page.mouse.click(leave.x + leave.width / 2, leave.y + leave.height / 2); await page.waitForTimeout(80) }
  assert.ok((await view()).run, 'a double click does not leave the map')
  await page.waitForTimeout(150); await saved()
  const middle = await view()
  await page.reload(); await ready(); await layout(); await shot('13-title-continue')
  await press('continue')
  assert.deepEqual(await view(), middle, 'a reload changes nothing')
  assert.ok(middle.run.foes.length >= 5 && await page.evaluate(() => window.reedWatch.held()))
  await page.waitForTimeout(100); await check('14-held')
  await context.setOffline(true)
  await page.reload(); await ready(); await press('continue')
  assert.deepEqual(await view(), middle, 'the offline copy has the same wave')
  await page.locator('#pause').tap()
  await until(t => window.reedWatch.view().run.t > t + 20, middle.run.t)
  await context.setOffline(false)
  done.push('reload mid wave', 'offline')

  // ---- Later games from a saved state: the rules make it, the page only loads it. ----
  // towers: [spot, kind, level]. The wave before `wave` is over.
  const load = async (map, mode, wave, towers, more = {}) => {
    await page.locator('#menu-open').tap().catch(() => {})
    await page.waitForTimeout(120)
    const state = await page.evaluate(async ([map, mode, wave, towers, more]) => {
      const { watch } = await import('./rules.js'), { TOWERS, FOES } = await import('./data.js')
      const state = watch.init(5), give = (type, args) => { if (!watch.legal(state, { type, args })) throw Error('refused ' + type); watch.step(state, [{ type, args }, { type: 'hold', args: null }]) }
      state.best.forEach((b, i) => { if (i < map || mode !== 'normal') b.normal = 2 + i % 2 })
      state.met = Object.keys(FOES).filter(k => k !== 'king')
      give('start', { map, mode })
      const { coins } = state.run
      state.run.coins = 1e5
      for (const [pad, kind, level] of towers) { give('build', { pad, kind }); if (level) give('raise', { pad, level: 1 }); if (level > 1) give('raise', { pad, level }) }
      Object.assign(state.run, { coins, wave: wave - 1, paid: wave - 1 }, more)
      return state
    }, [map, mode, wave, towers, more])
    assert.equal(await plant(2, state), 'ok')
    await page.reload(); await ready(); await press('continue')
    if (await page.evaluate(() => window.reedWatch.held())) await page.locator('#pause').tap()
    while (await page.locator('#speed').textContent() !== '3x') await page.locator('#speed').tap()
  }
  // The last wave of the first map, played to the win.
  await load(0, 'normal', 8, [[6, 'bow', 3], [7, 'pot', 3], [8, 'lamp', 3], [3, 'heron', 3], [10, 'bow', 2], [9, 'heron', 2]])
  await page.locator('#call').tap()
  await page.waitForTimeout(4200); await check('15-last-wave')
  await until(() => window.reedWatch.screen() === 'result')
  s = await view()
  assert.equal(s.run.done, 'won'); assert.ok(s.best[0].normal > 0)
  await page.waitForTimeout(100); await layout(); await shot('16-won')
  await press('maps'); await layout(); await shot('17-maps-open')
  await press('start', '[data-map="1"][data-mode=normal]'); await page.waitForTimeout(200)
  s = await view(); assert.equal(s.run.map, 1)
  await check('18-split-ford')
  done.push('won map 1')

  // Every other map with a wave on it.
  await load(1, 'normal', 7, [[6, 'bow', 1], [4, 'pot', 2], [5, 'heron', 1], [8, 'bow', 0], [2, 'lamp', 2]])
  await page.locator('#call').tap(); await page.waitForTimeout(3500); await check('19-split-ford-wave')
  await load(2, 'normal', 9, [[4, 'bow', 3], [6, 'pot', 1], [7, 'lamp', 3], [9, 'heron', 3], [10, 'pot', 3], [2, 'bow', 1]])
  await page.locator('#call').tap(); await page.waitForTimeout(3800); await check('20-two-burrows')
  await load(3, 'hard', 8, [[2, 'bow', 2], [3, 'pot', 2], [6, 'heron', 2], [7, 'lamp', 2], [4, 'bow', 0]])
  await page.locator('#call').tap(); await page.waitForTimeout(3800); await check('21-the-knot')
  await load(4, 'normal', 1, []); await page.waitForTimeout(150); await check('22-kings-mire')

  // The boss, beaten by a strong watch.
  await load(4, 'normal', 12, [[1, 'bow', 2], [2, 'lamp', 2], [3, 'heron', 2], [4, 'bow', 2], [6, 'lamp', 2], [7, 'heron', 3], [8, 'pot', 3], [9, 'bow', 3], [10, 'lamp', 3], [11, 'bow', 2]])
  await page.locator('#call').tap()
  await page.locator('#meet[open]').waitFor(); await page.waitForTimeout(100); await shot('23-king-card'); await cards()
  await page.waitForTimeout(5000); await check('24-king')
  await until(() => window.reedWatch.view().run.foes.some(f => f.kind === 'king' && f.phase) || window.reedWatch.view().run.done)
  await page.waitForTimeout(250); await shot('25-king-calls')
  await until(() => window.reedWatch.screen() === 'result', undefined, 90000)
  assert.equal((await view()).run.done, 'won')
  await layout(); await shot('26-king-beaten')
  done.push('boss')

  // ---- Losing, and Last Stand ----
  await load(3, 'stand', 6, [[2, 'bow', 1]], { lives: 2 })
  await page.locator('#call').tap()
  await until(() => window.reedWatch.screen() === 'result')
  assert.equal((await view()).run.done, 'lost'); assert.equal((await view()).best[3].stand, 5)
  await layout(); await shot('27-stand-over')
  await press('start'); assert.equal((await view()).run.mode, 'stand')
  done.push('lost', 'last stand')

  // ---- Keys only ----
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter')
  await page.keyboard.press('1'); await page.keyboard.press('e')
  assert.equal((await view()).run.towers.length, 1)
  await page.keyboard.press('Backspace'); await page.keyboard.press('e'); assert.equal((await view()).run.towers.length, 0)
  await page.keyboard.press('x'); await page.keyboard.press('Space'); assert.ok(await page.evaluate(() => window.reedWatch.held()))
  await page.keyboard.press('n'); assert.equal((await view()).run.wave, 1)
  await page.keyboard.press('Escape'); assert.ok(await page.locator('#resume').isVisible()); await page.keyboard.press('Escape')
  done.push('keys')

  // ---- Every window size ----
  await load(4, 'normal', 7, [[2, 'bow', 1], [5, 'pot', 2], [6, 'heron', 3], [8, 'lamp', 1], [3, 'bow', 3], [0, 'pot', 1], [11, 'heron', 1]])
  await page.locator('#call').tap(); await page.waitForTimeout(3000)
  const size = page.viewportSize()
  for (const [w, h] of width === 390 ? [[390, 844], [844, 390], [768, 1024]] : [[1300, 871], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300)
    await page.locator('#pause').tap()
    await layout(); await reachable(w + 'x' + h); await shot('size-' + w + 'x' + h + '-wave')
    await pad(4); await press('pick', '[data-pick=heron]'); await page.waitForTimeout(260); await layout(); await reachable(w + 'x' + h); await shot('size-' + w + 'x' + h + '-build')
    await pad(2); await press('pick', '[data-pick="3"]'); await page.waitForTimeout(260); await layout(); await reachable(w + 'x' + h); await shot('size-' + w + 'x' + h + '-raise')
    await page.locator('[data-do=unpick]').tap(); await pad(2)
    // Every guard at every level fits its card, and so does each pest.
    for (const spot of [4, 2, 5, 6, 8, 3, 0, 11]) {
      await pad(spot); await whole(w + 'x' + h + ' spot ' + spot)
      for (const option of await page.locator('[data-do=pick]').all()) { await option.tap(); await whole(w + 'x' + h + ' spot ' + spot + ' ' + await option.getAttribute('aria-label')) }
      await pad(spot === 4 ? 2 : 4); await page.locator('#field').tap({ position: { x: 4, y: 4 } })
    }
    for (let i = 0; i < await page.locator('[data-do=foe]').count(); i++) { await page.locator('[data-do=foe]').nth(i).tap(); await whole(w + 'x' + h + ' pest ' + i); await press('back') }
    await page.locator('#pause').tap()
  }
  if (width !== 390) { await page.setViewportSize({ width: 1300, height: 871 }); await page.locator('#menu-open').tap(); await press('title'); await page.waitForTimeout(100); await layout(); await shot('size-1300x871-title'); await press('maps'); await page.waitForTimeout(100); await layout(); await shot('size-1300x871-maps'); await press('continue') }
  await page.setViewportSize(size); await page.waitForTimeout(150)
  done.push('sizes')

  // ---- A whole save that these rules refuse is kept until the player asks to start again ----
  await page.locator('#menu-open').tap(); await page.waitForTimeout(150); await saved()
  assert.equal(await plant(2, { v: 2, best: 'none' }), 'ok')
  const raw = () => page.evaluate(async () => {
    const { storage } = await import('./sdk.js'), slot = await storage.openSlot((await (await fetch('./game.manifest.json')).json()).id, 'main')
    const found = { now: (await slot.exportRaw()).state, archived: (await slot.archived())?.state }
    slot.close()
    return found
  })
  await page.reload(); await ready()
  assert.match(await page.locator('#page').textContent(), /cannot be opened/)
  await layout(); await shot('28-refused')
  assert.equal((await raw()).now.best, 'none', 'nothing is erased by itself')
  await press('renew')
  await page.waitForSelector('[data-do=maps]:visible')
  const after = await raw()
  assert.equal(after.now.games, 0); assert.equal(after.archived.best, 'none', 'the old save is archived')
  done.push('refused save')
  return { done }
}
