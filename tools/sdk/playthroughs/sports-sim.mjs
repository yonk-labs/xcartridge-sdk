// Harbor League, played by taps: first lesson, a live game with its breaks, a reload in the middle of it,
// trades, a whole season, playoffs, the summer and the start of a second season, then an offline reload.
export default async ({ page, context, url, width, shot, layout, assert }) => {
  const view = () => page.evaluate(() => window.harborLeague.view())
  const tap = (act, arg = '') => page.locator(`[data-act="${act}"]${arg && `[data-arg*='${arg}']`}:enabled:visible`).first().tap()
  const has = (act, arg = '') => page.locator(`[data-act="${act}"]${arg && `[data-arg*='${arg}']`}:enabled:visible`).count()
  const order = type => tap('do', `["${type}"`)
  const saved = () => page.waitForFunction(() => window.harborLeague.saved())
  const see = async name => {
    // Wait for the pictures and let messages fade before looking.
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth))
    await page.evaluate(() => document.querySelector('#toast').classList.remove('on'))
    await page.waitForTimeout(220)
    await layout()
    await shot(name)
  }
  const bottom = async name => { await page.evaluate(() => { const m = document.querySelector('#main'); m.scrollTop = m.scrollHeight }); await see(name); await page.evaluate(() => { document.querySelector('#main').scrollTop = 0 }) }

  // The same careers on every run.
  await page.addInitScript(seed => { crypto.getRandomValues = list => list.fill(seed) }, width + 11)
  await page.goto(url)
  await page.waitForSelector('[data-act=new]')
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // Leave the save an older demo with the same id would have left. The game must open and offer a new career.
  const plant = (saveVersion, state) => page.evaluate(async ({ saveVersion, state }) => {
    const { storage } = await import('./sdk.js'), manifest = await (await fetch('./game.manifest.json')).json()
    const slot = await storage.openSlot(manifest.id, 'main', indexedDB), old = await slot.load(), revision = (old?.revision ?? 0) + 1
    await slot.commit({ schema: 1, pending: [], backlog: 0, seed: 103, tick: 500, ...old, revision, gameId: manifest.id, saveVersion, state: state ?? { ...old.state, phase: 'nonsense' } }, revision - 1)
    slot.close()
  }, { saveVersion, state })
  await plant(1, { round: 2, health: [], lineup: [0, 1], results: [], seed: 103, last: 'Opening day' })
  await page.reload()
  await page.waitForSelector('[data-act=new]')
  assert.equal(await has('resume'), 0)
  await see('1-title')
  await tap('help')
  await see('1-help')
  await tap('close')
  await tap('new')
  await tap('pick', 'waves')
  await see('2-clubs')
  await order('club')

  // The first lesson: start the good player on the bench, pick a plan, play.
  await see('3-first-day')
  await bottom('3-first-day-end')
  await tap('tab', 'squad')
  const benched = await page.evaluate(() => document.querySelector('.lesson b').textContent)
  await page.locator(`[aria-label="Start ${benched}"]`).tap()
  await see('4-swap')
  const sits = await page.evaluate(() => document.querySelector('.lesson b').textContent)
  await page.locator(`[aria-label="${sits} sits"]`).tap()
  let s = await view()
  const starter = s.league.teams.waves.players.find(p => p.name === benched)
  assert.ok(s.lineup.starters.includes(starter.id))
  await see('4-squad')
  await tap('player')
  await see('4-player')
  await order('train')
  await tap('close')
  assert.equal(Object.keys((await view()).practice.men).length, 1)
  await tap('tab', 'club')
  await tap('sheet', 'training')
  await order('practice","def')
  await see('4-training')
  await page.locator('#sheet [data-act=player]').first().tap()
  await see('4-extra-work')
  await tap('close')
  await page.waitForFunction(() => document.querySelector('#sheet h2').textContent === 'Training')
  await tap('close')
  assert.equal((await view()).practice.drill, 'def')
  await tap('tab', 'club')
  await tap('sheet', 'attack')
  await see('5-attack')
  await tap('plan', 'deep')
  await tap('close')
  assert.equal((await view()).lineup.attack, 'deep')
  // By keyboard.
  await page.locator(`[data-arg*='["tip"']`).focus()
  await page.keyboard.press('Enter')

  // A live game. The score never runs ahead of the ball.
  await page.waitForFunction(() => window.harborLeague.live()?.known >= 3)
  await see('6-live')
  await tap('timeout')
  await page.waitForSelector('.panel')
  await see('6-timeout')
  await tap('coach', 'chase')
  await tap('goon')
  // Take a man off: tap his face, then his replacement. The controls must be on screen at every size, desktop too.
  const size = page.viewportSize()
  for (const wide of [size, { width: 1300, height: 871 }, { width: 1920, height: 1080 }, { width: 768, height: 1024 }]) {
    await page.setViewportSize(wide)
    await page.waitForFunction(() => window.harborLeague.live() && !window.harborLeague.live().panel)
    const lost = await page.evaluate(() => [...document.querySelectorAll('.calls button, .floor button')].filter(b => { const r = b.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight || !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }).map(b => b.textContent))
    assert.deepEqual(lost, [], 'controls off screen at ' + wide.width)
    if (wide.width === 1300) await page.screenshot({ path: 'dist/xcartridge-sdk/browser/sports-sim-6-desktop-' + width + '.png' })
  }
  await page.setViewportSize(size)
  await page.locator('.floor [data-act=subs]').nth(2).tap()
  await page.waitForSelector('.subs')
  // The last Guard or Big has no stand-in sometimes. Then the panel says why, and another man can go.
  for (let i = 0; !await has('sub'); i++) {
    assert.match(await page.locator('.panel .warn').textContent(), /Keep a (Guard|Big)/)
    await page.locator('.subs [data-act=out]').nth(i).tap()
  }
  await see('6-subs')
  const coming = JSON.parse(await page.locator('[data-act=sub]:enabled').first().getAttribute('data-arg'))
  await tap('sub')
  s = await view()
  const mine = s.live.sides.find(x => x.club === 'waves')
  assert.ok(mine.floor.some(i => mine.squad[i].id === coming), 'the new man is on the floor')
  await see('6-subs-done')
  await tap('subsDone')
  await page.waitForFunction(() => window.harborLeague.view().live.trip > 5, undefined, { timeout: 15000 })
  await page.locator('#pause').tap()
  s = await view()
  await page.waitForTimeout(700)
  assert.deepEqual((await view()).live, s.live, 'the game stands still while paused')
  await see('6-paused')
  await saved()
  await page.reload()
  await page.waitForSelector('[data-act=resume]')
  await see('7-continue')
  await tap('resume')
  const back = await view()
  assert.deepEqual(back.live.log.slice(0, s.live.log.length), s.live.log, 'the game goes on from the same trip')
  await tap('speed')
  await page.waitForFunction(n => window.harborLeague.view().live.trip > n + 3, back.live.trip)
  let breaks = 0, lasts = 0
  const coach = async names => {
    for (let i = 0; i < 40 && await page.evaluate(() => !!window.harborLeague.live()); i++) {
      if (await page.locator('.panel').count()) {
        if (await has('shot')) { if (names) await see('8-last-shot'); await tap('shot'); lasts++ }
        else { if (names && !breaks) await see('8-break'); breaks++; await tap('coach', breaks % 2 ? 'inside' : 'motion'); await tap('goon') }
      } else if (await has('skip')) await tap('skip')
      await page.waitForTimeout(120)
    }
    await page.waitForSelector('.report', { timeout: 15000 })
  }
  await coach(true)
  assert.ok(breaks >= 3)
  await see('9-report')
  if (width < 700) await bottom('9-box')
  s = await view()
  assert.equal(s.round, 1)
  assert.equal(s.results.length, 4)
  await tap('done')

  // Start another and sim the rest of it.
  await tap('tab', 'club')
  await order('tip')
  await page.waitForFunction(() => window.harborLeague.live()?.known >= 1)
  await tap('finish')
  await page.waitForSelector('.report')
  assert.equal((await view()).round, 2)
  await tap('done')

  // Trades: ask for a better player, hear why not, then find what would help.
  await tap('tab', 'moves')
  await tap('rival', 'gulls')
  await page.locator('.deal > div:last-child li:nth-child(4) button').tap()
  await page.locator('.deal > div:first-child li:nth-child(7) button').tap()
  await see('10-trade-no')
  await tap('sweeten')
  await see('10-trade')
  await bottom('10-trade-end')
  let traded = false
  if (await has('do', '["trade"')) { await order('trade'); traded = true; assert.equal((await view()).deals, 1) }
  await tap('seg', 'sign')
  await see('11-free-agents')
  await tap('tab', 'league')
  await see('12-league')

  // A quick result, then ahead to the end of the season.
  await tap('tab', 'club')
  await tap('quick')
  await page.waitForSelector('.report')
  await tap('done')
  await tap('sheet', 'ahead')
  await see('13-ahead')
  await order('sim')
  await see('14-club-later')
  await tap('sheet', 'ahead')
  await page.locator('[data-act=do][data-arg*=\'["sim",null]\']:visible').tap()
  s = await view()
  assert.equal(s.phase, 'playoffs')
  await see('15-playoffs')
  const inside = s.finish.indexOf('waves') < 4
  if (inside) { await order('tip'); await coach(false); await tap('done') }
  if ((await view()).phase === 'playoffs') {
    if (await has('do', '["sim",null]')) await tap('do', '["sim",null]')
    else { await tap('sheet', 'ahead'); await tap('do', '["sim",null]') }
  }

  // Summer.
  s = await view()
  assert.equal(s.phase, 'review')
  await see('16-review')
  await order('next')
  await see('17-contracts')
  if (await has('do', '["extend"')) await order('extend')
  await order('next')
  await see('18-draft')
  await order('scout')
  await order('open')
  if (await has('do', '["draft"')) { await see('18-on-the-clock'); while (await has('do', '["draft"')) await order('draft') }
  await see('18-drafted')
  await order('next')
  await see('19-market')
  if (await has('do', '["sign"')) await order('sign')
  for (let i = 0; i < 3; i++) {
    while ((await view()).phase === 'market' && !await has('do', '["next"')) { await tap('tab', 'squad'); await page.locator('.rows li:last-child .row').tap(); await order('release'); await tap('tab', 'club') }
    await order('next')
  }
  s = await view()
  assert.equal(s.phase, 'season')
  assert.equal(s.league.year, 2032)
  await see('20-second-season')
  await tap('tab', 'history')
  await see('21-history')

  // Offline, after a reload, everything is still here.
  await saved()
  await context.setOffline(true)
  await page.reload()
  await page.waitForSelector('[data-act=resume]')
  await tap('resume')
  assert.deepEqual(await view(), s)
  await tap('tab', 'club')
  await order('tip')
  await page.waitForFunction(() => window.harborLeague.live()?.known >= 1)

  // Two moments a season may not bring: a last shot to call, and the end of the job.
  const put = async (name, seed) => {
    await page.locator('#pause').tap()
    await saved()
    await page.evaluate(async ({ name, seed }) => {
      const { storage } = await import('./sdk.js'), { league, bestFive, team } = await import('./rules.js'), M = await import('./match.js')
      const { id } = await (await fetch('./game.manifest.json')).json(), slot = await storage.openSlot(id, 'main', indexedDB), old = await slot.load()
      let state = old.state
      if (name === 'over') state = { ...state, live: null, phase: 'over', trust: 0 }
      else for (; state.live?.halt !== 'last'; seed++) {
        state = league.init(seed)
        league.step(state, [{ type: 'club', args: 'pines' }, { type: 'tip' }])
        while (state.live && state.live.halt !== 'last') { state.live.halt = null; league.step(state, [{ type: 'skip' }]) }
      }
      await slot.commit({ ...old, revision: old.revision + 1, state }, old.revision)
      slot.close()
    }, { name, seed })
    await page.reload()
    await page.waitForSelector('[data-act=resume]')
    await tap('resume')
  }
  await put('last', 1)
  await page.waitForSelector('[data-act=shot]')
  await see('23-last-shot')
  await tap('shot')
  await page.waitForFunction(() => !document.querySelector('.panel'))
  await put('over')
  await see('24-over')

  // A whole save that these rules refuse. Say so, erase nothing, and start again only when asked.
  await context.setOffline(false)
  await page.locator('#pause').tap()
  await saved()
  await plant(2)
  await page.reload()
  await page.waitForSelector('[data-act=startAgain]')
  assert.match(await page.locator('#title > p').textContent(), /cannot be opened/)
  await see('22-refused')
  await tap('startAgain')
  await page.waitForSelector('[data-act=resume]')
  await tap('resume')
  assert.equal((await view()).phase, 'choose')
  // Storage fails after the club is chosen: going to the title and back must keep the choice.
  await saved()
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw Error('full') } })
  await tap('pick', 'waves')
  await tap('do', '["club"')
  assert.equal((await view()).phase, 'season')
  await page.waitForFunction(() => /Could not save/.test(document.body.innerText))
  await page.locator('#pause').tap()
  await page.locator('#leave').tap()
  await tap('resume')
  assert.equal((await view()).phase, 'season', 'the choice survives a failed write')
  const [season] = s.history
  return { wins: season.wins, place: season.place, stage: season.stage, breaks, lasts, traded, playoffGame: inside }
}
