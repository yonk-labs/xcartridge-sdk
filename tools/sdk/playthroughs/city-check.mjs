// A short real-input and offline restore check for all four towns on software WebGL.
// node tools/sdk/browser.mjs --city-fps --city-check
export default async function cityCheck({ page, context, url, shot, assert }) {
  page.setDefaultTimeout(45000)
  const tap = selector => page.locator(selector).tap()
  const run = () => page.evaluate(() => window.alleys?.state.run ??
    (window.dryCreek ?? window.sublevel ?? window.lantern).view().run)
  const screen = expected => page.waitForFunction(expected => {
    const game = window.dryCreek ?? window.sublevel ?? window.lantern
    return game ? game.screen() === expected && !game.moving() :
      window.alleys?.screen === expected && !window.alleys.moving
  }, expected)
  const start = Date.now()
  await page.goto(url)
  await page.waitForFunction(() => navigator.serviceWorker.controller && !document.querySelector('#play').disabled)
  await tap('#play')
  await screen('setup')
  await tap('#story-start')
  await screen('play')
  const firstPlayMs = Date.now() - start
  const cached = () => page.evaluate(async () => {
    const key = (await caches.keys()).find(name => name.includes('/xcartridge/'))
    return (await (await caches.open(key)).keys()).length
  })
  const openingFiles = await cached()
  const initial = await run()
  let action
  if (initial.heroes) {
    await tap('#pack-open')
    await screen('goods')
    await tap('#goods .it-close')
    await screen('play')
    action = 'squad pack'
  } else if (initial.hero) {
    // Walk while jumping with a second thumb. Observe the jump even on a slow frame.
    const cdp = await context.newCDPSession(page)
    const { width, height } = page.viewportSize()
    const box = await page.locator('[data-do=jump]').boundingBox()
    const stick = { id: 1, x: width * 0.2, y: height * 0.75 }
    const jump = { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', stick)
    stick.x += 48
    await send('touchMove', stick)
    await page.waitForFunction(x => window.alleys.state.run.hero.x > x + 15, initial.hero.x)
    await send('touchStart', stick, jump)
    await page.waitForFunction(() => window.alleys.state.run.hero.hop)
    await send('touchEnd')
    action = 'two-thumb running jump'
  } else {
    await page.keyboard.down('KeyW')
    await page.waitForFunction(start => {
      const p = (window.dryCreek ?? window.sublevel).view().run.fps.player
      return Math.hypot(p.x - start.x, p.y - start.y) > 0.5
    }, initial.fps.player)
    await page.keyboard.up('KeyW')
    await tap('#chart-open')
    await page.waitForFunction(() => !document.querySelector('#chart').hidden)
    await tap('#chart-open')
    action = 'walk and map'
  }
  await shot('check-playing')
  await tap('#pause')
  await screen('paused')
  const stopped = await run()
  await page.waitForTimeout(300)
  assert.deepEqual(await run(), stopped)
  await page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved')
  await context.setOffline(true)
  await page.reload()
  await screen('title')
  assert.deepEqual(await run(), stopped, 'the saved game survives an offline reload')
  await tap('#play')
  await screen('play')
  await shot('check-restored')
  await tap('#pause')
  await screen('paused')
  await tap('#paused-settings')
  await screen('settings')
  await tap('#offline:enabled')
  await page.waitForFunction(() => document.querySelector('#offline').textContent.includes('Retry'))
  await context.setOffline(false)
  await tap('#offline:enabled')
  await page.waitForFunction(() => document.querySelector('#offline').textContent.includes('saved offline'))
  const fullFiles = await cached()
  assert.ok(fullFiles > openingFiles, 'first play defers unused city art')
  await shot('full-offline')
  return { action, offlineRestore: true, firstPlayMs, openingFiles, fullFiles }
}
