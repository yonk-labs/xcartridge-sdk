// Plays Cobble Row by tapping, as a person would: the first weeks, a pause and an offline reload in the middle of a week,
// the whole year to its ranking, an earlier week restored, a lost market, and saves that are old or broken.
export default async function ({ page, context, url, width, shot, layout, assert }) {
  const view = () => page.evaluate(() => window.cobbleRow.view())
  const at = () => page.evaluate(() => window.cobbleRow.screen())
  const ready = () => page.waitForFunction(() => window.cobbleRow)
  const press = async what => { await page.locator(`[data-do=${what}]:visible`).first().tap() }
  const pitch = async id => { await page.locator(`[data-pitch="${id}"]`).first().tap() }
  const quiet = () => page.waitForFunction(() => !window.cobbleRow.backlog() && !window.cobbleRow.running(), undefined, { timeout: 20000 })
  const saved = async () => { await page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved'); await page.waitForTimeout(200) }
  // Whoever is at the desk gets an answer. A gamble then shows what came of it.
  const answer = async pick => {
    if (!(await view()).event) return
    if (!await page.locator('#pick[open]').count()) await press('answer')
    await page.locator('[data-do=reply]:enabled')[pick]().tap()
    if (await page.locator('#pick[open]').count()) { await layout(); await shot('21-gamble'); await page.locator('#pick [data-do=close]').tap() }
  }
  const number = text => Number(text.replace('−', '-').replace('+', ''))
  const done = []
  // On the street every live control is on the screen, and nothing in the panel hides below its edge.
  const fits = async () => {
    await layout()
    assert.deepEqual(await page.evaluate(() => {
      const say = document.querySelector('#panel .say')
      return [...[...document.querySelectorAll('#market button')].filter(b => { const r = b.getBoundingClientRect(); return b.offsetParent && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) }).map(b => 'off screen: ' + (b.getAttribute('aria-label') ?? b.textContent)),
        ...[...document.querySelectorAll('#panel button')].filter(b => { const r = b.getBoundingClientRect(), p = document.querySelector('#panel').getBoundingClientRect(); return b.offsetParent && (r.bottom > p.bottom + 1 || r.top < p.top - 1) }).map(b => 'outside the panel: ' + b.textContent),
        ...(say && say.scrollHeight > say.clientHeight + 2 ? ['panel text is cut: ' + say.textContent.slice(0, 160)] : [])]
    }), [])
  }

  // The same market every time, so a failure can be run again. MARKET_SEED picks another one, but this
  // player takes the first answer to everything and goes broke in some of them.
  // The sounds draw noise from it too, whenever the speakers are ready, so it starts over just before the market does.
  await page.addInitScript(seed => { let n = seed; window.sameMarket = () => { n = seed }; Math.random = () => (n = n * 16807 % 2147483647) / 2147483647 }, Number(process.env.MARKET_SEED ?? 16035615))
  await page.goto(url); await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)

  // The sample before this one used the same game id. Its players still have this save, and it must not stop the game.
  const plant = (saveVersion, state) => page.evaluate(async ([saveVersion, state]) => {
    const { storage } = await import('./sdk.js'), manifest = await (await fetch('./game.manifest.json')).json()
    const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 6, every: 8 }), revision = (await slot.load())?.revision ?? 0
    const result = await slot.commit({ gameId: manifest.id, seed: 7, tick: 40, pending: [], backlog: 0, revision: revision + 1, saveVersion, state }, revision)
    slot.close()
    return result
  }, [saveVersion, state])
  assert.equal(await plant(1, { grid: {}, day: 12, cash: 90, gate: false, result: null }), 'ok')
  await page.reload(); await ready()
  assert.equal((await view()).phase, 'new', 'the old sample starts fresh')
  await layout(); await shot('01-title')
  await press('levels'); await layout(); await shot('02-levels')
  await page.evaluate(() => document.querySelector('[data-level=normal]').addEventListener('click', window.sameMarket, { capture: true, once: true }))
  await page.locator('[data-level=normal]').tap()
  await page.waitForTimeout(200); await fits(); await shot('03-street')
  const street = await page.locator('#street').boundingBox()

  // ---- The first stall: what the card promises is what the week brings. ----
  let s = await view()
  await pitch(0); await fits(); await shot('04-trades')
  await page.locator('[data-trade=bread]').tap(); await fits(); await shot('05-card')
  const promised = number(await page.locator('.sums span:has-text("Next 7 days") b').textContent()), cost = Number(await page.locator('.sums b').first().textContent())
  await press('back'); await press('leave')
  assert.deepEqual(await view(), s, 'looking costs nothing')
  await pitch(0); await page.locator('[data-trade=bread]').tap(); await press('confirm')
  assert.equal((await view()).day, 0, 'a decision takes no day')
  await fits()
  await press('week')
  if (width === 390) {
    await page.waitForFunction(() => window.cobbleRow.view().day === 2); await fits(); await shot('06-running')
    // People walk where the rules send customers.
    const row = await page.evaluate(() => ({ folk: window.cobbleRow.folk(), shops: Object.values(window.cobbleRow.view().shops).map(x => x.pitch) }))
    assert.ok(row.folk.length > 0 && row.folk.every(p => row.shops.includes(p)), 'walkers go to open stalls: ' + JSON.stringify(row))
    await press('skip')
  }
  await quiet()
  assert.equal((await view()).cash, s.cash - cost + promised, 'the forecast came true')
  await fits(); await shot('07-report')
  done.push('forecast')

  // ---- Stop in the middle of a week. Choosing still works, and a reload with no network keeps the booked days. ----
  await pitch(1); await page.locator('[data-trade=fish]').tap(); await press('confirm')
  await press('week')
  if (width === 390) {
    await page.waitForFunction(() => window.cobbleRow.backlog() < 6)
    await press('hold')
    const held = await view()
    await page.waitForTimeout(1300)
    assert.deepEqual(await view(), held, 'a held clock stands still')
    await press('builds'); await fits(); await shot('08-build')
    await page.locator('[data-what=north]').tap(); await fits(); await press('confirm')
    s = await view()
    assert.deepEqual([s.day, s.cash, s.built.north], [held.day, held.cash - 140, true])
  }
  await saved()
  s = await view()
  const owed = await page.evaluate(() => window.cobbleRow.backlog())
  // With reduced motion a booked week is paid off at once, so there is nothing left in the middle.
  if (width === 390) assert.ok(owed > 0)
  await context.setOffline(true)
  await page.reload(); await ready()
  await layout(); await shot('09-continue')
  await press('continue')
  assert.deepEqual(await view(), s, 'the offline copy has the same week')
  assert.equal(await page.evaluate(() => window.cobbleRow.backlog()), owed)
  await fits()
  if (owed) { await press('goon'); await press('skip'); await quiet() }
  await context.setOffline(false)
  done.push('pause', 'offline reload')

  await answer('first')

  // ---- Everything on the street answers a tap. ----
  for (const [what, name] of [['[data-gate=town]', 'town-gate'], ['[data-gate=river]', 'river-gate'], ['[data-house="1"]', 'house'], ['[data-spot="1"]', 'square'], ['[data-pitch="5"]', 'rival-stall'], ['[data-pitch="9"]', 'no-lane'], ['[data-pitch="0"]', 'own-stall']]) {
    await page.locator(what).first().tap(); await fits(); await shot('10-' + name)
  }
  await press('leave')
  for (const name of ['almanac', 'rivals', 'goal', 'mood', 'books']) {
    if (!await page.locator(`[data-do=${name}]:visible`).count()) await press('leave')
    await press(name); await page.waitForTimeout(80); await layout(); await shot('11-' + name); await page.locator('#pick [data-do=close]').tap()
  }
  await page.locator('#pause').tap(); await page.waitForSelector('#resume:visible')
  await layout(); await shot('12-menu')
  await page.locator('#menu [data-do=speed]').tap(); await page.locator('#menu [data-do=speed]').tap()
  await page.locator('#resume').tap()

  // ---- The year: answer who comes, take the idea when there is one, and run the week. ----
  const shown = new Set()
  const once = async (name, check = fits) => { if (!shown.has(name)) { shown.add(name); await check(); await shot('20-' + name) } }
  const plans = new Set()
  let weeks = 0
  while (await at() === 'market') {
    s = await view()
    if (s.event) {
      if (!await page.locator('#pick[open]').count()) await press('answer')
      await once('visitor-' + (shown.has('visitor-first') ? s.event.id : 'first'), layout)
      await answer('first')
      continue
    }
    for (const r of Object.values(s.rivals)) if (r.plan && !plans.has(r.plan.kind)) {
      plans.add(r.plan.kind)
      if (await page.locator('[data-do=leave]:visible').count()) await press('leave')
      await once('plan-' + r.plan.kind)
    }
    if (s.report && s.day % 7 === 0 && s.day % 84 === 0) await once('season-' + s.day / 84)
    for (let i = 0; i < 2 && await page.locator('[data-do=idea]:visible').count(); i++) {
      const before = await view()
      await press('idea'); await once('idea-' + weeks % 6)
      await press('confirm')
      assert.notDeepEqual(await view(), before)
      if (await page.locator('[data-do=leave]:visible').count()) await press('leave')
    }
    if ((await view()).cash > 4500) {
      const house = (await view()).houses.findIndex(x => !x)
      if (house >= 0 && house < 3) { await page.locator(`[data-house="${house}"]`).tap(); await press('pick'); await once('buy-house'); if (await page.locator('[data-do=confirm]:enabled').count()) await press('confirm') }
    }
    await press(weeks++ % 3 ? 'week' : 'until')
    if (width === 390 && await page.locator('[data-do=skip]:visible').count()) await press('skip')
    await page.waitForFunction(() => window.cobbleRow.screen() !== 'market' || !window.cobbleRow.backlog() && !window.cobbleRow.running())
    // Nothing on the board moves by itself.
    if (weeks % 8 === 0 && await at() === 'market') { await fits(); assert.deepEqual(await page.locator('#street').boundingBox(), street) }
  }
  const end = await view()
  assert.equal(end.day, 336); assert.ok(end.result.rank >= 1)
  await layout(); await shot('30-year-over')
  done.push('year: place ' + end.result.rank + ', ' + end.result.table.find(r => r.who === 'you').worth + ' coins', 'rival plans: ' + [...plans].join(' '))
  await press('stay'); await fits(); await shot('31-free-play')
  await press('week'); if (width === 390) await press('skip'); await quiet()
  assert.equal((await view()).day, 343)
  await saved()

  // ---- An earlier week. ----
  if ((await view()).event) { if (!await page.locator('#pick[open]').count()) await press('answer'); await page.locator('#pick [data-do=close]').tap() }
  await page.locator('#ledger [data-do=books]').tap()
  const back = page.locator('#restores button').last()
  const [, week, day] = (await back.textContent()).match(/Week (\d+), day (\d+)/).map(Number)
  await layout(); await back.scrollIntoViewIfNeeded(); await shot('32-restore')
  await back.tap()
  const old = (week - 1) * 7 + day - 1
  await page.waitForFunction(d => window.cobbleRow.view().day === d, old)
  assert.ok(old < 343)
  await saved(); await page.reload(); await ready(); await press('continue')
  assert.equal((await view()).day, old, 'the restored week was saved')
  done.push('restored day ' + old)

  // ---- Large screens. ----
  if (width === 390) {
    const size = page.viewportSize()
    for (const [w, h] of [[768, 1024], [1300, 871], [1920, 1080], [320, 640]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150)
      if (await page.locator('#pick[open]').count()) await page.locator('#pick [data-do=close]').tap()
      await page.locator('[data-pitch="0"]').tap(); await fits(); await shot('40-stall-' + w)
      await press('leave'); await fits(); await shot('41-street-' + w)
      if (await page.locator('[data-do=builds]:visible').count()) { await press('builds'); await fits(); await shot('42-build-' + w); await press('leave') }
    }
    await page.setViewportSize(size); await page.waitForTimeout(100)
  }

  // ---- Seven toymakers on one street is a quick way to lose. Keys work too. ----
  if (await page.locator('#pick[open]').count()) await page.locator('#pick [data-do=close]').tap()
  await page.locator('#pause').tap(); await page.locator('#menu [data-do=title]').tap(); await press('levels')
  await layout(); await shot('50-replace')
  await page.locator('[data-level=hard]').tap()
  for (const id of [0, 1, 2, 3]) { await pitch(id); const toy = page.locator('[data-trade=toy]:enabled'); if (await toy.count()) { await toy.tap(); if (await page.locator('[data-do=confirm]:enabled').count()) await press('confirm') } }
  await page.locator('#street canvas').focus().catch(() => {})
  await page.evaluate(() => document.activeElement?.blur())
  for (let i = 0; i < 60 && await at() === 'market'; i++) {
    s = await view()
    if (s.owing) await once('owing')
    await answer('last')
    await page.evaluate(() => document.activeElement?.blur())
    await page.keyboard.press('Space')
    if (width === 390 && await page.locator('[data-do=skip]:visible').count()) await press('skip')
    await page.waitForFunction(() => window.cobbleRow.screen() !== 'market' || !window.cobbleRow.backlog())
  }
  assert.equal((await view()).result.broke, true)
  await layout(); await shot('51-broke')
  done.push('lost on day ' + (await view()).day)

  // A whole save that these rules refuse is kept until the player asks to start again.
  await saved()
  assert.equal(await plant(2, { v: 2, phase: 'play', day: 'soon' }), 'ok')
  const raw = () => page.evaluate(async () => {
    const { storage } = await import('./sdk.js'), slot = await storage.openSlot((await (await fetch('./game.manifest.json')).json()).id, 'main')
    const found = { now: (await slot.exportRaw()).state, archived: (await slot.archived())?.state }
    slot.close()
    return found
  })
  await page.reload(); await ready()
  assert.match(await page.locator('#page').textContent(), /cannot be opened/)
  await layout(); await shot('52-refused')
  assert.equal((await raw()).now.day, 'soon', 'nothing is erased by itself')
  await press('renew')
  await page.waitForSelector('[data-do=levels]:visible')
  const after = await raw()
  assert.equal(after.now.phase, 'new'); assert.equal(after.archived.day, 'soon', 'the old save is archived')
  done.push('old save', 'refused save')
  return { done }
}
