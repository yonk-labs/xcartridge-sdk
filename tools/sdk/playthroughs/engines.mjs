// Plays Bee Line and switches the engine in the middle of a round. Then runs the examples of the engine guide on the real engines.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
/** Flies to the nearest open flower and goes home with `carry` of them. A careful one goes home early when a wasp is angry.
 *  It has to stand alone, because it also runs inside the page. */
export function pilot(s, look, HIVE, carry = 4, careful = true) {
  const { bee } = s, now = look(s, s, 1), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const to = p => { const d = far(p, bee) || 1; return [Math.round((p.x - bee.x) / d * 8), Math.round((p.y - bee.y) / d * 8)] }
  const wasps = now.wasps.filter(w => w.here)
  if (bee.load >= carry || careful && bee.load && wasps.some(w => w.angry)) return to(HIVE)
  const open = now.flowers.filter(f => f.open && (!careful || !bee.load || wasps.every(w => far(w, f) > 2.6))).sort((a, b) => far(a, bee) - far(b, bee))
  return open.length ? to(open[0]) : bee.load ? to(HIVE) : [0, 0]
}

/** Lets the pilot press the arrow keys until the round ends. */
export const fly = page => page.evaluate(async code => {
  const pilot = new Function('return ' + code)(), { look, HIVE } = await import('./rules.js'), held = new Set()
  clearInterval(window.flying)
  window.flying = setInterval(() => {
    const s = window.beeLine.view(), [x, y] = s.on && window.beeLine.screen() === 'play' ? pilot(s, look, HIVE) : [0, 0]
    for (const [key, down] of [['ArrowRight', x > 3], ['ArrowLeft', x < -3], ['ArrowDown', y > 3], ['ArrowUp', y < -3]])
      if (down !== held.has(key)) { down ? held.add(key) : held.delete(key); dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: key, bubbles: true })) }
  }, 16)
}, pilot.toString())

/** The three examples of sdk/docs/engines.md, exactly as printed: the rules, then one page for each engine. */
async function guide(context, url, assert) {
  const { build } = await import('esbuild')
  const [rules, phaser, three] = [...readFileSync('sdk/docs/engines.md', 'utf8').matchAll(/^```js[^\n]*\n([\s\S]*?)^```$/gm)].map(m => m[1])
  for (const [name, code] of Object.entries({ phaser, three })) {
    const { outputFiles } = await build({ stdin: { contents: code, resolveDir: process.cwd() }, bundle: true, format: 'iife', write: false, logLevel: 'silent',
      alias: { phaser: resolve('sdk/examples-engines/phaser.js'), three: resolve('sdk/examples-engines/three.js'), '@xcartridge/runtime': resolve('sdk/runtime/index.ts') },
      plugins: [{ name: 'rules', setup(b) {
        b.onResolve({ filter: /^\.\/rules\.js$/ }, () => ({ path: 'rules', namespace: 'doc' }))
        b.onLoad({ filter: /.*/, namespace: 'doc' }, () => ({ contents: rules + '; window.dot = () => game.view().x', resolveDir: process.cwd() }))
      } }] })
    const page = await context.newPage(), wrong = []
    page.on('pageerror', e => wrong.push(String(e)))
    await page.route('**/engine-guide', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><div id="stage"></div>' }))
    await page.goto(url + 'engine-guide'); await page.addScriptTag({ content: outputFiles[0].text })
    await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400)
    /** Where the yellow dot is on the picture, from 0 to 1. */
    const seen = async () => page.evaluate(async png => {
      const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode()
      const c = new OffscreenCanvas(img.width, img.height).getContext('2d'); c.drawImage(img, 0, 0)
      const d = c.getImageData(0, 0, img.width, img.height).data; let sum = 0, n = 0
      for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 150 && d[i + 2] < 90) { sum += i / 4 % img.width; n++ }
      return n ? sum / n / img.width : null
    }, (await page.locator('#stage canvas').screenshot()).toString('base64'))
    const spot = await seen(); assert.ok(spot, name + ' guide draws the dot')
    await page.locator('#stage canvas').tap()
    let moved = spot
    for (let i = 0; i < 20 && Math.abs(moved - spot) < 0.05; i++) { await page.waitForTimeout(100); moved = await seen() }
    assert.ok(Math.abs(moved - spot) >= 0.05, name + ' guide moves the dot: ' + spot + ' to ' + moved)
    assert.deepEqual(wrong, []); await page.close()
  }
}

