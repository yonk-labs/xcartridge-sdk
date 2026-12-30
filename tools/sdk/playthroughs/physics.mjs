// Plays Last Straw with a finger: the stored answers of the first levels, a save in the middle of a shot, and the keys.
import { LEVELS } from '../../../sdk/examples-physics/levels.js'

/** Fires every stored answer and says where each piece ends, to four digits. It also runs inside the page, so it has to stand alone. */
export const endings = (farm, LEVELS) => LEVELS.map((level, i) => {
  let s = farm.step({ ...farm.init(), open: LEVELS.length - 1 }, [{ type: 'start', args: i }])
  for (const [angle, power, tap] of level.answer) { s = farm.step(s, [{ type: 'fire', args: [angle, power] }]); while (s.shot) s = farm.step(s, tap && s.shot.t === tap ? [{ type: 'tap', args: null }] : []) }
  return [s.end, s.told, ...s.pieces.map(p => [p.k, p.x, p.y, p.a].join())].join(' ')
})

export default async ({ page, context, url, width, height, shot, layout, assert }) => {
  const view = () => page.evaluate(() => window.lastStraw.view()), rest = () => page.waitForFunction(() => !window.lastStraw.view().shot, undefined, { timeout: 30000 })
  const screen = (name, timeout = 15000) => page.waitForFunction(n => window.lastStraw?.screen() === n, name, { timeout })
  const x = width * 0.6, y = height * 0.5
  const touch = (type, x, y) => page.evaluate(([type, x, y]) => { const el = document.querySelector('#view'); el.setPointerCapture = () => {}; el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y })) }, [type, x, y])
  /** Drags back like a sling. The aim follows the finger, so it is close to the answer and not exactly it. */
  const drag = async ([angle, power], keep) => { const far = 24 + power / 1000 * Math.min(190, width * 0.36), a = angle / 10 * Math.PI / 180; await touch('pointerdown', x, y); await touch('pointermove', x - Math.cos(a) * far, y + Math.sin(a) * far); if (keep) { await page.waitForTimeout(80); await keep() } await touch('pointerup', x, y) }
  await page.goto(url); await page.waitForSelector('#play:enabled', { timeout: 20000 })
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // The same shots end the same here as in Node, to the last digit.
  const { farm } = await import('../../../sdk/examples-physics/rules.js')
  assert.deepEqual(await page.evaluate(async code => { const endings = new Function('return ' + code)(), { farm } = await import('./rules.js'), { LEVELS } = await import('./levels.js'); return endings(farm, LEVELS) }, endings.toString()), endings(farm, LEVELS))

  await layout(); await shot('title'); await page.locator('#play').tap(); await screen('farms')
  assert.equal(await page.locator('#cards button:enabled').count(), 1); await layout(); await shot('farms')
  await page.locator('[data-level="0"]').tap(); await screen('play'); await layout()

  /** One shed, like a player: fire the answer, and try again when the finger was a little off. */
  const clear = async i => {
    for (let tries = 0; tries < 8; tries++) {
      for (const aim of LEVELS[i].answer) {
        if ((await view()).end) break
        await drag(aim); await page.waitForFunction(() => window.lastStraw.view().shot)
        // Waiting and tapping happen inside the page: a tap from out here would come too late.
        if (aim[2]) assert.ok(await page.evaluate(t => new Promise(done => { const look = () => { const b = document.querySelector('#burst'), at = window.lastStraw.view().shot?.t; if (at < t) return requestAnimationFrame(look); const seen = !b.hidden; b.click(); done(seen) }; look() }), aim[2]))
        await page.waitForTimeout(aim[2] ? 350 : 900); await shot('level-' + (i + 1)); await rest()
      }
      if ((await view()).end === 'won') return screen('result')
      if ((await view()).end) { await screen('result'); await page.locator('#next').tap(); await screen('play') } else { await page.locator('#again').tap(); await page.waitForTimeout(100) }
    }
    throw Error('Could not clear shed ' + (i + 1))
  }

  // A short drag is a change of mind. A shot into the grass costs one.
  await touch('pointerdown', x, y); await touch('pointermove', x - 10, y + 5); await touch('pointerup', x, y); await page.waitForTimeout(150); assert.equal((await view()).left.length, 4)
  await drag([200, 60]); await page.waitForFunction(() => window.lastStraw.view().shot); await rest(); const mud = await view(); assert.equal(mud.left.length, 3)

  // Leave in the middle of a shot, offline. The rest of it happens as if nobody had left.
  await drag(LEVELS[0].answer[0], () => shot('aim')); await page.waitForFunction(() => window.lastStraw.view().shot?.t > 60)
  await page.locator('#pause').tap(); await screen('paused'); const held = await view(); await layout(); await shot('paused')
  await page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved'); await context.setOffline(true); await page.reload(); await page.waitForSelector('#play:enabled')
  const back = await view(); assert.deepEqual(back.things, held.things); assert.equal(back.shot.t, held.shot.t)
  assert.equal(await page.locator('#play').textContent(), 'Continue'); await page.locator('#play').tap(); await screen('play'); await rest()
  let whole = farm.step({ ...farm.init(), level: 0, pieces: mud.things, left: mud.left }, [{ type: 'fire', args: [held.shot.angle, held.shot.power] }]); while (whole.shot) whole = farm.step(whole, [])
  assert.deepEqual((await view()).things, whole.pieces)

  // Four sheds. A melon bursts with its own button.
  if ((await view()).end) { await screen('result'); await page.locator((await view()).end === 'won' ? '#back' : '#next').tap(); if ((await view()).level === null) { await screen('farms'); await page.locator('[data-level="0"]').tap() } } else await page.locator('#again').tap()
  await screen('play')
  // The window loses its focus after the last crow, before the result is up. Resume has to lead to the result.
  for (let tries = 0; tries < 8; tries++) {
    await drag(LEVELS[0].answer[0]); await page.waitForFunction(() => window.lastStraw.view().shot)
    const end = await page.evaluate(() => new Promise(done => { const look = () => { const s = window.lastStraw.view(); if (s.end) { window.dispatchEvent(new Event('blur')); done(s.end) } else if (!s.shot) done(null); else requestAnimationFrame(look) }; look() }))
    if (end) { assert.equal(await page.evaluate(() => window.lastStraw.screen()), 'paused'); await page.locator('#resume').tap(); await screen('result', 3000); await page.locator(end === 'won' ? '#back' : '#next').tap(); if (end === 'won') { await screen('farms'); await page.locator('[data-level="0"]').tap() } await screen('play'); break }
    await page.locator('#again').tap(); await page.waitForTimeout(100)
  }
  await clear(0); await layout(); await shot('result'); assert.ok((await view()).best[0] >= 1)
  for (const i of [1, 2, 3]) { await page.locator('#next').tap(); await screen('play'); await clear(i) }
  assert.ok((await view()).open >= 4)

  // Keys turn the catapult and fire.
  await page.locator('#next').tap(); await screen('play')
  const from = await page.evaluate(() => ({ ...window.lastStraw.aim() }))
  await page.keyboard.down('ArrowUp'); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(300); await page.keyboard.up('ArrowUp'); await page.keyboard.up('ArrowRight')
  const to = await page.evaluate(() => window.lastStraw.aim()); assert.ok(to.angle > from.angle && to.power > from.power)
  await page.keyboard.press('Space'); await page.waitForFunction(() => window.lastStraw.view().shot); await layout()
  await context.setOffline(false)
  return { cleared: 4 }
}
