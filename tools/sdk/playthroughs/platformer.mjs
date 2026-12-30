// Plays Sky Post like a careful beginner: run right, jump when something is in the way. No route is recorded.
// It has to stand alone, because it also runs inside the page.
export function beginner(run, map, foes) {
  const b = run.me.body, row = Math.floor((b.y + 17) / 20), at = (c, r) => map.at(c, r)
  const col = Math.floor((b.x + 6) / 20), edge = Math.floor((b.x + 15) / 20)
  if (!b.grounded) return b.vy < 0 ? 6 : 2
  const gap = !'#=~'.includes(at(edge, row + 1)), wall = at(col + 1, row) === '#'
  const thorns = at(edge + 1, row) === '^' || at(edge, row) === '^'
  const foe = foes.some(f => f.kind !== 'storm' && f.x > b.x && f.x - b.x < 44 && Math.abs(f.y - b.y) < 24)
  return gap || wall || thorns || foe ? 6 : 2
}

export default async ({ page, context, url, width, shot, layout, assert }) => {
  const view = () => page.evaluate(() => window.skyPost.view())
  const screen = name => page.waitForFunction(n => window.skyPost?.screen() === n, name)
  await page.goto(url)
  await page.waitForSelector('#play:enabled')
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // The one screen demo that came before used the same id. Its save must not break the new game.
  const plant = (saveVersion, state) => page.evaluate(async ({ saveVersion, state }) => {
    const { storage } = await import('./sdk.js'), manifest = await (await fetch('./game.manifest.json')).json()
    const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 }), old = await slot.load()
    await slot.commit({ ...old, revision: (old?.revision ?? 0) + 1, gameId: manifest.id, seed: 103, tick: 500, pending: [], backlog: 0, saveVersion, state }, old?.revision ?? 0)
  }, { saveVersion, state })
  await plant(1, { body: { x: 30, y: 162 }, t: 500, status: 'alive', collected: [], events: [] })
  await page.reload()
  await page.waitForSelector('#play:enabled')
  assert.deepEqual([(await view()).open, (await view()).run], [0, null])
  await layout(); await shot('title')
  await page.locator('#play').tap(); await screen('routes')
  assert.equal(await page.locator('#cards button:enabled').count(), 1)
  await layout(); await shot('routes')
  await page.locator('[data-route="0"]').tap(); await screen('play')

  // A held thumb button moves the postie, and a pause holds the clock.
  const right = await page.locator('[data-action=right]').boundingBox()
  await page.evaluate(({ x, y }) => { const el = document.elementFromPoint(x, y); el.setPointerCapture = () => {}; el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9, button: 0 })) }, { x: right.x + 30, y: right.y + 30 })
  await page.waitForFunction(() => window.skyPost.column() > 5)
  await layout(); await shot('play')
  await page.locator('#pause').tap(); await screen('paused')
  const held = await view()
  await page.waitForTimeout(300)
  assert.deepEqual(await view(), held)
  await layout(); await shot('paused')

  // Reload in the middle, offline. The run goes on from the same spot.
  await page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved')
  await context.setOffline(true)
  await page.reload()
  await page.waitForSelector('#play:enabled')
  assert.deepEqual((await view()).run, held.run)
  assert.match(await page.locator('#play').textContent(), /Continue route 1/)
  await page.locator('#play').tap(); await screen('play')

  // The beginner finishes the first route with real key presses.
  await page.evaluate(async code => {
    const beginner = new Function('return ' + code)(), rules = await import('./rules.js')
    const held = new Set(), keys = { 2: 'ArrowRight', 4: 'Space' }
    const id = setInterval(() => {
      const { run } = window.skyPost.view()
      if (!run) return clearInterval(id)
      const map = rules.MAPS[run.level], bits = run.done ? 0 : beginner(run, map, map.foes.map(f => ({ kind: f.kind, ...rules.foeAt(f, run.t) })))
      for (const [bit, code] of Object.entries(keys)) {
        const down = !!(bits & bit)
        if (down !== held.has(code)) { down ? held.add(code) : held.delete(code); dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })) }
      }
      if (run.done) clearInterval(id)
    }, 8)
  }, beginner.toString())
  await page.waitForFunction(() => window.skyPost.column() > 30, undefined, { timeout: 20000 })
  await shot('middle')
  await page.waitForFunction(() => window.skyPost.screen() === 'result', undefined, { timeout: 45000 })
  await layout(); await shot('result')
  const done = await view()
  assert.equal(done.open, 1)
  await page.locator('#next').tap(); await screen('play')
  assert.equal((await view()).run.level, 1)
  await page.locator('#pause').tap(); await screen('paused')
  await page.locator('#leave').tap(); await screen('routes')
  assert.equal(await page.locator('#cards button:enabled').count(), 2)

  // Sound choices survive a reload.
  await page.locator('#music').tap()
  await page.reload(); await page.waitForSelector('#play:enabled')
  assert.equal(await page.locator('#music').getAttribute('aria-pressed'), 'false')
  await context.setOffline(false)

  // Look at every other route through a save, at its hardest looking spot.
  for (const [level, tick] of [[1, 420], [3, 300], [4, 330], [5, 330], [6, 420], [7, 700]]) {
    await page.evaluate(async ({ level, tick }) => {
      const { storage } = await import('./sdk.js'), rules = await import('./rules.js')
      const manifest = await (await fetch('./game.manifest.json')).json(), slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
      const old = await slot.load(), run = rules.startRun(level)
      const jumpy = i => (i % 46 < 24 ? 6 : 2)
      let best = structuredClone(run)
      for (let i = 0; i < tick; i++) { rules.advance(run, jumpy(i)); if (!run.wait && run.me.body.x > best.me.body.x) best = structuredClone(run) }
      best.events = []
      await slot.commit({ ...old, revision: old.revision + 1, state: { ...old.state, open: 7, run: best, last: null } }, old.revision)
    }, { level, tick })
    await page.reload(); await page.waitForSelector('#play:enabled')
    await page.locator('#play').tap(); await screen('play')
    await page.waitForTimeout(250)
    await shot('route' + (level + 1))
  }
  // A whole save these rules refuse: say so, and only start again when asked.
  await plant(2, { open: 99 })
  await page.reload()
  await page.waitForSelector('#fresh:visible')
  assert.match(await page.locator('#play').textContent(), /cannot be opened/)
  await layout(); await shot('unreadable')
  await page.locator('#fresh').tap()
  await page.waitForSelector('#play:enabled')
  assert.equal((await view()).open, 0)
  return { width, seconds: +(done.last.time / 60).toFixed(1), stamps: done.last.stamps, falls: done.last.deaths }
}