export default async ({ page, context, url, width, shot, layout, assert }) => {
  const view = () => page.evaluate(() => window.beeLine.view()), engines = () => page.evaluate(() => window.beeLine.engines())
  const screen = (name, timeout = 5000) => page.waitForFunction(n => window.beeLine?.screen() === n, name, { timeout })
  /** How many colors a half of the screen shows. One that draws nothing has very few. */
  const colors = async id => page.evaluate(async png => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode()
    const c = new OffscreenCanvas(64, 64).getContext('2d'); c.drawImage(img, 0, 0, 64, 64)
    const d = c.getImageData(0, 0, 64, 64).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add(d[i] >> 5 << 6 | d[i + 1] >> 5 << 3 | d[i + 2] >> 5)
    return seen.size
  }, (await page.locator('#' + id).screenshot()).toString('base64'))
  const open = async () => { await page.waitForFunction(() => document.querySelector('#play:enabled'), undefined, { timeout: 30000 }) }
  await page.goto(url); await open()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  assert.deepEqual(await engines(), ['phaser', 'three'])
  // Three quick choices while three.js is still loading start it once.
  await page.locator('[data-engine=phaser]').tap(); await page.reload(); await open()
  await page.evaluate(() => { for (const id of ['three', 'both', 'three', 'both']) document.querySelector(`[data-engine=${id}]`).click() })
  await page.waitForFunction(() => window.beeLine.engines().length === 2, undefined, { timeout: 15000 }); await page.waitForTimeout(500)
  assert.deepEqual(await page.evaluate(() => ['phaser', 'three'].map(id => document.querySelectorAll(`#${id} canvas`).length)), [1, 1])
  await layout(); await shot('title')
  await page.locator('#play').tap(); await screen('play')

  // A finger that drags to the left flies to the left, over either picture.
  const from = (await view()).bee.x, half = await page.locator('#three').boundingBox(), x = half.x + half.width / 2, y = half.y + half.height / 2
  await page.evaluate(([x, y]) => { const el = document.querySelector('#stage'); el.setPointerCapture = () => {}; for (const [type, cx] of [['pointerdown', x], ['pointermove', x - 60]]) el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 5, clientX: cx, clientY: y })) }, [x, y])
  await page.waitForFunction(from => window.beeLine.view().bee.x < from - 1, from)
  await page.evaluate(() => document.querySelector('#stage').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 5 })))

  // Switch the engine while the round runs. The clock never stops, and each picture shows something.
  await fly(page)
  let t = (await view()).t
  for (const [name, on] of [['phaser', ['phaser']], ['three', ['three']], ['both', ['phaser', 'three']]]) {
    await page.locator(`[data-engine=${name}]`).tap(); await page.waitForTimeout(700)
    assert.deepEqual(await engines(), on)
    const now = (await view()).t; assert.ok(now > t, name + ' keeps the round going'); t = now
    for (const id of on) assert.ok(await colors(id) > 5, id + ' draws the garden in ' + name)
    await layout(); await shot(name)
  }

  // Pause, reload offline, and go on from the same spot with the other engine.
  await page.locator('#pause').tap(); await screen('paused'); const held = await view()
  await page.waitForTimeout(300); assert.deepEqual(await view(), held); await layout(); await shot('paused')
  await page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved')
  await context.setOffline(true); await page.reload(); await open()
  assert.deepEqual(await view(), held); assert.equal(await page.locator('#play').textContent(), 'Continue')
  await page.locator('[data-engine=phaser]').tap(); await page.locator('#play').tap(); await screen('play'); await fly(page)
  await page.waitForTimeout(500); assert.ok((await view()).t > held.t)

  await screen('result', 90000)
  const end = await view(); assert.ok(end.score > 0 && end.best === end.score && end.rounds === 1); await layout(); await shot('result')
  await page.locator('#next').tap(); await screen('play'); assert.equal((await view()).score, 0)
  await context.setOffline(false)
  await guide(context, url, assert)
  return { score: end.score }
}
